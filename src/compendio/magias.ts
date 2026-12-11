import dados from '@/dados/magias.json';
import type { EscolaMagia, Tradicao } from '@/tipos/comum';
import type { CategoriaMagia, Magia } from '@/tipos/magia';
import { normalizarBusca } from './rotulos';

export const MAGIAS = dados as Magia[];

export interface FiltroMagias {
  busca: string;
  categorias: CategoriaMagia[];
  niveis: number[];
  tradicoes: Tradicao[];
  escola: EscolaMagia | '';
}

export const FILTRO_VAZIO: FiltroMagias = { busca: '', categorias: [], niveis: [], tradicoes: [], escola: '' };

// Índice de busca pré-calculado (nome + traços, sem acento)
const INDICE = new Map(MAGIAS.map((m) => [m.id, normalizarBusca(`${m.nome} ${m.tracos.join(' ')}`)]));

export function filtrarMagias(magias: Magia[], filtro: FiltroMagias): Magia[] {
  const termos = normalizarBusca(filtro.busca).split(/\s+/).filter(Boolean);
  return magias
    .filter(
      (m) =>
        (filtro.categorias.length === 0 || filtro.categorias.includes(m.categoria)) &&
        (filtro.niveis.length === 0 || filtro.niveis.includes(m.nivel)) &&
        (filtro.tradicoes.length === 0 || filtro.tradicoes.some((t) => m.tradicoes.includes(t))) &&
        (filtro.escola === '' || m.escola === filtro.escola) &&
        termos.every((t) => INDICE.get(m.id)!.includes(t)),
    )
    .sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, 'pt-BR'));
}
