// Definição dos passos do Criador de Ficha e suas validações.
// Cada validação devolve a lista do que falta; lista vazia = passo concluído.
import {
  buscarAncestralidade,
  buscarBiografia,
  buscarClasse,
  escolhasDeClasse,
} from '@/compendio/opcoes';
import { MAGIAS } from '@/compendio/magias';
import { TALENTOS } from '@/compendio/talentos';
import { temRepetidos } from '@/regras/atributos';
import { conjuracaoInicial } from '@/regras/conjuracao';
import { pendenciasDaDivindade } from '@/regras/divindade';
import { talentosSemEscolha } from '@/regras/foco';
import { nomePericia } from '@/regras/pericias';
import { espacosDoPrimeiroNivel, verificarPreRequisitos } from '@/regras/talentos';
import { escolhasDePericiaDaClasse, periciasAutomaticas, quantidadeAdicionais } from '@/regras/treinamento';
import { ORCAMENTO_INICIAL, custoEquipamento } from './PassoEquipamento';
import type { IdPasso } from '@/estado/assistente';
import type { Personagem } from '@/tipos/personagem';

export interface DefinicaoPasso {
  id: IdPasso;
  titulo: string;
  /** Passos que dependem da classe (ex.: magias) podem não se aplicar */
  aplicavel: (p: Personagem) => boolean;
  validar: (p: Personagem) => string[];
  /** Ainda não implementado: aparece no fluxo, mas não bloqueia */
  emBreve?: boolean;
}

const sempre = () => true;

function validarAncestralidade(p: Personagem): string[] {
  const a = buscarAncestralidade(p.ancestralidadeId);
  if (!a) return ['Escolha uma ancestralidade'];
  const faltas: string[] = [];
  if (!p.herancaId) faltas.push('Escolha uma herança');
  if (p.aumentos.ancestralidade.some((x) => x === null) || p.aumentos.ancestralidade.length !== a.aumentos.length) {
    faltas.push('Defina os aumentos livres da ancestralidade');
  }
  if (temRepetidos(p.aumentos.ancestralidade)) faltas.push('Os aumentos da ancestralidade devem ser em atributos diferentes');
  return faltas;
}

function validarBiografia(p: Personagem): string[] {
  const b = buscarBiografia(p.biografiaId);
  if (!b) return ['Escolha uma biografia'];
  const faltas: string[] = [];
  const [restrito, livre] = p.aumentos.biografia;
  if (!restrito || !b.aumentosOpcoes.includes(restrito)) faltas.push('Escolha o aumento restrito da biografia');
  if (!livre) faltas.push('Escolha o aumento livre da biografia');
  if (restrito && livre && restrito === livre) faltas.push('Os dois aumentos da biografia devem ser diferentes');
  if (b.periciasEscolha.length > 0 && !p.escolhasBiografia.pericia) faltas.push('Escolha a perícia da biografia');
  if (b.saber?.escolha && !p.escolhasBiografia.saber?.trim()) faltas.push('Defina o Saber da biografia');
  return faltas;
}

function validarClasse(p: Personagem): string[] {
  const c = buscarClasse(p.classeId);
  if (!c) return ['Escolha uma classe'];
  const faltas: string[] = [];
  if (!p.aumentos.classe || !c.atributoChave.includes(p.aumentos.classe)) faltas.push('Escolha o atributo-chave');
  for (const escolha of escolhasDeClasse(c)) {
    if (!p.escolhasClasse[escolha.id]) faltas.push(`Escolha: ${escolha.nome}`);
  }
  faltas.push(...pendenciasDaDivindade(p));
  return faltas;
}

function validarAtributos(p: Personagem): string[] {
  const faltas: string[] = [];
  if (p.aumentos.livres.length !== 4) faltas.push(`Distribua os 4 aumentos livres (${p.aumentos.livres.length}/4)`);
  if (temRepetidos(p.aumentos.livres)) faltas.push('Os aumentos livres devem ser em atributos diferentes');
  return faltas;
}

