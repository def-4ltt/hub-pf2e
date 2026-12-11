'use client';
// Diálogo para escolher um item do catálogo de equipamentos do Livro Básico.
import { Plus, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  EQUIPAMENTOS,
  NOMES_CATEGORIA_ARMA,
  NOMES_CATEGORIA_ARMADURA,
  NOMES_DANO,
} from '@/compendio/equipamentos';
import { normalizarBusca } from '@/compendio/rotulos';
import { CampoBusca } from '@/componentes/compendio/Filtros';
import { Traco } from '@/componentes/ui/Traco';
import type { Equipamento } from '@/tipos/equipamento';

export type TipoCatalogo = Equipamento['tipoItem'];

const TITULOS: Record<TipoCatalogo, string> = { arma: 'Armas', armadura: 'Armaduras', escudo: 'Escudos', item: 'Itens' };

/** Resumo de uma linha com as estatísticas principais do item. */
export function resumoEquipamento(e: Equipamento): string {
  switch (e.tipoItem) {
    case 'arma':
      return [
        NOMES_CATEGORIA_ARMA[e.categoria],
        `${e.dano} ${NOMES_DANO[e.tipoDano] ?? e.tipoDano}`,
        e.distancia ? `${String(e.distancia).replace('.', ',')} m` : null,
        `${e.maos} mão(s)`,
        e.grupo,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'armadura':
      return [
        NOMES_CATEGORIA_ARMADURA[e.categoria],
        `CA +${e.bonusCa}`,
        e.limiteDes !== null ? `Des máx. +${e.limiteDes}` : null,
        e.penalidadeTestes ? `testes ${e.penalidadeTestes}` : null,
        e.forca ? `For ${e.forca}` : null,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'escudo':
      return `CA +${e.bonusCa} · Dureza ${e.dureza} · PV ${e.pv} (LQ ${e.limiar})`;
    case 'item':
      return [e.categoria === 'alquimico' ? 'Alquímico' : 'Aventura', e.maos ? `${e.maos} mão(s)` : null].filter(Boolean).join(' · ');
  }
}

export function SeletorCatalogo({
  tipos,
  aberto,
  aoFechar,
  aoEscolher,
}: {
  tipos: TipoCatalogo[];
  aberto: boolean;
  aoFechar: () => void;
  aoEscolher: (e: Equipamento) => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<TipoCatalogo>(tipos[0]);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  const lista = useMemo(() => {
    const termos = normalizarBusca(busca).split(/\s+/).filter(Boolean);
    return EQUIPAMENTOS.filter((e) => e.tipoItem === tipo)
      .filter((e) => termos.every((t) => normalizarBusca(`${e.nome} ${e.tracos.join(' ')}`).includes(t)))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [busca, tipo]);

  return (
    <dialog
      ref={dialogo}
      onClose={aoFechar}
      onClick={(e) => e.target === dialogo.current && aoFechar()}
      className="m-auto max-h-[85dvh] w-[min(42rem,calc(100vw-2rem))] rounded-xl border border-borda bg-superficie p-0 text-texto shadow-2xl backdrop:bg-black/50"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <header className="space-y-3 border-b border-borda p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-titulo text-lg font-bold">Catálogo do Livro Básico</h2>
            <button type="button" onClick={aoFechar} aria-label="Fechar" className="rounded p-1 text-suave hover:text-texto">
              <X className="size-5" />
            </button>
          </div>
          {tipos.length > 1 && (
            <div className="flex flex-wrap gap-1.5" role="tablist">
              {tipos.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tipo === t}
                  onClick={() => setTipo(t)}
                  className="rounded-md border border-borda px-3 py-1 text-sm aria-selected:border-destaque aria-selected:bg-destaque aria-selected:text-destaque-texto"
                >
                  {TITULOS[t]}
                </button>
              ))}
            </div>
          )}
          <CampoBusca valor={busca} aoMudar={setBusca} rotulo="Buscar por nome ou traço" />
        </header>
        <ul className="flex-1 space-y-1.5 overflow-y-auto p-4">
          {lista.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => {
                  aoEscolher(e);
                  aoFechar();
                }}
                className="flex w-full items-start gap-3 rounded-lg border border-borda px-3 py-2 text-left hover:border-destaque hover:bg-superficie-alta/50"
              >
                <Plus aria-hidden className="mt-0.5 size-4 shrink-0 text-destaque" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{e.nome}</span>
                    {e.nivel > 0 && <span className="text-xs text-suave">nível {e.nivel}</span>}
                    {e.raridade !== 'comum' && <Traco nome={e.raridade} raridade={e.raridade} />}
                  </span>
                  <span className="block text-xs text-suave">{resumoEquipamento(e)}</span>
                  {e.tracos.length > 0 && <span className="block text-xs text-suave">Traços: {e.tracos.join(', ')}</span>}
                </span>
                <span className="shrink-0 text-right text-xs tabular-nums text-suave">
                  {e.precoTexto}
                  <br />
                  Vol {e.volume ?? '—'}
                </span>
              </button>
            </li>
          ))}
          {lista.length === 0 && <li className="text-sm text-suave">Nada encontrado.</li>}
        </ul>
      </div>
    </dialog>
  );
}
