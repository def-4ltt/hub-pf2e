export interface Condicao {
  id: string;
  nome: string;
  descricao: string;
  /** Condições com valor numérico ("assustado 2") */
  temValor: boolean;
  pagina: number;
}
