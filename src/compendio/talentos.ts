import dados from '@/dados/talentos.json';
import type { CategoriaTalento, Talento } from '@/tipos/talento';
import { normalizarBusca } from './rotulos';

export const TALENTOS = dados as Talento[];

export const NOMES_CATEGORIAS_TALENTO: Record<CategoriaTalento, string> = {
  ancestralidade: 'Ancestralidade',
  classe: 'Classe',
  geral: 'Geral',
  pericia: 'Perícia',
  arquetipo: 'Arquétipo',
};

export const CLASSES_LB = [
  'alquimista', 'bárbaro', 'bardo', 'campeão', 'clérigo', 'druida', 'feiticeiro',
  'guerreiro', 'ladino', 'mago', 'monge', 'patrulheiro',
];
export const ANCESTRALIDADES_LB = ['anão', 'elfo', 'gnomo', 'goblin', 'halfling', 'humano', 'meio-elfo', 'meio-orc', 'orc'];

export interface FiltroTalentos {
  busca: string;
  categorias: CategoriaTalento[];
  niveis: number[];
  /** Traço de classe ou ancestralidade ("bardo", "anão"...) */
  dono: string;
}

export const FILTRO_TALENTOS_VAZIO: FiltroTalentos = { busca: '', categorias: [], niveis: [], dono: '' };

const INDICE = new Map(TALENTOS.map((t) => [t.id, normalizarBusca(`${t.nome} ${t.tracos.join(' ')}`)]));

export function filtrarTalentos(talentos: Talento[], filtro: FiltroTalentos): Talento[] {
  const termos = normalizarBusca(filtro.busca).split(/\s+/).filter(Boolean);
  return talentos
    .filter(
      (t) =>
        (filtro.categorias.length === 0 || filtro.categorias.includes(t.categoria)) &&
        (filtro.niveis.length === 0 || filtro.niveis.includes(t.nivel)) &&
        (filtro.dono === '' || t.tracos.includes(filtro.dono)) &&
        termos.every((termo) => INDICE.get(t.id)!.includes(termo)),
    )
    .sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, 'pt-BR'));
}