function validarPericias(p: Personagem): string[] {
  if (!buscarClasse(p.classeId)) return ['Escolha uma classe primeiro'];
  const faltas: string[] = [];
  const automaticas = new Set(periciasAutomaticas(p).map((a) => a.chave));
  for (const e of escolhasDePericiaDaClasse(p)) {
    if (!p.proficiencias.some((x) => x.origem === e.origem)) faltas.push(`Escolha: ${e.descricao}`);
  }
  const total = quantidadeAdicionais(p);
  const adicionais = p.proficiencias.filter((x) => x.origem === 'adicional').length;
  if (adicionais !== total) faltas.push(`Escolha as perícias adicionais (${adicionais}/${total})`);
  const repetidas = p.proficiencias.filter((x) => automaticas.has(x.chave)).map((x) => nomePericia(x.chave));
  if (repetidas.length) faltas.push(`Já treinadas por outra fonte: ${repetidas.join(', ')}`);
  return faltas;
}

function validarTalentos(p: Personagem): string[] {
  const faltas: string[] = [];
  for (const espaco of espacosDoPrimeiroNivel(p)) {
    const escolha = p.talentos.find((x) => x.espaco === espaco.id);
    const talento = escolha && TALENTOS.find((t) => t.id === escolha.talentoId);
    if (!talento) faltas.push(`Escolha: ${espaco.rotulo}`);
    else if (!espaco.aceita(talento)) faltas.push(`${talento.nome} não serve para ${espaco.rotulo.toLowerCase()}`);
    else {
      const pre = verificarPreRequisitos(talento, p, espaco.id);
      if (!pre.atende) faltas.push(`${talento.nome}: requer ${pre.faltando.join(', ')}`);
    }
  }
  faltas.push(...talentosSemEscolha(p, 1));
  return faltas;
}

function validarMagias(p: Personagem): string[] {
  const regra = conjuracaoInicial(p);
  if (!regra || regra.modelo === 'lista') return [];
  if (!regra.tradicao) return ['Escolha a linhagem (define a tradição)'];
  const repertorio = p.conjuracao.find((c) => c.id === p.classeId)?.repertorio ?? [];
  const escolhidas = repertorio.map((id) => MAGIAS.find((m) => m.id === id)).filter((m) => m !== undefined);
  const truques = escolhidas.filter((m) => m.categoria === 'truque').length;
  const primeiro = escolhidas.filter((m) => m.categoria === 'magia' && m.nivel === 1);
  const faltas: string[] = [];
  if (truques !== regra.truques) faltas.push(`Escolha ${regra.truques} truques (${truques}/${regra.truques})`);
  if (primeiro.length !== regra.primeiroNivel) {
    faltas.push(`Escolha ${regra.primeiroNivel} magias de 1º nível (${primeiro.length}/${regra.primeiroNivel})`);
  }
  if (regra.escolaExtra && !primeiro.some((m) => m.escola === regra.escolaExtra)) {
    faltas.push('Inclua ao menos uma magia de 1º nível da sua escola arcana');
  }
  return faltas;
}

export const PASSOS: DefinicaoPasso[] = [
  { id: 'conceito', titulo: 'Conceito', aplicavel: sempre, validar: (p) => (p.nome.trim() ? [] : ['Dê um nome ao personagem']) },
  { id: 'ancestralidade', titulo: 'Ancestralidade', aplicavel: sempre, validar: validarAncestralidade },
  { id: 'biografia', titulo: 'Biografia', aplicavel: sempre, validar: validarBiografia },
  { id: 'classe', titulo: 'Classe', aplicavel: sempre, validar: validarClasse },
  { id: 'atributos', titulo: 'Atributos', aplicavel: sempre, validar: validarAtributos },
  { id: 'pericias', titulo: 'Perícias', aplicavel: sempre, validar: validarPericias },
  { id: 'talentos', titulo: 'Talentos', aplicavel: sempre, validar: validarTalentos },
  {
    id: 'magias',
    titulo: 'Magias',
    aplicavel: (p) => Boolean(buscarClasse(p.classeId)?.conjuracao),
    validar: validarMagias,
  },
  {
    id: 'equipamento',
    titulo: 'Equipamento',
    aplicavel: sempre,
    validar: (p) => (custoEquipamento(p) > ORCAMENTO_INICIAL ? ['O equipamento passou do orçamento de 15 po'] : []),
  },
  {
    id: 'revisao',
    titulo: 'Revisão',
    aplicavel: sempre,
    // A revisão está pronta quando todos os passos anteriores estão
    validar: (p) =>
      PASSOS.filter((d) => d.id !== 'revisao' && d.aplicavel(p)).flatMap((d) => d.validar(p)),
  },
];

export const passosAplicaveis = (p: Personagem) => PASSOS.filter((d) => d.aplicavel(p));
