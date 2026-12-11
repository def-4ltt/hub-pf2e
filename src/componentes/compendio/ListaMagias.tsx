'use client';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { FILTRO_VAZIO, MAGIAS, filtrarMagias, type FiltroMagias } from '@/compendio/magias';
import { NOMES_CATEGORIAS_MAGIA, NOMES_ESCOLAS, NOMES_TRADICOES } from '@/compendio/rotulos';
import type { EscolaMagia, Tradicao } from '@/tipos/comum';
import type { CategoriaMagia } from '@/tipos/magia';
import { CartaoMagia } from './CartaoMagia';
import { CampoBusca, GrupoChips } from './Filtros';

const CATEGORIAS = (Object.keys(NOMES_CATEGORIAS_MAGIA) as CategoriaMagia[]).map((c) => ({
  valor: c,
  nome: NOMES_CATEGORIAS_MAGIA[c],
}));
const TRADICOES = (Object.keys(NOMES_TRADICOES) as Tradicao[]).map((t) => ({ valor: t, nome: NOMES_TRADICOES[t] }));
const NIVEIS = Array.from({ length: 10 }, (_, i) => ({ valor: i + 1, nome: String(i + 1) }));

// Renderização em lotes para manter a lista leve
const LOTE = 60;

export function ListaMagias() {
  const [filtro, setFiltro] = useState<FiltroMagias>(FILTRO_VAZIO);

  // Links do bestiário abrem /magias?busca=nome
  useEffect(() => {
    const busca = new URLSearchParams(window.location.search).get('busca');
    if (busca) setFiltro((f) => ({ ...f, busca }));
  }, []);
  const [abertas, setAbertas] = useState<Set<string>>(new Set());
  const [limite, setLimite] = useState(LOTE);
  const filtroAdiado = useDeferredValue(filtro);

  const resultado = useMemo(() => filtrarMagias(MAGIAS, filtroAdiado), [filtroAdiado]);

  const mudar = <K extends keyof FiltroMagias>(chave: K, valor: FiltroMagias[K]) => {
    setFiltro((f) => ({ ...f, [chave]: valor }));
    setLimite(LOTE);
  };

  const alternar = (id: string) =>
    setAbertas((s) => {
      const novo = new Set(s);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });

  const temFiltro = JSON.stringify(filtro) !== JSON.stringify(FILTRO_VAZIO);

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-xl border border-borda bg-superficie shadow-cartao p-4">
        <CampoBusca valor={filtro.busca} aoMudar={(v) => mudar('busca', v)} rotulo="Buscar por nome ou traço" />
        <GrupoChips rotulo="Tipo" opcoes={CATEGORIAS} selecionados={filtro.categorias} aoMudar={(v) => mudar('categorias', v)} />
        <GrupoChips rotulo="Nível" opcoes={NIVEIS} selecionados={filtro.niveis} aoMudar={(v) => mudar('niveis', v)} />
        <GrupoChips rotulo="Tradição" opcoes={TRADICOES} selecionados={filtro.tradicoes} aoMudar={(v) => mudar('tradicoes', v)} />
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-suave">
            Escola
            <select
              value={filtro.escola}
              onChange={(e) => mudar('escola', e.target.value as EscolaMagia | '')}
              className="rounded-md border border-borda bg-superficie px-2 py-1 text-sm normal-case tracking-normal text-texto focus:border-destaque focus:outline-none"
            >
              <option value="">Todas</option>
              {(Object.keys(NOMES_ESCOLAS) as EscolaMagia[]).map((e) => (
                <option key={e} value={e}>
                  {NOMES_ESCOLAS[e]}
                </option>
              ))}
            </select>
          </label>
          {temFiltro && (
            <button
              type="button"
              onClick={() => {
                setFiltro(FILTRO_VAZIO);
                setLimite(LOTE);
              }}
              className="text-xs text-destaque hover:underline"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      <p className="text-sm text-suave" aria-live="polite">
        {resultado.length} {resultado.length === 1 ? 'resultado' : 'resultados'}
      </p>

      {resultado.length === 0 ? (
        <p className="rounded-lg border border-dashed border-borda p-8 text-center text-sm text-suave">
          Nenhuma magia com esses filtros.
        </p>
      ) : (
        <ul className="space-y-2">
          {resultado.slice(0, limite).map((m) => (
            <li key={m.id}>
              <CartaoMagia magia={m} aberto={abertas.has(m.id)} alternar={() => alternar(m.id)} />
            </li>
          ))}
        </ul>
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
