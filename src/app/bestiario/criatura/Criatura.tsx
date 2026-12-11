'use client';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCriaturas } from '@/compendio/criaturas';
import { BlocoEstatisticas } from '@/componentes/bestiario/BlocoEstatisticas';
import { LegendaAcoes } from '@/componentes/ui/IconeAcao';

export function Criatura() {
  const id = useSearchParams().get('id') ?? '';
  const criaturas = useCriaturas();
  if (!criaturas) return <p className="text-sm text-suave">Carregando…</p>;
  const c = criaturas.find((x) => x.id === id);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/bestiario" className="inline-flex items-center gap-1 text-sm text-suave hover:text-destaque">
          <ArrowLeft aria-hidden className="size-4" /> Bestiário
        </Link>
        <LegendaAcoes />
      </div>
      {c ? (
        <article className="rounded-xl border border-borda bg-superficie p-5 shadow-cartao">
          <header className="mb-3 flex items-baseline justify-between gap-4 border-b-2 border-destaque pb-2">
            <h1 className="font-titulo text-2xl font-bold">{c.nome}</h1>
            <span className="font-titulo text-lg font-bold text-destaque">Criatura {c.nivel}</span>
          </header>
          <BlocoEstatisticas c={c} />
        </article>
      ) : (
        <p className="text-sm text-suave">Criatura não encontrada.</p>
      )}
    </div>
  );
}
