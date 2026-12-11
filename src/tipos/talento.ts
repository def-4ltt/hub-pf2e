import type { Atributo, CustoAcao, EntradaCompendio, GrauProficiencia, GrausDeSucesso } from './comum';

export type CategoriaTalento = 'ancestralidade' | 'classe' | 'geral' | 'pericia' | 'arquetipo';

/** Pré-requisito estruturado, quando dá pra validar automaticamente. */
export type PreRequisito =
  | { tipo: 'talento'; talentoId: string }
  | { tipo: 'pericia'; pericia: string; grau: GrauProficiencia }
  | { tipo: 'atributo'; atributo: Atributo; minimo: number }
  | { tipo: 'nivel'; minimo: number }
  /** Fallback: exibido, mas não validado */
  | { tipo: 'texto'; texto: string };

export interface Talento extends EntradaCompendio {
  nivel: number;
  categoria: CategoriaTalento;
  custo?: CustoAcao;
  /** Texto original de "Pré-requisitos", sempre exibido. */
  preRequisitos: string[];
  regrasPreRequisito?: PreRequisito[];
  frequencia?: string;
  acionamento?: string;
  requisitos?: string;
  especial?: string;
  resultados?: GrausDeSucesso;
  /** Campos menos comuns, na ordem do livro ("Debilitação", "Custo"...) */
  camposExtras?: { rotulo: string; texto: string }[];
}
