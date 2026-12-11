import type { CustoAcao } from '@/tipos/comum';

const SIMBOLOS = { 1: '◆', 2: '◆◆', 3: '◆◆◆', L: '◇', R: '⟲' } as const;
const DESCRICOES = { 1: '1 ação', 2: '2 ações', 3: '3 ações', L: 'Ação livre', R: 'Reação' } as const;

/** Ícone de ação no estilo do livro. Aceita o custo estruturado ou o código "[1]" do texto. */
export function IconeAcao({ codigo, className = '' }: { codigo: keyof typeof SIMBOLOS; className?: string }) {
  return (
    <span
      role="img"
      aria-label={DESCRICOES[codigo]}
      title={DESCRICOES[codigo]}
      // indent-0: inline-block herda text-indent do parágrafo (o bloco de
      // estatísticas usa recuo negativo) e o ícone acabava sobre o texto
      className={`inline-block indent-0 whitespace-nowrap align-[0.05em] text-[0.8em] tracking-[-0.1em] text-destaque ${className}`}
    >
      {SIMBOLOS[codigo]}
    </span>
  );
}

/** Legenda dos ícones de ação, para as páginas do compêndio e do bestiário */
export function LegendaAcoes({ className = '' }: { className?: string }) {
  return (
    <dl
      aria-label="Legenda dos ícones de ação"
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-borda bg-superficie px-3 py-2 text-xs text-suave ${className}`}
    >
      {(Object.keys(SIMBOLOS) as (keyof typeof SIMBOLOS)[]).map((c) => (
        <div key={c} className="flex items-center gap-1.5">
          <dt>
            <IconeAcao codigo={c} className="text-sm" />
          </dt>
          <dd>{DESCRICOES[c]}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CustoAcaoVisual({ custo }: { custo: CustoAcao }) {
  switch (custo.tipo) {
    case 'acoes':
      return custo.max && custo.max !== custo.min ? (
        <span>
          <IconeAcao codigo={custo.min} /> a <IconeAcao codigo={custo.max} />
        </span>
      ) : (
        <IconeAcao codigo={custo.min} />
      );
    case 'livre':
      return <IconeAcao codigo="L" />;
    case 'reacao':
      return <IconeAcao codigo="R" />;
    case 'tempo':
      return <span>{custo.texto}</span>;
  }
}
