// Alquimista (Livro Básico, cap. 3): livro de fórmulas e reagentes infundidos.
// 1º nível: 4 fórmulas de Manufatura Alquímica + 2 do livro de fórmulas + 2 do
// campo de pesquisa, todas comuns de 1º nível; cada nível seguinte, mais 2.
import type { Personagem } from '@/tipos/personagem';
import { calcularModificadores, calcularValores } from './atributos';

export const ehAlquimista = (p: Personagem) => p.classeId === 'alquimista';

export function formulasEsperadas(p: Personagem): number {
  return ehAlquimista(p) ? 8 + 2 * (p.nivel - 1) : 0;
}

/** Reagentes infundidos por dia: nível + modificador de Inteligência */
export function reagentesInfundidos(p: Personagem): number {
  if (!ehAlquimista(p)) return 0;
  const mods = calcularModificadores(calcularValores(p.aumentos, p.nivel));
  return Math.max(0, p.nivel + mods.int);
}

export function pendenciasDeFormulas(p: Personagem): string[] {
  if (!ehAlquimista(p)) return [];
  const total = p.formulas?.length ?? 0;
  const esperado = formulasEsperadas(p);
  return total < esperado ? [`Livro de fórmulas: ${total}/${esperado}`] : [];
}
