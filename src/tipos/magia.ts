import type {
  CustoAcao,
  EntradaCompendio,
  EscolaMagia,
  GrausDeSucesso,
  Salvamento,
  Tradicao,
} from './comum';

export type CategoriaMagia = 'magia' | 'truque' | 'foco' | 'ritual';

export type ComponenteMagia = 'material' | 'somatico' | 'verbal' | 'foco';

export type Elevacao =
  /** "Elevada (+1) A quantidade de cura aumenta em 1d10+4." */
  | { tipo: 'intervalo'; passo: number; texto: string }
  /** "Elevada (3º) ...", "Elevada (5º) ..." */
  | { tipo: 'fixa'; niveis: { nivel: number; texto: string }[] };

export interface Magia extends EntradaCompendio {
  categoria: CategoriaMagia;
  /** 1–10. Truques usam o nível impresso no livro ("TRUQUE MÁGICO 1"). */
  nivel: number;
  /** Vazio para magias de foco e rituais sem tradição. */
  tradicoes: Tradicao[];
  escola: EscolaMagia;
  execucao: {
    custo: CustoAcao;
    componentes: ComponenteMagia[];
  };
  distancia?: string;
  area?: string;
  alvos?: string;
  salvamento?: { tipo: Salvamento; basico: boolean };
  duracao?: string;
  sustentada: boolean;
  resultados?: GrausDeSucesso;
  elevada?: Elevacao;
  /** Campos menos comuns, na ordem do livro: Requerimentos, Acionamento, Custo (rituais)... */
  camposExtras?: { rotulo: string; texto: string }[];
}
