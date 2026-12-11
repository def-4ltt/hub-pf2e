// Itens do capítulo de Tesouros (Livro Básico, cap. 11): alquímicos, consumíveis e permanentes.
import type { EntradaCompendio } from './comum';

/** Grau de um item com várias versões ("menor", "moderado", "maior"...) */
export interface VarianteItem {
  tipo: string;
  nivel: number;
  /** Peças de ouro */
  preco: number | null;
  texto: string;
}

export interface ItemCompendio extends EntradaCompendio {
  /** Nível mínimo (o da versão mais fraca) */
  nivel: number;
  categoria: 'alquimico' | 'consumivel' | 'permanente';
  descricao: string;
  /** Peças de ouro; itens com variantes trazem o preço em cada uma */
  preco: number | null;
  uso?: string;
  volume?: string;
  ativacao?: string;
  acesso?: string;
  variantes?: VarianteItem[];
}

/** Runa gravável em arma ou armadura (Livro Básico, p. 590–595) */
export interface Runa extends EntradaCompendio {
  nivel: number;
  alvo: 'arma' | 'armadura';
  /** Potência, impactante, resiliente; as demais são de propriedade */
  fundamental: boolean;
  /** "gravada em uma arma corpo a corpo cortante ou perfurante" */
  uso: string;
  preco: number | null;
  ativacao?: string;
  variantes?: VarianteItem[];
}
