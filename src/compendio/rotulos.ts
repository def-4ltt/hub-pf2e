// Rótulos de exibição para os valores normalizados dos dados.
import type { EscolaMagia, Salvamento, Tradicao } from '@/tipos/comum';
import type { CategoriaMagia } from '@/tipos/magia';

export const NOMES_TRADICOES: Record<Tradicao, string> = {
  arcana: 'Arcana',
  divina: 'Divina',
  ocultista: 'Ocultista',
  primal: 'Primal',
};

export const NOMES_ESCOLAS: Record<EscolaMagia, string> = {
  abjuracao: 'Abjuração',
  adivinhacao: 'Adivinhação',
  conjuracao: 'Conjuração',
  encantamento: 'Encantamento',
  evocacao: 'Evocação',
  ilusao: 'Ilusão',
  necromancia: 'Necromancia',
  transmutacao: 'Transmutação',
};

export const NOMES_CATEGORIAS_MAGIA: Record<CategoriaMagia, string> = {
  magia: 'Magia',
  truque: 'Truque',
  foco: 'Foco',
  ritual: 'Ritual',
};

export const NOMES_SALVAMENTOS: Record<Salvamento, string> = {
  fortitude: 'Fortitude',
  reflexos: 'Reflexos',
  vontade: 'Vontade',
};

/** Comparação de texto sem acentos e sem caixa, para busca. */
export function normalizarBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}
