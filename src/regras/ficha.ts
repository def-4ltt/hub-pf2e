// Valores derivados da ficha. Nada aqui é salvo: tudo sai das escolhas.
import { buscarAncestralidade, buscarClasse } from '@/compendio/opcoes';
import type { Atributo, GrauProficiencia } from '@/tipos/comum';
import type { Personagem } from '@/tipos/personagem';
import { calcularModificadores, calcularValores, type ValoresAtributo } from './atributos';
import { bonusProficiencia } from './proficiencia';
import { grausNoNivel } from './proficiencias';

export interface Teste {
  grau: GrauProficiencia;
  total: number;
}

export interface FichaCalculada {
  valores: ValoresAtributo;
  modificadores: ValoresAtributo;
  /** null enquanto ancestralidade ou classe não foram escolhidas */
  pvMaximo: number | null;
  percepcao: Teste | null;
  salvamentos: { fortitude: Teste; reflexos: Teste; vontade: Teste } | null;
  cdClasse: number | null;
}

function teste(grau: GrauProficiencia, atributo: Atributo, mods: ValoresAtributo, nivel: number, item = 0): Teste {
  return { grau, total: mods[atributo] + bonusProficiencia(grau, nivel) + item };
}

export function calcularFicha(p: Personagem): FichaCalculada {
  const valores = calcularValores(p.aumentos, p.nivel);
  const modificadores = calcularModificadores(valores);
  const ancestralidade = buscarAncestralidade(p.ancestralidadeId);
  const classe = buscarClasse(p.classeId);
  const graus = grausNoNivel(p);

  // PV = ancestralidade + (classe + Con) por nível
  const pvMaximo =
    ancestralidade && classe ? ancestralidade.pv + (classe.pvPorNivel + modificadores.con) * p.nivel : null;

  if (!classe || !graus) return { valores, modificadores, pvMaximo, percepcao: null, salvamentos: null, cdClasse: null };

  // Runa de resiliência da armadura: bônus de item em todos os salvamentos
  const resiliente = p.armadura?.resiliente ?? 0;
  const chave = p.aumentos.classe ?? classe.atributoChave[0];
  return {
    valores,
    modificadores,
    pvMaximo,
    percepcao: teste(graus.percepcao, 'sab', modificadores, p.nivel),
    salvamentos: {
      fortitude: teste(graus.fortitude, 'con', modificadores, p.nivel, resiliente),
      reflexos: teste(graus.reflexos, 'des', modificadores, p.nivel, resiliente),
      vontade: teste(graus.vontade, 'sab', modificadores, p.nivel, resiliente),
    },
    cdClasse: graus.cdClasse > 0 && chave ? 10 + modificadores[chave] + bonusProficiencia(graus.cdClasse, p.nivel) : null,
  };
}
