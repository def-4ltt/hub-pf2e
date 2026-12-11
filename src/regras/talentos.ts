// Espaços de talento do 1º nível, talentos concedidos e pré-requisitos.
import { buscarAncestralidade, buscarBiografia, buscarClasse } from '@/compendio/opcoes';
import { TALENTOS } from '@/compendio/talentos';
import type { Talento } from '@/tipos/talento';
import type { Personagem } from '@/tipos/personagem';
import { calcularValores } from './atributos';
import { nomePericia } from './pericias';
import { concessoesDoPersonagem } from './subclasse';
import { grausDePericia } from './treinamento';

export interface EspacoTalento {
  /** Chave salva em `talentos[].espaco` */
  id: string;
  rotulo: string;
  descricao: string;
  aceita: (t: Talento) => boolean;
}

const slug = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Traços de ancestralidade que liberam talentos (Meio-elfo também libera talentos de elfo). */
export function tracosDeAncestralidade(p: Personagem): string[] {
  const a = buscarAncestralidade(p.ancestralidadeId);
  if (!a) return [];
  const tracos = a.tracos.filter((t) => t !== 'humanoide');
  if (p.herancaId === 'meio-elfo') tracos.push('elfo', 'meio-elfo');
  if (p.herancaId === 'meio-orc') tracos.push('orc', 'meio-orc');
  return tracos;
}

/**
 * Espaços de talento abertos num nível, segundo a tabela de progressão da
 * classe. O talento escolhido pode ser de nível igual ou menor que o espaço.
 */
export function espacosDoNivel(p: Personagem, nivel: number): EspacoTalento[] {
  const espacos: EspacoTalento[] = [];
  const classe = buscarClasse(p.classeId);
  const concessoes = classe?.progressao.find((n) => n.nivel === nivel)?.concessoes ?? [];
  const tem = (categoria: string) => concessoes.some((c) => c.tipo === 'espaco-talento' && c.categoria === categoria);
  const ordinal = `${nivel}º nível`;

  const tracosAnc = tracosDeAncestralidade(p);
  // No 1º nível o espaço de ancestralidade vem de "ancestralidade e biografia"
  if (tracosAnc.length && (nivel === 1 || tem('ancestralidade'))) {
    espacos.push({
      id: `ancestralidade-${nivel}`,
      rotulo: 'Talento de ancestralidade',
      descricao: `Um talento de ancestralidade de até ${ordinal}.`,
      aceita: (t) => t.categoria === 'ancestralidade' && t.nivel <= nivel && t.tracos.some((x) => tracosAnc.includes(x)),
    });
  }
  if (classe && tem('classe')) {
    const traco = classe.nome.toLocaleLowerCase('pt-BR');
    espacos.push({
      id: `classe-${nivel}`,
      rotulo: `Talento de ${traco}`,
      descricao: `Um talento de ${traco} de até ${ordinal}${nivel >= 2 ? ' (ou um talento de arquétipo)' : ''}.`,
      // A partir do 2º nível, espaços de classe aceitam talentos de arquétipo (Dedicação)
      aceita: (t) =>
        t.nivel <= nivel && ((t.categoria === 'classe' && t.tracos.includes(traco)) || (nivel >= 2 && t.categoria === 'arquetipo')),
    });
  }
  if (tem('pericia')) {
    espacos.push({
      id: `pericia-${nivel}`,
      rotulo: 'Talento de perícia',
      descricao: `Um talento de perícia de até ${ordinal}.`,
      aceita: (t) => t.categoria === 'pericia' && t.nivel <= nivel,
    });
  }
  // Herança Versátil (humano) concede um talento geral no 1º nível
  if (tem('geral') || (nivel === 1 && p.herancaId === 'heranca-versatil')) {
    espacos.push({
      id: `geral-${nivel}`,
      rotulo: nivel === 1 ? 'Talento geral (Herança Versátil)' : 'Talento geral',
      descricao: `Um talento geral de até ${ordinal} (talentos de perícia também são gerais).`,
      aceita: (t) => (t.categoria === 'geral' || t.categoria === 'pericia') && t.nivel <= nivel,
    });
  }
  return espacos;
}

export const espacosDoPrimeiroNivel = (p: Personagem) => espacosDoNivel(p, 1);

export interface TalentoConcedido {
  nome: string;
  origem: string;
  talento?: Talento;
}

const porNome = (nome: string) => TALENTOS.find((t) => t.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'));

/** Talentos que vêm automaticamente (biografia e subclasse). */
export function talentosConcedidos(p: Personagem): TalentoConcedido[] {
  const lista: TalentoConcedido[] = [];
  const biografia = buscarBiografia(p.biografiaId);
  if (biografia?.talentoNome) {
    const talento = TALENTOS.find((t) => t.id === biografia.talentoId);
    lista.push({ nome: biografia.talentoNome, origem: biografia.nome, talento });
  }
  for (const nome of concessoesDoPersonagem(p).talentos) lista.push({ nome, origem: 'Subclasse', talento: porNome(nome) });
  return lista;
}

export interface ResultadoPreRequisitos {
  atende: boolean;
  /** Pré-requisitos verificáveis que não foram cumpridos */
  faltando: string[];
  /** Pré-requisitos em texto livre: o jogador confere */
  conferir: string[];
}

export function verificarPreRequisitos(t: Talento, p: Personagem, ignorarEspaco?: string): ResultadoPreRequisitos {
  if (!t.preRequisitos.length) return { atende: true, faltando: [], conferir: [] };
  if (!t.regrasPreRequisito) return { atende: true, faltando: [], conferir: t.preRequisitos };

  const possuidos = new Set([
    ...p.talentos.filter((x) => x.espaco !== ignorarEspaco).map((x) => x.talentoId),
    ...talentosConcedidos(p).flatMap((c) => (c.talento ? [c.talento.id] : [])),
  ]);
  const graus = grausDePericia(p);
  const grauPorSlug = new Map([...graus].map(([chave, g]) => [slug(nomePericia(chave)), g]));
  const valores = calcularValores(p.aumentos, p.nivel);

  const faltando: string[] = [];
  const conferir: string[] = [];
  for (const r of t.regrasPreRequisito) {
    if (r.tipo === 'talento') {
      if (!possuidos.has(r.talentoId)) faltando.push(TALENTOS.find((x) => x.id === r.talentoId)?.nome ?? r.talentoId);
    } else if (r.tipo === 'pericia') {
      if ((grauPorSlug.get(r.pericia) ?? 0) < r.grau) faltando.push(`${['', 'treinado', 'especialista', 'mestre', 'lendário'][r.grau]} em ${r.pericia}`);
    } else if (r.tipo === 'atributo') {
      if (valores[r.atributo] < r.minimo) faltando.push(`${r.atributo.toUpperCase()} ${r.minimo}`);
    } else if (r.tipo === 'nivel') {
      if (p.nivel < r.minimo) faltando.push(`nível ${r.minimo}`);
    } else conferir.push(r.texto);
  }
  return { atende: faltando.length === 0, faltando, conferir };
}
