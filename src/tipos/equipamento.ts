// Equipamentos do Livro Básico (capítulo 6). O catálogo é só leitura; o
// personagem guarda uma cópia editável de cada item escolhido.
import type { Fonte, Raridade } from './comum';

/** Abreviações das tabelas: Cn contundente, Ct cortante, Pf perfurante. */
export type TipoDano = 'Cn' | 'Ct' | 'Pf' | string;

export interface ItemBase {
  id: string;
  nome: string;
  /** Preço em peças de ouro (1 pp = 0,1 po; 1 pc = 0,01 po); null quando "—" */
  preco: number | null;
  /** Como impresso na tabela ("2 pp") */
  precoTexto: string;
  /** Volume: número, "L" (leve) ou null ("—") */
  volume: number | 'L' | null;
  nivel: number;
  raridade: Raridade;
  tracos: string[];
  fonte: Fonte;
}

export type CategoriaArma = 'desarmado' | 'simples' | 'marcial' | 'avancada';

export interface Arma extends ItemBase {
  tipoItem: 'arma';
  categoria: CategoriaArma;
  alcance: 'corpo-a-corpo' | 'distancia';
  /** "1d8" */
  dano: string;
  tipoDano: TipoDano;
  maos: string;
  grupo: string;
  /** Incremento de distância em metros (armas à distância e de arremesso) */
  distancia?: number;
  recarga?: string;
}

export type CategoriaArmadura = 'sem' | 'leve' | 'media' | 'pesada';

export interface Armadura extends ItemBase {
  tipoItem: 'armadura';
  categoria: CategoriaArmadura;
  bonusCa: number;
  /** null = sem limite */
  limiteDes: number | null;
  penalidadeTestes: number;
  /** Em metros (negativo) */
  penalidadeVelocidade: number;
  /** Força mínima para ignorar as penalidades; null = não exige */
  forca: number | null;
  grupo: string | null;
}

export interface Escudo extends ItemBase {
  tipoItem: 'escudo';
  bonusCa: number;
  penalidadeVelocidade: number;
  dureza: number;
  pv: number;
  /** Limiar de quebra (PQ) */
  limiar: number;
}

export interface ItemGeral extends ItemBase {
  tipoItem: 'item';
  categoria: 'aventura' | 'alquimico' | 'magico';
  maos?: string;
}

export type Equipamento = Arma | Armadura | Escudo | ItemGeral;
