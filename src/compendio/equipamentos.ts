import dados from '@/dados/equipamentos.json';
import type { Arma, Armadura, Equipamento, Escudo, ItemGeral } from '@/tipos/equipamento';
import type { ArmaPersonagem, ArmaduraVestida, EscudoPersonagem, ItemInventario } from '@/tipos/personagem';

export const EQUIPAMENTOS = dados as unknown as Equipamento[];
export const ARMAS = EQUIPAMENTOS.filter((e): e is Arma => e.tipoItem === 'arma');
export const ARMADURAS = EQUIPAMENTOS.filter((e): e is Armadura => e.tipoItem === 'armadura');
export const ESCUDOS = EQUIPAMENTOS.filter((e): e is Escudo => e.tipoItem === 'escudo');
export const ITENS = EQUIPAMENTOS.filter((e): e is ItemGeral => e.tipoItem === 'item');

const MAPA = new Map(EQUIPAMENTOS.map((e) => [e.id, e]));
export const buscarEquipamento = (id?: string) => (id ? MAPA.get(id) : undefined);

export const NOMES_DANO: Record<string, string> = { Cn: 'contundente', Ct: 'cortante', Pf: 'perfurante' };

export const NOMES_CATEGORIA_ARMA = { desarmado: 'Desarmado', simples: 'Simples', marcial: 'Marcial', avancada: 'Avançada' };
export const NOMES_CATEGORIA_ARMADURA = { sem: 'Sem armadura', leve: 'Leve', media: 'Média', pesada: 'Pesada' };

export function formatarPreco(po: number | null): string {
  if (po === null) return '—';
  if (po >= 1 && Number.isInteger(po)) return `${po} po`;
  if (po >= 0.1 && Number.isInteger(Math.round(po * 100) / 10)) return `${Math.round(po * 10)} pp`;
  return `${Math.round(po * 100)} pc`;
}

// Cópias editáveis para a ficha ------------------------------------------------

const novoId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random()));

export function armaDoCatalogo(a: Arma): ArmaPersonagem {
  return {
    id: novoId(),
    itemId: a.id,
    nome: a.nome,
    categoria: a.categoria,
    alcance: a.alcance,
    dano: a.dano,
    tipoDano: a.tipoDano,
    tracos: [...a.tracos],
    grupo: a.grupo,
    maos: a.maos,
    ...(a.distancia ? { distancia: a.distancia } : {}),
    volume: a.volume,
    potencia: 0,
    golpe: 0,
  };
}

export function armaPersonalizada(): ArmaPersonagem {
  return {
    id: novoId(),
    nome: 'Nova arma',
    categoria: 'simples',
    alcance: 'corpo-a-corpo',
    dano: '1d6',
    tipoDano: 'Cn',
    tracos: [],
    grupo: '—',
    maos: '1',
    potencia: 0,
    golpe: 0,
  };
}

export function armaduraDoCatalogo(a: Armadura): ArmaduraVestida {
  return {
    itemId: a.id,
    nome: a.nome,
    categoria: a.categoria,
    bonusCa: a.bonusCa,
    limiteDes: a.limiteDes,
    penalidadeTestes: a.penalidadeTestes,
    penalidadeVelocidade: a.penalidadeVelocidade,
    forca: a.forca,
    tracos: [...a.tracos],
    volume: a.volume,
    potencia: 0,
    resiliente: 0,
  };
}

export function escudoDoCatalogo(e: Escudo): EscudoPersonagem {
  return { itemId: e.id, nome: e.nome, bonus: e.bonusCa, dureza: e.dureza, pv: e.pv, limiar: e.limiar, volume: e.volume };
}

export function itemDoCatalogo(e: Equipamento): ItemInventario {
  return {
    itemId: e.id,
    nome: e.nome,
    quantidade: 1,
    ...(e.preco !== null ? { preco: e.preco } : {}),
    ...(e.volume !== null ? { volume: e.volume } : {}),
  };
}
