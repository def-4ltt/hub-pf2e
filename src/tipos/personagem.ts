// A ficha guarda as ESCOLHAS do jogador. Valores derivados (CA, PV máx.,
// modificadores, CDs) são calculados em src/regras, nunca armazenados.
import type { Atributo, GrauProficiencia, Tendencia, Tradicao } from './comum';
import type { CategoriaArma } from './equipamento';

export const VERSAO_ESQUEMA_PERSONAGEM = 1;

export interface AumentosPersonagem {
  /** Aumentos da ancestralidade já resolvidos (fixos + livres escolhidos), na ordem da ancestralidade */
  ancestralidade: (Atributo | null)[];
  falhasAncestralidade: Atributo[];
  /** [restrito às opções da biografia, livre] */
  biografia: (Atributo | null)[];
  classe: Atributo | null;
  /** 4 aumentos livres do 1º nível */
  livres: Atributo[];
  /** Aumentos nos níveis 5, 10, 15 e 20 */
  porNivel: Partial<Record<5 | 10 | 15 | 20, Atributo[]>>;
}

export interface ProficienciaEscolhida {
  /** "acrobatismo", "saber:guerra", "percepcao"... */
  chave: string;
  grau: GrauProficiencia;
  /** De onde veio: "classe", "biografia", "nivel-3"... */
  origem: string;
}

export interface TalentoEscolhido {
  /** "classe-1", "ancestralidade-1", "geral-3"... */
  espaco: string;
  talentoId: string;
  escolha?: string;
}

export interface ConjuracaoPersonagem {
  /** "mago", "foco-campeao"... */
  id: string;
  tradicao: Tradicao;
  tipo: 'preparada' | 'espontanea' | 'foco';
  /** Repertório (espontâneo) ou grimório (preparado) */
  repertorio: string[];
  /** nível → magias preparadas em cada espaço */
  preparadas?: Record<number, (string | null)[]>;
  /** Bardo e feiticeiro: uma magia emblemática por nível de magia (ids) */
  emblematicas?: string[];
}

export interface ItemInventario {
  itemId?: string;
  nome: string;
  quantidade: number;
  /** Preço unitário em peças de ouro (po) */
  preco?: number;
  /** Volume unitário ("L" = leve, como no livro) */
  volume?: number | 'L';
  vestido?: boolean;
  investido?: boolean;
}

export interface Personagem {
  id: string;
  versaoEsquema: typeof VERSAO_ESQUEMA_PERSONAGEM;
  criadoEm: string;
  atualizadoEm: string;

  nome: string;
  jogador?: string;
  nivel: number;
  xp: number;
  tendencia: Tendencia | null;
  divindadeId?: string;
  /** Escolhas ligadas à divindade: perícia (quando há opção, como Shelyn) e fonte divina do clérigo */
  escolhasDivindade?: { pericia?: string; fonte?: 'curar' | 'ferir' };
  /** Escolhas feitas ao subir de nível: { "caminho-7": "reflexos", "grupo-armas-5": "espada" } */
  escolhasNivel?: Record<string, string>;
  /** Alquimista: livro de fórmulas (ids de itens alquímicos do catálogo) */
  formulas?: string[];

  ancestralidadeId: string | null;
  herancaId: string | null;
  biografiaId: string | null;
  classeId: string | null;
  /** Escolhas de classe por característica: { instinto: 'instinto-animal' } */
  escolhasClasse: Record<string, string>;
  /** Escolhas da biografia quando ela oferece opções */
  escolhasBiografia: {
    /** Perícia escolhida entre `periciasEscolha` */
    pericia?: string;
    /** Saber escolhido entre as opções, ou tema livre ("Saber de Florestas") */
    saber?: string;
  };

  aumentos: AumentosPersonagem;
  proficiencias: ProficienciaEscolhida[];
  talentos: TalentoEscolhido[];
  conjuracao: ConjuracaoPersonagem[];
  idiomas: string[];
  inventario: ItemInventario[];
  moedas: { pc: number; pp: number; po: number; pl: number };
  /** Armas empunhadas/carregadas: cópias editáveis dos itens do catálogo */
  armas?: ArmaPersonagem[];
  /** Armadura vestida (valores da tabela de armaduras do livro, editáveis) */
  armadura?: ArmaduraVestida | null;
  /** Escudo empunhado: bônus de CA ao Erguer um Escudo */
  escudo?: EscudoPersonagem | null;
  anotacoes: string;
}

