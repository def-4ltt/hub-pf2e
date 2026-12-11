// Conjuração no 1º nível. As quantidades vêm do texto das características
// de cada classe no Livro Básico:
// - Bardo (Repertório de Magias): "duas magias ocultistas de 1º nível e cinco truques mágicos"
// - Feiticeiro (Repertório de Magias): "duas magias de 1º nível e quatro truques mágicos",
//   mais a magia e o truque concedidos pela linhagem
// - Mago (Conjuração Arcana): grimório com "10 truques mágicos arcanos e cinco magias arcanas
//   de 1º nível"; o especialista adiciona uma magia de 1º nível da sua escola
// - Clérigo/Druida: preparam diariamente "duas magias de 1º nível e cinco truques"
//   dentre as magias comuns da lista inteira — não há escolha permanente na criação
import { buscarClasse } from '@/compendio/opcoes';
import type { Tradicao } from '@/tipos/comum';
import type { Personagem } from '@/tipos/personagem';
import { concessoesDoPersonagem } from './subclasse';

export interface RegraConjuracaoInicial {
  /** O que o jogador escolhe na criação */
  modelo: 'repertorio' | 'grimorio' | 'lista';
  truques: number;
  primeiroNivel: number;
  /** Preparadas por dia no 1º nível (conjuradores preparados) */
  preparaTruques?: number;
  preparaPrimeiro?: number;
}

const REGRAS: Record<string, RegraConjuracaoInicial> = {
  bardo: { modelo: 'repertorio', truques: 5, primeiroNivel: 2 },
  feiticeiro: { modelo: 'repertorio', truques: 4, primeiroNivel: 2 },
  mago: { modelo: 'grimorio', truques: 10, primeiroNivel: 5, preparaTruques: 5, preparaPrimeiro: 2 },
  clerigo: { modelo: 'lista', truques: 0, primeiroNivel: 0, preparaTruques: 5, preparaPrimeiro: 2 },
  druida: { modelo: 'lista', truques: 0, primeiroNivel: 0, preparaTruques: 5, preparaPrimeiro: 2 },
};

export interface ConjuracaoInicial extends RegraConjuracaoInicial {
  tradicao: Tradicao | null;
  /** Mago especialista: +1 magia de 1º nível da escola no grimório */
  escolaExtra?: string;
}

export function conjuracaoInicial(p: Personagem): ConjuracaoInicial | null {
  const classe = buscarClasse(p.classeId);
  const regra = classe && REGRAS[classe.id];
  if (!classe?.conjuracao || !regra) return null;
  const concessoes = concessoesDoPersonagem(p);
  const tradicao = classe.conjuracao.tradicao === 'escolha' ? (concessoes.tradicao ?? null) : classe.conjuracao.tradicao;
  const resultado: ConjuracaoInicial = { ...regra, tradicao };
  const escola = p.escolhasClasse['escola-arcana'];
  if (classe.id === 'mago' && escola && escola !== 'universalista') {
    resultado.primeiroNivel += 1;
    resultado.escolaExtra = escola;
  }
  return resultado;
}
