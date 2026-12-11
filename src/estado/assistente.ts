// Rascunho do Criador de Ficha (wizard). Persistido para que fechar a aba
// não perca o progresso.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { criarPersonagemVazio, type Personagem } from '@/tipos/personagem';
import { armazenamentoLocal, chave, gerarId } from './armazenamento';

export type IdPasso =
  | 'conceito'
  | 'ancestralidade'
  | 'biografia'
  | 'classe'
  | 'atributos'
  | 'pericias'
  | 'talentos'
  | 'magias'
  | 'equipamento'
  | 'revisao';

interface EstadoAssistente {
  rascunho: Personagem | null;
  passoAtual: IdPasso;
  iniciar: () => void;
  alterar: (alteracoes: Partial<Personagem>) => void;
  irPara: (passo: IdPasso) => void;
  descartar: () => void;
}

export const useAssistente = create<EstadoAssistente>()(
  persist(
    (set) => ({
      rascunho: null,
      passoAtual: 'conceito',

      iniciar: () => set({ rascunho: criarPersonagemVazio(gerarId()), passoAtual: 'conceito' }),

      alterar: (alteracoes) =>
        set((s) => (s.rascunho ? { rascunho: { ...s.rascunho, ...alteracoes } } : s)),

      irPara: (passo) => set({ passoAtual: passo }),

      descartar: () => set({ rascunho: null, passoAtual: 'conceito' }),
    }),
    {
      name: chave('assistente'),
      storage: armazenamentoLocal,
      version: 1,
      skipHydration: true,
    },
  ),
);
