import type {
  Atributo,
  CustoAcao,
  EntradaCompendio,
  Tamanho,
  Tendencia,
  Tradicao,
} from './comum';

export interface ValorComNota {
  tipo: string;
  valor: number;
  nota?: string;
}

export interface Golpe {
  tipo: 'corpo-a-corpo' | 'distancia';
  nome: string;
  bonus: number;
  tracos: string[];
  /** "1d4+6 contundente" */
  dano: string;
  efeitos?: string[];
}

export interface ConjuracaoCriatura {
  /** "Magias Primais Preparadas" */
  nome: string;
  tradicao: Tradicao;
  tipo: 'preparada' | 'espontanea' | 'inata' | 'foco' | 'ritual';
  cd: number;
  ataque?: number;
  pontosDeFoco?: number;
  niveis: {
    nivel: number;
    truque?: boolean;
    espacos?: number;
    magias: { id?: string; nome: string; usos?: string }[];
  }[];
}

export interface HabilidadeCriatura {
  nome: string;
  custo?: CustoAcao;
  tracos: string[];
  /** Posição no bloco de estatísticas */
  secao: 'topo' | 'defesa' | 'ofensiva';
  texto: string;
}

export interface Criatura extends EntradaCompendio {
  /** -1 a 25 */
  nivel: number;
  tendencia: Tendencia;
  tamanho: Tamanho;
  percepcao: { modificador: number; sentidos: string[] };
  idiomas: string[];
  pericias: Record<string, number>;
  modificadores: Record<Atributo, number>;
  itens: string[];
  defesas: {
    ca: number;
    notaCa?: string;
    salvamentos: { fortitude: number; reflexos: number; vontade: number; nota?: string };
    pv: number;
    notaPv?: string;
    imunidades: string[];
    resistencias: ValorComNota[];
    fraquezas: ValorComNota[];
  };
  deslocamentos: { tipo: string; metros: number }[];
  golpes: Golpe[];
  conjuracao: ConjuracaoCriatura[];
  habilidades: HabilidadeCriatura[];
}
