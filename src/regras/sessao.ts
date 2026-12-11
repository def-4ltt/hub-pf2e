// Recursos diários usados no painel de sessão.
import { buscarClasse } from '@/compendio/opcoes';
import type { Personagem } from '@/tipos/personagem';
import { calcularModificadores, calcularValores } from './atributos';
import { pontosDeFocoMaximos } from './foco';
import { concessoesDoPersonagem } from './subclasse';

export interface EspacosDoNivel {
  nivel: number;
  total: number;
}

/** Espaços de magia por nível, da tabela "Magias de X por Dia" da classe. */
export function espacosDoDia(p: Personagem): { truques: number; espacos: EspacosDoNivel[] } | null {
  const classe = buscarClasse(p.classeId);
  const linha = classe?.magiasPorDia?.find((l) => l.nivel === p.nivel);
  if (!linha) return null;
  return {
    truques: linha.truques,
    espacos: linha.espacos.map((total, i) => ({ nivel: i + 1, total })).filter((e) => e.total > 0),
  };
}

/**
 * Fonte Divina (clérigo): espaços adicionais iguais a 1 + modificador de
 * Carisma, do maior nível de magia que você pode conjurar, só para curar/ferir.
 */
export function fonteDivina(p: Personagem): EspacosDoNivel | null {
  if (p.classeId !== 'clerigo') return null;
  const dia = espacosDoDia(p);
  const maior = dia?.espacos.at(-1)?.nivel;
  if (!maior) return null;
  const mods = calcularModificadores(calcularValores(p.aumentos, p.nivel));
  return { nivel: maior, total: Math.max(0, 1 + mods.car) };
}

/** Sugestão inicial de Pontos de Foco: 1 se o personagem já tem uma magia de foco no 1º nível. */
export function focoInicialSugerido(p: Personagem): number {
  return pontosDeFocoMaximos(p);
}

/** Regra antiga (só 1º nível), mantida para referência */
export function focoDoPrimeiroNivel(p: Personagem): number {
  if (concessoesDoPersonagem(p).magiaDeFocoInicial) return 1;
  // Bardo (composições), campeão (magias de devoção) e sacerdote enclausurado (domínio)
  if (p.classeId === 'bardo' || p.classeId === 'campeao') return 1;
  if (p.classeId === 'clerigo' && p.escolhasClasse.doutrina === 'sacerdote-enclausurado') return 1;
  if (p.classeId === 'druida') return 1;
  return 0;
}
