'use client';
// Diálogo para escolher um item do capítulo de Tesouros (alquímicos, mágicos),
// uma linha por variante: "Antídoto (menor)", "Antídoto (moderado)"...
import { Plus, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatarPreco } from '@/compendio/equipamentos';
import { ITENS_TESOURO, NOMES_CATEGORIAS_ITEM } from '@/compendio/itens';
import { normalizarBusca } from '@/compendio/rotulos';
import { CampoBusca } from '@/componentes/compendio/Filtros';
import { Traco } from '@/componentes/ui/Traco';
import type { ItemCompendio } from '@/tipos/item';

export interface OpcaoTesouro {
  /** "antidoto:menor" (ou só o id, sem variantes) */
  chave: string;
  item: ItemCompendio;
  nome: string;
  nivel: number;
  preco: number | null;
}

/** Todas as versões compráveis/criáveis de um item */
export function opcoesDoItem(item: ItemCompendio): OpcaoTesouro[] {
  if (!item.variantes?.length) return [{ chave: item.id, item, nome: item.nome, nivel: item.nivel, preco: item.preco }];
  return item.variantes.map((v) => ({ chave: `${item.id}:${v.tipo}`, item, nome: `${item.nome} (${v.tipo})`, nivel: v.nivel, preco: v.preco }));
}

export const OPCOES_TESOURO = ITENS_TESOURO.flatMap(opcoesDoItem);

export function SeletorTesouro({
  aberto,
  aoFechar,
  aoEscolher,
  filtro = () => true,
  titulo = 'Itens alquímicos e mágicos',
}: {
  aberto: boolean;
  aoFechar: () => void;
  aoEscolher: (o: OpcaoTesouro) => void;
  filtro?: (o: OpcaoTesouro) => boolean;
  titulo?: string;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [busca, setBusca] = useState('');

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  const lista = useMemo(() => {
    const termos = normalizarBusca(busca).split(/\s+/).filter(Boolean);
    return OPCOES_TESOURO.filter(filtro)
      .filter((o) => termos.every((t) => normalizarBusca(`${o.nome} ${o.item.tracos.join(' ')}`).includes(t)))
      .sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, 'pt-BR'))
      .slice(0, 150);
  }, [busca, filtro]);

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
            <h2 className="font-titulo text-lg font-bold">{titulo}</h2>
            <button type="button" onClick={aoFechar} aria-label="Fechar" className="rounded p-1 text-suave hover:text-texto">
              <X className="size-5" />
            </button>
          </div>
          <CampoBusca valor={busca} aoMudar={setBusca} rotulo="Buscar por nome ou traço" />
        </header>
        <ul className="flex-1 space-y-1.5 overflow-y-auto p-4">
          {lista.map((o) => (
            <li key={o.chave}>
              <button
                type="button"
                onClick={() => {
                  aoEscolher(o);
                  aoFechar();
                }}
                className="flex w-full items-start gap-3 rounded-lg border border-borda px-3 py-2 text-left hover:border-destaque hover:bg-superficie-alta/50"
              >
                <Plus aria-hidden className="mt-0.5 size-4 shrink-0 text-destaque" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{o.nome}</span>
                    <span className="text-xs text-suave">nível {o.nivel}</span>
                    {o.item.raridade !== 'comum' && <Traco nome={o.item.raridade} raridade={o.item.raridade} />}
                  </span>
                  <span className="block text-xs text-suave">
                    {NOMES_CATEGORIAS_ITEM[o.item.categoria]} · {o.item.tracos.join(', ')}
                  </span>
                </span>
                <span className="shrink-0 text-right text-xs tabular-nums text-suave">
                  {o.preco !== null ? formatarPreco(o.preco) : '—'}
                  <br />
                  Vol {o.item.volume ?? '—'}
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
