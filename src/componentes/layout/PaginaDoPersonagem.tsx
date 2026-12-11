'use client';
// Carrega o personagem do ?id= da URL (depois que o armazenamento local hidrata).
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Cabecalho } from '@/componentes/ui/Cabecalho';
import { useHidratacao } from '@/estado/hidratacao';
import { usePersonagens } from '@/estado/personagens';
import type { Personagem } from '@/tipos/personagem';

function Conteudo({ render }: { render: (p: Personagem) => React.ReactNode }) {
  const id = useSearchParams().get('id') ?? '';
  const pronto = useHidratacao((s) => s.pronto);
  const personagem = usePersonagens((s) => s.personagens[id]);

  if (!pronto) return null;
  if (!personagem) {
    return (
      <>
        <Cabecalho titulo="Ficha não encontrada" />
        <Link href="/" className="text-sm text-destaque hover:underline">
          Voltar para os personagens
        </Link>
      </>
    );
  }
  return render(personagem);
}

/** useSearchParams exige Suspense na exportação estática */
export function PaginaDoPersonagem({ render }: { render: (p: Personagem) => React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Conteudo render={render} />
    </Suspense>
  );
}
