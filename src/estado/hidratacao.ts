'use client';
// Os stores usam skipHydration para evitar divergência entre o HTML do
// servidor (sem LocalStorage) e o cliente. A reidratação acontece uma vez,
// no ProvedorEstado, e os componentes esperam `pronto` antes de ler dados.
import { create } from 'zustand';
import { useAssistente } from './assistente';
import { usePersonagens } from './personagens';
import { useSessao } from './sessao';

export const useHidratacao = create<{ pronto: boolean }>(() => ({ pronto: false }));

export async function reidratarTudo(): Promise<void> {
  await Promise.all([
    usePersonagens.persist.rehydrate(),
    useAssistente.persist.rehydrate(),
    useSessao.persist.rehydrate(),
  ]);
  useHidratacao.setState({ pronto: true });
}
