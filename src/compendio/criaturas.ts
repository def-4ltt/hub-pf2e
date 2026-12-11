'use client';
// Criaturas dos Bestiários 1 e 2. São carregadas sob demanda (2,4 MB),
// só quando alguma tela do bestiário é aberta.
import { useEffect, useState } from 'react';
import type { Criatura } from '@/tipos/criatura';

let cache: Promise<Criatura[]> | null = null;

export function carregarCriaturas(): Promise<Criatura[]> {
  cache ??= Promise.all([import('@/dados/criaturas-b1.json'), import('@/dados/criaturas-b2.json')]).then(([b1, b2]) => {
    const primeiro = b1.default as unknown as Criatura[];
    const ids = new Set(primeiro.map((c) => c.id));
    // Mesmo id nos dois livros (ex.: serpente-marinha): o do Bestiário 2 ganha sufixo
    const segundo = (b2.default as unknown as Criatura[]).map((c) => (ids.has(c.id) ? { ...c, id: `${c.id}-b2` } : c));
    return [...primeiro, ...segundo];
  });
  return cache;
}

export function useCriaturas(): Criatura[] | null {
  const [criaturas, setCriaturas] = useState<Criatura[] | null>(null);
  useEffect(() => {
    let ativo = true;
    void carregarCriaturas().then((c) => ativo && setCriaturas(c));
    return () => {
      ativo = false;
    };
  }, []);
  return criaturas;
}
