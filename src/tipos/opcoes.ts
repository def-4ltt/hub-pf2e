// Opções de criação de personagem: ancestralidade, herança, biografia e classe.
import type { Atributo, EntradaCompendio, GrauProficiencia, Tamanho, Tendencia, Tradicao } from './comum';

/** Um aumento fixo (ex.: 'des') ou livre ('livre'). */
export type Aumento = Atributo | 'livre';

export interface Ancestralidade extends EntradaCompendio {
  pv: number;
  tamanho: Tamanho;
  deslocamento: number; // metros
  aumentos: Aumento[];
  falhas: Atributo[];
  idiomas: string[];
  idiomasAdicionais: string; // texto do livro
  /** Habilidades concedidas: Visão no Escuro, Adaga de Clã... */
  habilidades: { nome: string; texto: string }[];
  /** Ids das heranças desta ancestralidade */
  herancas: string[];
}

export interface Heranca extends EntradaCompendio {
  ancestralidadeId: string;
}

export interface Biografia extends EntradaCompendio {
  /** Um aumento deve ir num destes; o outro é livre */
  aumentosOpcoes: Atributo[];
  /** Perícias fixas (slug), ex.: ["religiao"] */
  periciasTreinadas: string[];
  /** "Treinado em Arcanismo, Natureza, Ocultismo ou Religião": escolhe uma */
  periciasEscolha: string[];
  /**
   * Saber concedido. Com `opcoes`, escolhe entre elas; com `escolha` e sem
   * opções, o jogador define o tema (ex.: "relacionado a um terreno").
   */
  saber: { nome: string; escolha: boolean; opcoes?: string[] } | null;
  /** Id do talento de perícia concedido */
  talentoId: string | null;
  /** Nome do talento como impresso ("Certeza para Atletismo") */
  talentoNome: string | null;
  /** Complemento do talento ("Atletismo" em "Certeza para Atletismo") */
  talentoEscolha?: string;
}

/** O que um nível da tabela de progressão concede, derivado dos nomes da tabela. */
export type Concessao =
  | { tipo: 'espaco-talento'; categoria: 'ancestralidade' | 'classe' | 'geral' | 'pericia' }
  | { tipo: 'incremento-pericia' }
  | { tipo: 'melhorias-atributo'; quantidade: number };

/** Linha de proficiência inicial como impressa ("Especialista em Fortitude"). */
export interface ProficienciaInicial {
  grau: GrauProficiencia;
  /** "Fortitude", "armas simples", "uma perícia determinada pela sua divindade"... */
  alvo: string;
}

export interface OpcaoCaracteristica {
  id: string;
  nome: string;
  texto: string;
}

export interface CaracteristicaClasse {
  id: string;
  nome: string;
  /** Primeiro nível em que aparece na tabela de progressão */
  nivel: number | null;
  texto: string;
  /** Escolhas da característica (campo de pesquisa, instinto, musa...) */
  opcoes?: OpcaoCaracteristica[];
}

export interface Classe extends EntradaCompendio {
  /** Opções de atributo-chave (Guerreiro: For ou Des) */
  atributoChave: Atributo[];
  /** Texto impresso, para casos como "Destreza ou outro" (Ladino) */
  atributoChaveTexto: string;
  pvPorNivel: number;
  proficienciasIniciais: {
    percepcao: GrauProficiencia;
    fortitude: GrauProficiencia;
    reflexos: GrauProficiencia;
    vontade: GrauProficiencia;
    /** Perícias fixas (slug) */
    periciasFixas: string[];
    /** Linhas de perícia que não são fixas ("Acrobatismo ou Atletismo, à sua escolha") */
    periciasOutras: string[];
    /** Perícias adicionais = este número + modificador de Inteligência */
    periciasAdicionais: number;
    ataques: ProficienciaInicial[];
    defesas: ProficienciaInicial[];
    cdClasse: GrauProficiencia;
    magias: ProficienciaInicial[];
  };
  conjuracao?: {
    tradicao: Tradicao | 'escolha';
    tipo: 'preparada' | 'espontanea';
  };
  progressao: { nivel: number; caracteristicas: string[]; concessoes: Concessao[] }[];
  caracteristicas: CaracteristicaClasse[];
  /** Tabela "Magias de X por Dia": espaços por nível de personagem (índice 0 = 1º nível de magia) */
  magiasPorDia?: { nivel: number; truques: number; espacos: number[] }[];
}

/** Divindade do Livro Básico (p. 437–440). Tendências no formato do tipo `Tendencia` (LB, N...). */
export interface Divindade {
  id: string;
  nome: string;
  tendencia: Tendencia;
  descricao: string;
  editos: string;
  anatema: string;
  tendenciasSeguidores: Tendencia[];
  fonteDivina: ('curar' | 'ferir')[];
  /** Mais de uma perícia = o devoto escolhe (Shelyn) */
  periciasDivinas: string[];
  armaFavorecida: string;
  dominios: string[];
  magiasClerigo: { nivel: number; nome: string; id?: string }[];
  pagina: number;
}
