// Estado de mesa por personagem: PV, magias gastas, foco, heroísmo e condições.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CondicaoAtiva, EstadoSessao } from '@/tipos/personagem';
import { armazenamentoLocal, chave } from './armazenamento';

interface EstadoSessoes {
  sessoes: Record<string, EstadoSessao>;
  iniciarSessao: (personagemId: string, pvMaximo: number, focoMaximo: number) => void;
  definirFocoMaximo: (personagemId: string, valor: number) => void;
  /** Recomeça a sessão do zero (PV cheio, sem condições) */
  reiniciar: (personagemId: string, pvMaximo: number, focoMaximo: number) => void;
  /** Positivo cura, negativo causa dano (consome PV temporários primeiro). */
  alterarPv: (personagemId: string, delta: number, pvMaximo: number) => void;
  definirPvTemporarios: (personagemId: string, valor: number) => void;
  gastarEspaco: (personagemId: string, conjuracaoId: string, nivel: number, delta: 1 | -1) => void;
  alternarPreparada: (personagemId: string, conjuracaoId: string, chaveEspaco: string) => void;
  alterarFoco: (personagemId: string, delta: 1 | -1) => void;
  alterarHeroismo: (personagemId: string, delta: 1 | -1) => void;
  definirCondicao: (personagemId: string, condicao: CondicaoAtiva) => void;
  removerCondicao: (personagemId: string, condicaoId: string) => void;
  /** Descanso diário: restaura PV, espaços e foco; mantém condições persistentes. */
  descansar: (personagemId: string, pvMaximo: number) => void;
}

function sessaoNova(personagemId: string, pvMaximo: number, focoMaximo = 0): EstadoSessao {
  return {
    personagemId,
    pv: pvMaximo,
    pvTemporarios: 0,
    pontosHeroismo: 1,
    pontosFocoMaximo: focoMaximo,
    pontosFocoGastos: 0,
    espacosGastos: {},
    preparadasGastas: {},
    condicoes: [],
  };
}

export const useSessao = create<EstadoSessoes>()(
  persist(
    (set) => {
      // Aplica uma alteração à sessão de um personagem, se existir
      const mudar = (id: string, f: (s: EstadoSessao) => EstadoSessao) =>
        set((estado) => {
          const atual = estado.sessoes[id];
          return atual ? { sessoes: { ...estado.sessoes, [id]: f(atual) } } : estado;
        });

      return {
        sessoes: {},

        iniciarSessao: (id, pvMaximo, focoMaximo) =>
          set((estado) =>
            estado.sessoes[id]
              ? estado
              : { sessoes: { ...estado.sessoes, [id]: sessaoNova(id, pvMaximo, focoMaximo) } },
          ),

        reiniciar: (id, pvMaximo, focoMaximo) =>
          set((estado) => ({ sessoes: { ...estado.sessoes, [id]: sessaoNova(id, pvMaximo, focoMaximo) } })),

        definirFocoMaximo: (id, valor) =>
          mudar(id, (s) => ({
            ...s,
            pontosFocoMaximo: Math.min(3, Math.max(0, valor)),
            pontosFocoGastos: Math.min(s.pontosFocoGastos, Math.min(3, Math.max(0, valor))),
          })),

        alterarPv: (id, delta, pvMaximo) =>
          mudar(id, (s) => {
            if (delta >= 0) return { ...s, pv: Math.min(pvMaximo, s.pv + delta) };
            const absorvido = Math.min(s.pvTemporarios, -delta);
            const restante = -delta - absorvido;
            return { ...s, pvTemporarios: s.pvTemporarios - absorvido, pv: Math.max(0, s.pv - restante) };
          }),

        definirPvTemporarios: (id, valor) => mudar(id, (s) => ({ ...s, pvTemporarios: Math.max(0, valor) })),

        gastarEspaco: (id, conjuracaoId, nivel, delta) =>
          mudar(id, (s) => {
            const porNivel = s.espacosGastos[conjuracaoId] ?? {};
            const gastos = Math.max(0, (porNivel[nivel] ?? 0) + delta);
            return {
              ...s,
              espacosGastos: { ...s.espacosGastos, [conjuracaoId]: { ...porNivel, [nivel]: gastos } },
            };
          }),

        alternarPreparada: (id, conjuracaoId, chaveEspaco) =>
          mudar(id, (s) => {
            const gastas = s.preparadasGastas[conjuracaoId] ?? [];
            const novas = gastas.includes(chaveEspaco)
              ? gastas.filter((c) => c !== chaveEspaco)
              : [...gastas, chaveEspaco];
            return { ...s, preparadasGastas: { ...s.preparadasGastas, [conjuracaoId]: novas } };
          }),

        alterarFoco: (id, delta) =>
          mudar(id, (s) => ({
            ...s,
            pontosFocoGastos: Math.min(s.pontosFocoMaximo ?? 0, Math.max(0, s.pontosFocoGastos + delta)),
          })),

        alterarHeroismo: (id, delta) =>
          mudar(id, (s) => ({ ...s, pontosHeroismo: Math.min(3, Math.max(0, s.pontosHeroismo + delta)) })),

        definirCondicao: (id, condicao) =>
          mudar(id, (s) => ({
            ...s,
            condicoes: [...s.condicoes.filter((c) => c.id !== condicao.id), condicao],
          })),

        removerCondicao: (id, condicaoId) =>
          mudar(id, (s) => ({ ...s, condicoes: s.condicoes.filter((c) => c.id !== condicaoId) })),

        descansar: (id, pvMaximo) =>
          mudar(id, (s) => ({
            ...s,
            pv: pvMaximo,
            espacosGastos: {},
            preparadasGastas: {},
            pontosFocoGastos: 0,
          })),
      };
    },
    {
      name: chave('sessao'),
      storage: armazenamentoLocal,
      version: 1,
      skipHydration: true,
    },
  ),
);
