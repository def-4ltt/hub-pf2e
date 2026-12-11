'use client';
import { Search, X } from 'lucide-react';

export function CampoBusca({
  valor,
  aoMudar,
  rotulo,
}: {
  valor: string;
  aoMudar: (v: string) => void;
  rotulo: string;
}) {
  return (
    <label className="relative block">
      <span className="sr-only">{rotulo}</span>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-suave" />
      <input
        type="search"
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder={rotulo}
        className="w-full rounded-md border border-borda bg-superficie py-2 pl-9 pr-9 text-sm placeholder:text-suave focus:border-destaque focus:outline-none"
      />
      {valor && (
        <button
          type="button"
          onClick={() => aoMudar('')}
          aria-label="Limpar busca"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-suave hover:text-texto"
        >
          <X className="size-4" />
        </button>
      )}
    </label>
  );
}

/** Grupo de botões liga/desliga para seleção múltipla. */
export function GrupoChips<T extends string | number>({
  rotulo,
  opcoes,
  selecionados,
  aoMudar,
}: {
  rotulo: string;
  opcoes: { valor: T; nome: string }[];
  selecionados: T[];
  aoMudar: (v: T[]) => void;
}) {
  const alternar = (v: T) =>
    aoMudar(selecionados.includes(v) ? selecionados.filter((s) => s !== v) : [...selecionados, v]);

  return (
    <fieldset className="flex flex-wrap items-center gap-1.5">
      <legend className="sr-only">{rotulo}</legend>
      <span aria-hidden className="mr-1 text-xs font-medium uppercase tracking-wide text-suave">
        {rotulo}
      </span>
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={selecionados.includes(o.valor)}
          onClick={() => alternar(o.valor)}
          className="min-w-8 rounded-md border border-borda px-2 py-1 text-xs text-suave hover:border-destaque hover:text-texto aria-pressed:border-destaque aria-pressed:bg-destaque aria-pressed:text-destaque-texto"
        >
          {o.nome}
        </button>
      ))}
    </fieldset>
  );
}