/** Arma do personagem: começa como cópia do catálogo e pode ser alterada. */
export interface ArmaPersonagem {
  /** Id local (o mesmo item pode aparecer duas vezes) */
  id: string;
  /** Item do catálogo de origem, se houver */
  itemId?: string;
  nome: string;
  categoria: CategoriaArma;
  alcance: 'corpo-a-corpo' | 'distancia';
  /** Dado de dano ("1d8") */
  dano: string;
  tipoDano: string;
  tracos: string[];
  grupo: string;
  maos: string;
  distancia?: number;
  volume?: number | 'L' | null;
  /** Runa de potência: +1 a +3 nas rolagens de ataque */
  potencia: number;
  /** Runa de golpe: dados de dano extras (golpe, maior, superior = 1 a 3) */
  golpe: number;
  /** Runas de propriedade gravadas na Forja */
  propriedades?: RunaGravada[];
  /** Força o atributo do ataque (ex.: usar Destreza mesmo sem acuidade) */
  atributo?: 'for' | 'des';
  notas?: string;
}

export interface ArmaduraVestida {
  itemId?: string;
  nome: string;
  /** "sem" = roupas e similares: usam a proficiência em defesa sem armadura */
  categoria: 'sem' | 'leve' | 'media' | 'pesada';
  bonusCa: number;
  /** Limite de Destreza; null = sem limite */
  limiteDes: number | null;
  /** Penalidade em testes de perícias de Força e Destreza (negativa) */
  penalidadeTestes?: number;
  /** Penalidade em metros (negativa) */
  penalidadeVelocidade?: number;
  /** Força necessária para ignorar as penalidades */
  forca?: number | null;
  tracos?: string[];
  volume?: number | 'L' | null;
  /** Runa de potência: +1 a +3 na CA */
  potencia?: number;
  /** Runa de resiliência: +1 a +3 nos salvamentos */
  resiliente?: number;
  /** Runas de propriedade gravadas na Forja */
  propriedades?: RunaGravada[];
}

/** Runa de propriedade numa arma ou armadura: id da runa e versão ("flamejante maior") */
export interface RunaGravada {
  runaId: string;
  /** Tipo da variante; ausente = runa sem versões */
  variante?: string;
}

export interface EscudoPersonagem {
  itemId?: string;
  nome: string;
  bonus: number;
  dureza: number;
  pv: number;
  /** Limiar de quebra */
  limiar?: number;
  volume?: number | 'L' | null;
}

/** Estado volátil de mesa. Separado da ficha: pode ser resetado sem tocá-la. */
export interface EstadoSessao {
  personagemId: string;
  pv: number;
  pvTemporarios: number;
  pontosHeroismo: number;
  /** Reserva de Pontos de Foco (máximo 3) */
  pontosFocoMaximo: number;
  pontosFocoGastos: number;
  /** conjuracaoId → nível → espaços gastos (espontâneo) */
  espacosGastos: Record<string, Record<number, number>>;
  /** conjuracaoId → chaves "nivel:indice" já usadas (preparado) */
  preparadasGastas: Record<string, string[]>;
  condicoes: CondicaoAtiva[];
}

export interface CondicaoAtiva {
  /** "assustado", "ferido", "morrendo"... */
  id: string;
  valor?: number;
}

export function criarPersonagemVazio(id: string): Personagem {
  const agora = new Date().toISOString();
  return {
    id,
    versaoEsquema: VERSAO_ESQUEMA_PERSONAGEM,
    criadoEm: agora,
    atualizadoEm: agora,
    nome: '',
    nivel: 1,
    xp: 0,
    tendencia: null,
    ancestralidadeId: null,
    herancaId: null,
    biografiaId: null,
    classeId: null,
    escolhasClasse: {},
    escolhasBiografia: {},
    aumentos: {
      ancestralidade: [],
      falhasAncestralidade: [],
      biografia: [],
      classe: null,
      livres: [],
      porNivel: {},
    },
    proficiencias: [],
    talentos: [],
    conjuracao: [],
    idiomas: [],
    inventario: [],
    moedas: { pc: 0, pp: 0, po: 15, pl: 0 },
    anotacoes: '',
  };
}
