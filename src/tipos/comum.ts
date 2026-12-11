// Tipos compartilhados por todo o compêndio e pela ficha.
// Segue a edição pré-Remaster (escolas de magia, tendência, valor de atributo).

export type Livro = 'LB' | 'GAJ' | 'SDM' | 'B1' | 'B2' | 'GM';

export const NOMES_LIVROS: Record<Livro, string> = {
  LB: 'Livro Básico',
  GAJ: 'Guia Avançado do Jogador',
  SDM: 'Segredos da Magia',
  B1: 'Bestiário',
  B2: 'Bestiário 2',
  GM: 'Guia do Mestre',
};

export interface Fonte {
  livro: Livro;
  pagina?: number;
}

export type Atributo = 'for' | 'des' | 'con' | 'int' | 'sab' | 'car';

export const ATRIBUTOS: Atributo[] = ['for', 'des', 'con', 'int', 'sab', 'car'];

export const NOMES_ATRIBUTOS: Record<Atributo, string> = {
  for: 'Força',
  des: 'Destreza',
  con: 'Constituição',
  int: 'Inteligência',
  sab: 'Sabedoria',
  car: 'Carisma',
};

/** 0 destreinado, 1 treinado, 2 especialista, 3 mestre, 4 lendário */
export type GrauProficiencia = 0 | 1 | 2 | 3 | 4;

export const NOMES_GRAUS: Record<GrauProficiencia, string> = {
  0: 'Destreinado',
  1: 'Treinado',
  2: 'Especialista',
  3: 'Mestre',
  4: 'Lendário',
};

export type Raridade = 'comum' | 'incomum' | 'raro' | 'unico';

export type Tradicao = 'arcana' | 'divina' | 'ocultista' | 'primal';

export type EscolaMagia =
  | 'abjuracao'
  | 'adivinhacao'
  | 'conjuracao'
  | 'encantamento'
  | 'evocacao'
  | 'ilusao'
  | 'necromancia'
  | 'transmutacao';

export type Tamanho = 'minusculo' | 'pequeno' | 'medio' | 'grande' | 'enorme' | 'imenso';

export type Tendencia = 'LB' | 'NB' | 'CB' | 'LN' | 'N' | 'CN' | 'LM' | 'NM' | 'CM';

export type Salvamento = 'fortitude' | 'reflexos' | 'vontade';

export type CustoAcao =
  | { tipo: 'acoes'; min: 1 | 2 | 3; max?: 1 | 2 | 3 } // "1 a 3 ações"
  | { tipo: 'livre' }
  | { tipo: 'reacao' }
  | { tipo: 'tempo'; texto: string }; // "10 minutos", "1 hora"

export interface GrausDeSucesso {
  sucessoCritico?: string;
  sucesso?: string;
  falha?: string;
  falhaCritica?: string;
}

/** Base de toda entrada do compêndio (magia, talento, criatura...). */
export interface EntradaCompendio {
  /** Slug estável, ex.: "bola-de-fogo" */
  id: string;
  nome: string;
  tracos: string[];
  raridade: Raridade;
  fonte: Fonte;
  /** Texto do livro em Markdown leve */
  descricao: string;
}
