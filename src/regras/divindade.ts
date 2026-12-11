// Divindade do personagem: quem exige (clérigo e campeão), quais são permitidas
// e o que ela concede (perícia divina, arma favorecida, fonte divina).
import { DIVINDADES, buscarDivindade } from '@/compendio/opcoes';
import type { Tendencia } from '@/tipos/comum';
import type { Divindade } from '@/tipos/opcoes';
import type { Personagem } from '@/tipos/personagem';

/** Classes cujo texto de proficiências depende da divindade */
export const exigeDivindade = (p: Personagem) => p.classeId === 'clerigo' || p.classeId === 'campeao';

/** Tendência da causa do campeão (paladino LB, redentor NB, libertador CB) */
function tendenciaDaCausa(p: Personagem): Tendencia | null {
  const causa = p.escolhasClasse['divindade-e-causa'] ?? '';
  if (causa.startsWith('paladino')) return 'LB';
  if (causa.startsWith('redentor')) return 'NB';
  if (causa.startsWith('libertador')) return 'CB';
  return null;
}

/** O campeão precisa de uma divindade que aceite a tendência da causa dele. */
export function divindadesPermitidas(p: Personagem): Divindade[] {
  const causa = p.classeId === 'campeao' ? tendenciaDaCausa(p) : null;
  return causa ? DIVINDADES.filter((d) => d.tendenciasSeguidores.includes(causa)) : DIVINDADES;
}

export const divindadeDo = (p: Personagem) => buscarDivindade(p.divindadeId);

/** Perícia divina: a única da divindade ou a escolhida entre as opções. */
export function periciaDivina(p: Personagem): string | null {
  const d = divindadeDo(p);
  if (!d) return null;
  if (d.periciasDivinas.length === 1) return d.periciasDivinas[0];
  const escolhida = p.escolhasDivindade?.pericia;
  return escolhida && d.periciasDivinas.includes(escolhida) ? escolhida : null;
}

/** Fonte divina do clérigo: fixa quando a divindade só oferece uma. */
export function fonteDivinaEscolhida(p: Personagem): 'curar' | 'ferir' | null {
  const d = divindadeDo(p);
  if (!d) return null;
  if (d.fonteDivina.length === 1) return d.fonteDivina[0];
  const escolhida = p.escolhasDivindade?.fonte;
  return escolhida && d.fonteDivina.includes(escolhida) ? escolhida : null;
}

/** O que falta escolher sobre a divindade (lista vazia = completo). */
export function pendenciasDaDivindade(p: Personagem): string[] {
  if (!exigeDivindade(p)) return [];
  const d = divindadeDo(p);
  if (!d) return ['Escolha uma divindade'];
  const faltas: string[] = [];
  if (!divindadesPermitidas(p).includes(d)) faltas.push(`${d.nome} não aceita campeões da sua causa`);
  if (!periciaDivina(p)) faltas.push('Escolha a perícia divina');
  if (p.classeId === 'clerigo' && !fonteDivinaEscolhida(p)) faltas.push('Escolha a fonte divina (curar ou ferir)');
  return faltas;
}
