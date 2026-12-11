// Subida de nível: o que cada nível concede e o que ainda falta escolher.
// Tudo vem da tabela de progressão da classe (Livro Básico, cap. 3).
import { MAGIAS } from '@/compendio/magias';
import { buscarClasse } from '@/compendio/opcoes';
import { TALENTOS } from '@/compendio/talentos';
import type { GrauProficiencia } from '@/tipos/comum';
import type { CaracteristicaClasse } from '@/tipos/opcoes';
import type { Personagem } from '@/tipos/personagem';
import { temRepetidos } from './atributos';
import { conjuracaoInicial } from './conjuracao';
import { pendenciasDeEscolhas } from './escolhasNivel';
import { talentosSemEscolha } from './foco';
import { nomePericia } from './pericias';
import { espacosDoDia } from './sessao';
import { concessoesDoPersonagem } from './subclasse';
import { espacosDoNivel, verificarPreRequisitos } from './talentos';
import { grausDePericia } from './treinamento';

export const NIVEL_MAXIMO = 20;
export const MARCOS_DE_ATRIBUTO = [5, 10, 15, 20] as const;

export interface ConcessoesDoNivel {
  incrementosPericia: number;
  melhoriasAtributo: boolean;
  caracteristicas: CaracteristicaClasse[];
}

export function concessoesDoNivel(p: Personagem, nivel: number): ConcessoesDoNivel {
  const classe = buscarClasse(p.classeId);
  const linha = classe?.progressao.find((n) => n.nivel === nivel);
  return {
    incrementosPericia: linha?.concessoes.filter((c) => c.tipo === 'incremento-pericia').length ?? 0,
    melhoriasAtributo: Boolean(linha?.concessoes.some((c) => c.tipo === 'melhorias-atributo')),
    caracteristicas: (classe?.caracteristicas ?? []).filter(
      (c) => c.nivel === nivel && !/^(Ancestralidade e Biografia|Proficiências Iniciais|Talentos |Incrementos de Perícia|Melhorias de Atributo)/.test(c.nome),
    ),
  };
}

/**
 * Grau máximo que um incremento de perícia pode atingir no nível:
 * especialista a partir do 2º, mestre a partir do 7º, lendário a partir do 15º.
 */
export function grauMaximoNoNivel(nivel: number): GrauProficiencia {
  return nivel >= 15 ? 4 : nivel >= 7 ? 3 : 2;
}

export const origemIncremento = (nivel: number, indice: number) => `incremento-${nivel}-${indice}`;

/** Grau de cada perícia antes de um nível (ignora incrementos daquele nível em diante). */
export function grausAntesDoNivel(p: Personagem, nivel: number) {
  const anteriores = p.proficiencias.filter((x) => {
    const m = x.origem.match(/^incremento-(\d+)/);
    return !m || Number(m[1]) < nivel;
  });
  return grausDePericia({ ...p, proficiencias: anteriores });
}

/** Repertório/grimório esperado no nível atual (conjuradores espontâneos e mago). */
export interface MetaDeMagias {
  modelo: 'repertorio' | 'grimorio' | 'lista';
  truques: number;
  /** Repertório: quantidade por nível de magia. Grimório: total de magias (não truques). */
  porNivel: Record<number, number>;
  totalGrimorio?: number;
  maiorNivel: number;
}

export function metaDeMagias(p: Personagem): MetaDeMagias | null {
  const regra = conjuracaoInicial(p);
  const dia = espacosDoDia(p);
  if (!regra || !dia) return null;
  // Inclui o espaço de 10º nível do 19º nível (Magnum Opus, Arte do Arquimago...)
  const maiorNivel = dia.espacos.at(-1)?.nivel ?? 1;
  if (regra.modelo === 'lista') return { modelo: 'lista', truques: 0, porNivel: {}, maiorNivel };
  if (regra.modelo === 'grimorio') {
    // 5 magias de 1º nível + 2 por nível seguinte; especialista ganha 1 da escola por nível de magia
    const escola = regra.escolaExtra ? maiorNivel : 0;
    return { modelo: 'grimorio', truques: regra.truques, porNivel: {}, totalGrimorio: 5 + 2 * (p.nivel - 1) + escola, maiorNivel };
  }
  // Repertório: uma magia conhecida por espaço; a linhagem do feiticeiro concede uma por nível
  const concedidas = concessoesDoPersonagem(p).magiasConcedidas ?? {};
  const porNivel: Record<number, number> = {};
  for (const e of dia.espacos) {
    // Magnum Opus e Exemplar de Linhagem: duas magias de 10º nível para um único espaço
    porNivel[e.nivel] = e.nivel === 10 ? 2 : Math.max(0, e.total - (concedidas[`${e.nivel}º`] ? 1 : 0));
  }
  return { modelo: 'repertorio', truques: regra.truques, porNivel, maiorNivel };
}

