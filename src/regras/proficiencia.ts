import type { GrauProficiencia } from '@/tipos/comum';

/** Destreinado: +0. Demais graus: 2 × grau + nível (treinado = 2 + nível). */
export function bonusProficiencia(grau: GrauProficiencia, nivel: number): number {
  return grau === 0 ? 0 : grau * 2 + nivel;
}

/** CD = 10 + modificador total do teste. */
export function cd(modificadorTotal: number): number {
  return 10 + modificadorTotal;
}

export function formatarBonus(valor: number): string {
  return valor >= 0 ? `+${valor}` : `−${Math.abs(valor)}`;
}
