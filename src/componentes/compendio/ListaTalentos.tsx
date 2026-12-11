'use client';
import { useDeferredValue, useMemo, useState } from 'react';
import {
  ANCESTRALIDADES_LB,
  CLASSES_LB,
  FILTRO_TALENTOS_VAZIO,
  NOMES_CATEGORIAS_TALENTO,
  TALENTOS,
  filtrarTalentos,
  type FiltroTalentos,
} from '@/compendio/talentos';
import type { CategoriaTalento } from '@/tipos/talento';
import { CartaoTalento } from './CartaoTalento';
import { CampoBusca, GrupoChips } from './Filtros';

const CATEGORIAS = (Object.keys(NOMES_CATEGORIAS_TALENTO) as CategoriaTalento[]).map((c) => ({
  valor: c,
  nome: NOMES_CATEGORIAS_TALENTO[c],
}));
const NIVEIS = Array.from({ length: 20 }, (_, i) => ({ valor: i + 1, nome: String(i + 1) }));
const capitalizar = (s: string) => s.charAt(0).toLocaleUpperCase('pt-BR') + s.slice(1);

const LOTE = 60;

export function ListaTalentos() {
  const [filtro, setFiltro] = useState<FiltroTalentos>(FILTRO_TALENTOS_VAZIO);
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [limite, setLimite] = useState(LOTE);
  const filtroAdiado = useDeferredValue(filtro);

  const resultado = useMemo(() => filtrarTalentos(TALENTOS, filtroAdiado), [filtroAdiado]);

  const mudar = <K extends keyof FiltroTalentos>(chave: K, valor: FiltroTalentos[K]) => {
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

  const temFiltro = JSON.stringify(filtro) !== JSON.stringify(FILTRO_TALENTOS_VAZIO);

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-xl border border-borda bg-superficie shadow-cartao p-4">
        <CampoBusca valor={filtro.busca} aoMudar={(v) => mudar('busca', v)} rotulo="Buscar por nome ou traço" />
        <GrupoChips rotulo="Tipo" opcoes={CATEGORIAS} selecionados={filtro.categorias} aoMudar={(v) => mudar('categorias', v)} />
        <GrupoChips rotulo="Nível" opcoes={NIVEIS} selecionados={filtro.niveis} aoMudar={(v) => mudar('niveis', v)} />
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-suave">
            Classe / ancestralidade
            <select
              value={filtro.dono}
              onChange={(e) => mudar('dono', e.target.value)}
              className="rounded-md border border-borda bg-superficie px-2 py-1 text-sm normal-case tracking-normal text-texto focus:border-destaque focus:outline-none"
            >
              <option value="">Todas</option>
              <optgroup label="Classes">
                {CLASSES_LB.map((c) => (
                  <option key={c} value={c}>
                    {capitalizar(c)}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Ancestralidades">
                {ANCESTRALIDADES_LB.map((a) => (
                  <option key={a} value={a}>
                    {capitalizar(a)}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          {temFiltro && (
            <button
              type="button"
              onClick={() => {
                setFiltro(FILTRO_TALENTOS_VAZIO);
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
          Nenhum talento com esses filtros.
        </p>
      ) : (
        <ul className="space-y-2">
          {resultado.slice(0, limite).map((t) => (
            <li key={t.id}>
              <CartaoTalento talento={t} aberto={abertos.has(t.id)} alternar={() => alternar(t.id)} />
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
