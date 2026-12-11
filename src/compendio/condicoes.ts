import dados from '@/dados/condicoes.json';
import type { Condicao } from '@/tipos/condicao';

export const CONDICOES = dados as Condicao[];
const MAPA = new Map(CONDICOES.map((c) => [c.id, c]));
export const buscarCondicao = (id: string) => MAPA.get(id);
