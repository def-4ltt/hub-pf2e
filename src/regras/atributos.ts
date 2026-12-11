// Regras de valor de atributo da edição pré-Remaster (Livro Básico, cap. 1).
import { ATRIBUTOS, type Atributo } from '@/tipos/comum';
import type { AumentosPersonagem } from '@/tipos/personagem';

export type ValoresAtributo = Record<Atributo, number>;

/** Aumento: +2, ou +1 se o valor já for 18 ou mais. */
export function aplicarAumento(valor: number): number {
  return valor >= 18 ? valor + 1 : valor + 2;
}

/** Falha: −2. */
export function aplicarFalha(valor: number): number {
  return valor - 2;
}

export function modificador(valor: number): number {
  return Math.floor((valor - 10) / 2);
}

/**
 * Calcula os valores finais aplicando os aumentos na ordem do livro:
 * ancestralidade → biografia → classe → livres do 1º nível → níveis 5/10/15/20.
 */
export function calcularValores(aumentos: AumentosPersonagem, nivel: number): ValoresAtributo {
  const valores = Object.fromEntries(ATRIBUTOS.map((a) => [a, 10])) as ValoresAtributo;

  // Escolhas ainda em aberto (null) são ignoradas
  for (const a of aumentos.ancestralidade) if (a) valores[a] = aplicarAumento(valores[a]);
  for (const a of aumentos.falhasAncestralidade) valores[a] = aplicarFalha(valores[a]);
  for (const a of aumentos.biografia) if (a) valores[a] = aplicarAumento(valores[a]);
  if (aumentos.classe) valores[aumentos.classe] = aplicarAumento(valores[aumentos.classe]);
  for (const a of aumentos.livres) valores[a] = aplicarAumento(valores[a]);

  for (const marco of [5, 10, 15, 20] as const) {
    if (nivel < marco) continue;
    for (const a of aumentos.porNivel[marco] ?? []) valores[a] = aplicarAumento(valores[a]);
  }

  return valores;
}

export function calcularModificadores(valores: ValoresAtributo): ValoresAtributo {
  return Object.fromEntries(ATRIBUTOS.map((a) => [a, modificador(valores[a])])) as ValoresAtributo;
}

/** Num mesmo grupo de aumentos, cada atributo só pode receber um. */
export function temRepetidos(lista: (Atributo | null)[]): boolean {
  const preenchidos = lista.filter(Boolean);
  return new Set(preenchidos).size !== preenchidos.length;
}
