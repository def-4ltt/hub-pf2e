// Itens do capítulo de Tesouros (alquímicos, consumíveis e permanentes).
import dados from '@/dados/itens.json';
import type { ItemCompendio } from '@/tipos/item';
import { normalizarBusca } from './rotulos';

export const ITENS_TESOURO = dados as ItemCompendio[];
const MAPA = new Map(ITENS_TESOURO.map((i) => [i.id, i]));
export const buscarItem = (id?: string) => (id ? MAPA.get(id) : undefined);

export const NOMES_CATEGORIAS_ITEM: Record<ItemCompendio['categoria'], string> = {
  alquimico: 'Alquímico',
  consumivel: 'Consumível mágico',
  permanente: 'Permanente',
};

export interface FiltroItens {
  busca: string;
  categorias: ItemCompendio['categoria'][];
  nivelMaximo: number | null;
}

export const FILTRO_ITENS_VAZIO: FiltroItens = { busca: '', categorias: [], nivelMaximo: null };

export function filtrarItens(itens: ItemCompendio[], f: FiltroItens): ItemCompendio[] {
  const termos = normalizarBusca(f.busca).split(/\s+/).filter(Boolean);
  return itens.filter(
    (i) =>
      (f.categorias.length === 0 || f.categorias.includes(i.categoria)) &&
      (f.nivelMaximo === null || i.nivel <= f.nivelMaximo) &&
      termos.every((t) => normalizarBusca(`${i.nome} ${i.tracos.join(' ')}`).includes(t)),
  );
}

/** Menor preço do item (o da própria entrada ou o da variante mais barata) */
export function precoMinimo(item: ItemCompendio): number | null {
  const precos = item.variantes?.map((v) => v.preco).filter((x): x is number => x !== null) ?? [];
  return item.preco ?? (precos.length ? Math.min(...precos) : null);
}
