// Opções de criação de personagem: ancestralidades, heranças, biografias e classes.
import dadosAncestralidades from '@/dados/ancestralidades.json';
import dadosBiografias from '@/dados/biografias.json';
import dadosClasses from '@/dados/classes.json';
import dadosDivindades from '@/dados/divindades.json';
import dadosHerancas from '@/dados/herancas.json';
import type { Tendencia } from '@/tipos/comum';
import type { Ancestralidade, Biografia, Classe, Divindade, Heranca } from '@/tipos/opcoes';

export const ANCESTRALIDADES = dadosAncestralidades as Ancestralidade[];
export const HERANCAS = dadosHerancas as Heranca[];
export const BIOGRAFIAS = dadosBiografias as Biografia[];
export const CLASSES = dadosClasses as Classe[];
// O livro usa O (ordeiro); o tipo Tendencia usa L
const paraTendencia = (t: string) => t.replace(/^O/, 'L') as Tendencia;
export const DIVINDADES: Divindade[] = dadosDivindades.map((d) => ({
  ...d,
  tendencia: paraTendencia(d.tendencia),
  tendenciasSeguidores: d.tendenciasSeguidores.map(paraTendencia),
  fonteDivina: d.fonteDivina as Divindade['fonteDivina'],
}));

const porId = <T extends { id: string }>(lista: T[]) => new Map(lista.map((i) => [i.id, i]));
const MAPA_ANCESTRALIDADES = porId(ANCESTRALIDADES);
const MAPA_HERANCAS = porId(HERANCAS);
const MAPA_BIOGRAFIAS = porId(BIOGRAFIAS);
const MAPA_CLASSES = porId(CLASSES);
const MAPA_DIVINDADES = porId(DIVINDADES);

export const buscarAncestralidade = (id: string | null) => (id ? MAPA_ANCESTRALIDADES.get(id) : undefined);
export const buscarHeranca = (id: string | null) => (id ? MAPA_HERANCAS.get(id) : undefined);
export const buscarBiografia = (id: string | null) => (id ? MAPA_BIOGRAFIAS.get(id) : undefined);
export const buscarClasse = (id: string | null) => (id ? MAPA_CLASSES.get(id) : undefined);
export const buscarDivindade = (id: string | null | undefined) => (id ? MAPA_DIVINDADES.get(id) : undefined);

export const herancasDe = (ancestralidadeId: string) => HERANCAS.filter((h) => h.ancestralidadeId === ancestralidadeId);

/** Características de 1º nível que exigem escolha (subclasse). */
export const escolhasDeClasse = (classe: Classe) =>
  classe.caracteristicas.filter((c) => c.opcoes && c.opcoes.length > 0 && (c.nivel ?? 1) <= 1);

export const NOMES_TENDENCIAS: Record<Tendencia, string> = {
  LB: 'Ordeiro e Bom',
  NB: 'Neutro e Bom',
  CB: 'Caótico e Bom',
  LN: 'Ordeiro e Neutro',
  N: 'Neutro',
  CN: 'Caótico e Neutro',
  LM: 'Ordeiro e Mau',
  NM: 'Neutro e Mau',
  CM: 'Caótico e Mau',
};

export const NOMES_TAMANHOS: Record<string, string> = {
  minusculo: 'Minúsculo',
  pequeno: 'Pequeno',
  medio: 'Médio',
  grande: 'Grande',
  enorme: 'Enorme',
  imenso: 'Imenso',
};
