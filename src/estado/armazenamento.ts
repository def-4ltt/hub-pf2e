// Configuração comum de persistência no LocalStorage.
// Cada store tem sua chave e sua versão; ao mudar o formato salvo,
// incremente a versão e trate a conversão em `migrar`.
import { createJSONStorage } from 'zustand/middleware';

export const PREFIXO_CHAVE = 'hub-pf2e';

export const armazenamentoLocal = createJSONStorage(() => localStorage);

export function chave(nome: string): string {
  return `${PREFIXO_CHAVE}:${nome}`;
}

export function gerarId(): string {
  return crypto.randomUUID();
}
