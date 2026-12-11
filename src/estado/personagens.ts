import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Personagem } from '@/tipos/personagem';
import { armazenamentoLocal, chave } from './armazenamento';

interface EstadoPersonagens {
  personagens: Record<string, Personagem>;
  adicionar: (personagem: Personagem) => void;
  atualizar: (id: string, alteracoes: Partial<Personagem>) => void;
  remover: (id: string) => void;
  importar: (personagem: Personagem) => void;
}

export const usePersonagens = create<EstadoPersonagens>()(
  persist(
    (set) => ({
      personagens: {},

      adicionar: (personagem) =>
        set((s) => ({ personagens: { ...s.personagens, [personagem.id]: personagem } })),

      atualizar: (id, alteracoes) =>
        set((s) => {
          const atual = s.personagens[id];
          if (!atual) return s;
          return {
            personagens: {
              ...s.personagens,
              [id]: { ...atual, ...alteracoes, atualizadoEm: new Date().toISOString() },
            },
          };
        }),

      remover: (id) =>
        set((s) => {
          const resto = { ...s.personagens };
          delete resto[id];
          return { personagens: resto };
        }),

      // Para compartilhar fichas com os jogadores via arquivo JSON
      importar: (personagem) =>
        set((s) => ({ personagens: { ...s.personagens, [personagem.id]: personagem } })),
    }),
    {
      name: chave('personagens'),
      storage: armazenamentoLocal,
      version: 1,
      skipHydration: true,
    },
  ),
);

export function listarPersonagens(personagens: Record<string, Personagem>): Personagem[] {
  return Object.values(personagens).sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
}