/** O que falta escolher num nível (lista vazia = nível completo). */
export function pendenciasDoNivel(p: Personagem, nivel: number): string[] {
  if (nivel === 1) return [];
  const faltas: string[] = [];

  for (const espaco of espacosDoNivel(p, nivel)) {
    const escolha = p.talentos.find((t) => t.espaco === espaco.id);
    const talento = escolha && TALENTOS.find((t) => t.id === escolha.talentoId);
    if (!talento) faltas.push(`${espaco.rotulo}`);
    else if (!verificarPreRequisitos(talento, p, espaco.id).atende) faltas.push(`${talento.nome}: pré-requisito não atendido`);
  }

  faltas.push(...pendenciasDeEscolhas(p, nivel), ...talentosSemEscolha(p, nivel));

  const { incrementosPericia, melhoriasAtributo } = concessoesDoNivel(p, nivel);
  for (let i = 0; i < incrementosPericia; i++) {
    if (!p.proficiencias.some((x) => x.origem === origemIncremento(nivel, i))) faltas.push('Incremento de perícia');
  }
  if (melhoriasAtributo) {
    const lista = p.aumentos.porNivel[nivel as 5 | 10 | 15 | 20] ?? [];
    if (lista.length !== 4 || temRepetidos(lista)) faltas.push('Melhorias de atributo (4 atributos diferentes)');
  }
  return faltas;
}

/** Pendências de magia no nível atual (repertório ou grimório incompleto). */
export function pendenciasDeMagias(p: Personagem): string[] {
  const meta = metaDeMagias(p);
  if (!meta || meta.modelo === 'lista') return [];
  const repertorio = (p.conjuracao.find((c) => c.id === p.classeId)?.repertorio ?? [])
    .map((id) => MAGIAS.find((m) => m.id === id))
    .filter((m) => m !== undefined);
  const faltas: string[] = [];
  const truques = repertorio.filter((m) => m.categoria === 'truque').length;
  if (truques < meta.truques) faltas.push(`Truques: ${truques}/${meta.truques}`);
  if (meta.modelo === 'grimorio') {
    const total = repertorio.filter((m) => m.categoria === 'magia').length;
    if (total < meta.totalGrimorio!) faltas.push(`Grimório: ${total}/${meta.totalGrimorio} magias`);
  } else {
    for (const [nivel, quantidade] of Object.entries(meta.porNivel)) {
      const n = repertorio.filter((m) => m.categoria === 'magia' && m.nivel === Number(nivel)).length;
      if (n < quantidade) faltas.push(`Repertório de ${nivel}º nível: ${n}/${quantidade}`);
    }
    const faltam = niveisSemEmblematica(p);
    if (faltam.length) faltas.push(`Magia emblemática de ${faltam.map((n) => `${n}º`).join(', ')} nível`);
  }
  return faltas;
}

/**
 * Magias Emblemáticas (bardo e feiticeiro, 3º nível): uma por nível de magia
 * acessível (o 10º fica de fora: só há um espaço). Devolve os níveis sem escolha.
 */
export function niveisSemEmblematica(p: Personagem): number[] {
  if (p.nivel < 3 || (p.classeId !== 'bardo' && p.classeId !== 'feiticeiro')) return [];
  const meta = metaDeMagias(p);
  if (!meta) return [];
  const emblematicas = (p.conjuracao.find((c) => c.id === p.classeId)?.emblematicas ?? [])
    .map((id) => MAGIAS.find((m) => m.id === id))
    .filter((m) => m !== undefined);
  return Object.keys(meta.porNivel)
    .map(Number)
    .filter((n) => n <= 9 && !emblematicas.some((m) => m.nivel === n));
}

/** Ao reduzir o nível, descarta as escolhas feitas acima dele. */
export function reduzirPara(p: Personagem, nivel: number): Partial<Personagem> {
  const acima = (espaco: string) => Number(espaco.match(/-(\d+)$/)?.[1] ?? 0) > nivel;
  const porNivel = Object.fromEntries(
    Object.entries(p.aumentos.porNivel).filter(([n]) => Number(n) <= nivel),
  ) as Personagem['aumentos']['porNivel'];
  return {
    nivel,
    talentos: p.talentos.filter((t) => !acima(t.espaco)),
    proficiencias: p.proficiencias.filter((x) => {
      const m = x.origem.match(/^incremento-(\d+)/);
      return !m || Number(m[1]) <= nivel;
    }),
    aumentos: { ...p.aumentos, porNivel },
    escolhasNivel: Object.fromEntries(Object.entries(p.escolhasNivel ?? {}).filter(([id]) => !acima(id))),
  };
}

export const descreverIncremento = (chave: string, grau: GrauProficiencia) =>
  `${nomePericia(chave)} → ${['destreinado', 'treinado', 'especialista', 'mestre', 'lendário'][grau]}`;
