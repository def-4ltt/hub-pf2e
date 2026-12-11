'use client';
import { useDeferredValue, useMemo, useState } from 'react';
import { FILTRO_ITENS_VAZIO, ITENS_TESOURO, NOMES_CATEGORIAS_ITEM, filtrarItens, type FiltroItens } from '@/compendio/itens';
import type { ItemCompendio } from '@/tipos/item';
import { CartaoItem } from './CartaoItem';
import { CampoBusca, GrupoChips } from './Filtros';

const CATEGORIAS = (Object.keys(NOMES_CATEGORIAS_ITEM) as ItemCompendio['categoria'][]).map((c) => ({ valor: c, nome: NOMES_CATEGORIAS_ITEM[c] }));
const LOTE = 60;

export function ListaItens() {
  const [filtro, setFiltro] = useState<FiltroItens>(FILTRO_ITENS_VAZIO);
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [limite, setLimite] = useState(LOTE);
  const filtroAdiado = useDeferredValue(filtro);
  const resultado = useMemo(
    () => filtrarItens(ITENS_TESOURO, filtroAdiado).sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, 'pt-BR')),
    [filtroAdiado],
  );

  const mudar = <K extends keyof FiltroItens>(chave: K, valor: FiltroItens[K]) => {
    setFiltro((f) => ({ ...f, [chave]: valor }));
    setLimite(LOTE);
  };
  const alternar = (id: string) =>
    setAbertos((s) => {
      const novo = new Set(s);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
        <CampoBusca valor={filtro.busca} aoMudar={(v) => mudar('busca', v)} rotulo="Buscar por nome ou traço" />
        <GrupoChips rotulo="Tipo" opcoes={CATEGORIAS} selecionados={filtro.categorias} aoMudar={(v) => mudar('categorias', v)} />
        <label className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-suave">
          Nível máximo
          <select
            value={filtro.nivelMaximo ?? ''}
            onChange={(e) => mudar('nivelMaximo', e.target.value ? Number(e.target.value) : null)}
            className="rounded-md border border-borda bg-superficie px-2 py-1 text-sm normal-case tracking-normal text-texto focus:border-destaque focus:outline-none"
          >
            <option value="">Todos</option>
            {Array.from({ length: 20 }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="text-sm text-suave" aria-live="polite">
        {resultado.length} {resultado.length === 1 ? 'resultado' : 'resultados'}
      </p>

      <ul className="space-y-2">
        {resultado.slice(0, limite).map((i) => (
          <li key={i.id}>
            <CartaoItem item={i} aberto={abertos.has(i.id)} alternar={() => alternar(i.id)} />
          </li>
        ))}
      </ul>
      {resultado.length === 0 && (
        <p className="rounded-lg border border-dashed border-borda p-8 text-center text-sm text-suave">Nenhum item com esses filtros.</p>
      )}
      {limite < resultado.length && (
        <button
          type="button"
          onClick={() => setLimite((l) => l + LOTE)}
          className="w-full rounded-md border border-borda py-2 text-sm text-suave hover:border-destaque hover:text-texto"
        >
          Mostrar mais ({resultado.length - limite} restantes)
        </button>
      )}
    </div>
  );
}
