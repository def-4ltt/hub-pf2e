// Perícias do Livro Básico (pré-Remaster), na ordem da ficha oficial.
import type { Atributo } from '@/tipos/comum';

export interface DefinicaoPericia {
  id: string;
  nome: string;
  atributo: Atributo;
  /** Penalidade de armadura se aplica */
  armadura: boolean;
}

export const PERICIAS: DefinicaoPericia[] = [
  { id: 'acrobatismo', nome: 'Acrobatismo', atributo: 'des', armadura: true },
  { id: 'arcanismo', nome: 'Arcanismo', atributo: 'int', armadura: false },
  { id: 'atletismo', nome: 'Atletismo', atributo: 'for', armadura: true },
  { id: 'diplomacia', nome: 'Diplomacia', atributo: 'car', armadura: false },
  { id: 'dissimulacao', nome: 'Dissimulação', atributo: 'car', armadura: false },
  { id: 'furtividade', nome: 'Furtividade', atributo: 'des', armadura: true },
  { id: 'intimidacao', nome: 'Intimidação', atributo: 'car', armadura: false },
  { id: 'ladroagem', nome: 'Ladroagem', atributo: 'des', armadura: true },
  { id: 'manufatura', nome: 'Manufatura', atributo: 'int', armadura: false },
  { id: 'medicina', nome: 'Medicina', atributo: 'sab', armadura: false },
  { id: 'natureza', nome: 'Natureza', atributo: 'sab', armadura: false },
  { id: 'ocultismo', nome: 'Ocultismo', atributo: 'int', armadura: false },
  { id: 'performance', nome: 'Performance', atributo: 'car', armadura: false },
  { id: 'religiao', nome: 'Religião', atributo: 'sab', armadura: false },
  { id: 'sociedade', nome: 'Sociedade', atributo: 'int', armadura: false },
  { id: 'sobrevivencia', nome: 'Sobrevivência', atributo: 'sab', armadura: false },
];

/** Perícias de Saber usam Inteligência; a chave é "saber:<nome>" (ex.: "saber:Saber de Guerra"). */
export const ATRIBUTO_SABER: Atributo = 'int';

export const PERICIAS_POR_ID: Record<string, DefinicaoPericia> = Object.fromEntries(PERICIAS.map((p) => [p.id, p]));

export const chaveSaber = (nome: string) => `saber:${nome.trim()}`;
export const ehSaber = (chave: string) => chave.startsWith('saber:');

/** Nome de exibição de uma chave de perícia ("acrobatismo" → "Acrobatismo"). */
export function nomePericia(chave: string): string {
  return ehSaber(chave) ? chave.slice('saber:'.length) : (PERICIAS_POR_ID[chave]?.nome ?? chave);
}

export function atributoDaPericia(chave: string): Atributo {
  return ehSaber(chave) ? ATRIBUTO_SABER : (PERICIAS_POR_ID[chave]?.atributo ?? 'int');
}
