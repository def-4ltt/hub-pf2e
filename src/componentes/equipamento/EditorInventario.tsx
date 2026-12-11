'use client';
import { Backpack, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatarPreco, itemDoCatalogo } from '@/compendio/equipamentos';
import { calcularCarga } from '@/regras/combate';
import type { ItemInventario, Personagem } from '@/tipos/personagem';
import { SeletorCatalogo } from './SeletorCatalogo';
import { SeletorTesouro } from './SeletorTesouro';

const CAMPO = 'w-full rounded-md border border-borda bg-superficie px-2 py-1.5 text-sm focus:border-destaque focus:outline-none';
const numero = (v: string) => Number(v.replace(',', '.')) || 0;

export function EditorInventario({
  p,
  atualizar,
  mostrarMoedas = true,
}: {
  p: Personagem;
  atualizar: (a: Partial<Personagem>) => void;
  mostrarMoedas?: boolean;
}) {
  const [catalogo, setCatalogo] = useState(false);
  const [tesouro, setTesouro] = useState(false);
  const [novo, setNovo] = useState('');
  const carga = calcularCarga(p);

  const salvar = (lista: ItemInventario[]) => atualizar({ inventario: lista });
  const mudar = (indice: number, alt: Partial<ItemInventario>) =>
    salvar(p.inventario.map((i, j) => (j === indice ? { ...i, ...alt } : i)));
  const adicionar = (item: ItemInventario) => {
    // Mesmo item do catálogo: soma a quantidade
    const existente = item.itemId ? p.inventario.findIndex((i) => i.itemId === item.itemId) : -1;
    if (existente >= 0) mudar(existente, { quantidade: p.inventario[existente].quantidade + 1 });
    else salvar([...p.inventario, item]);
  };

  const estado =
    carga.volume > carga.maximo ? 'acima do máximo' : carga.volume > carga.limite ? 'sobrecarregado' : 'sem penalidade';

  return (
    <section className="space-y-3 rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-titulo text-base font-bold">
          <Backpack aria-hidden className="size-4 text-destaque" /> Inventário
        </h2>
        <span className={`text-xs ${carga.volume > carga.limite ? 'font-semibold text-destaque' : 'text-suave'}`}>
          Volume {carga.volume} / {carga.limite} ({estado})
        </span>
      </div>

      <ul className="space-y-1">
        {p.inventario.map((i, indice) => (
          <li key={`${i.nome}-${indice}`} className="flex items-center gap-2 text-sm">
            <input
              value={i.quantidade}
              onChange={(e) => mudar(indice, { quantidade: Math.max(1, Math.floor(numero(e.target.value))) })}
              inputMode="numeric"
              aria-label={`Quantidade de ${i.nome}`}
              className="w-12 rounded border border-borda bg-superficie px-1 py-0.5 text-center"
            />
            <input
              value={i.nome}
              onChange={(e) => mudar(indice, { nome: e.target.value })}
              aria-label="Nome do item"
              className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 hover:border-borda focus:border-destaque focus:outline-none"
            />
            <span className="w-14 text-right text-xs tabular-nums text-suave" title="Volume">
              {i.volume ?? '—'}
            </span>
            <span className="w-14 text-right text-xs tabular-nums text-suave" title="Preço unitário">
              {i.preco !== undefined ? formatarPreco(i.preco) : '—'}
            </span>
            <button type="button" onClick={() => salvar(p.inventario.filter((_, j) => j !== indice))} aria-label={`Remover ${i.nome}`} className="text-suave hover:text-destaque">
              <Trash2 className="size-3.5" />
            </button>
          </li>
        ))}
        {p.inventario.length === 0 && <li className="text-sm text-suave">Inventário vazio.</li>}
      </ul>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setCatalogo(true)} className="flex items-center gap-1 rounded-md bg-destaque px-2.5 py-1.5 text-xs font-semibold text-destaque-texto hover:bg-destaque-escuro">
          <Plus aria-hidden className="size-3.5" /> Do catálogo
        </button>
        <button type="button" onClick={() => setTesouro(true)} className="flex items-center gap-1 rounded-md border border-destaque px-2.5 py-1.5 text-xs font-semibold text-destaque hover:bg-destaque hover:text-destaque-texto">
          <Plus aria-hidden className="size-3.5" /> Alquímicos e mágicos
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!novo.trim()) return;
            adicionar({ nome: novo.trim(), quantidade: 1 });
            setNovo('');
          }}
          className="flex flex-1 gap-2"
        >
          <input value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Item personalizado" aria-label="Item personalizado" className={CAMPO} />
          <button type="submit" aria-label="Adicionar item personalizado" className="rounded-md border border-borda px-2 hover:border-destaque">
            <Plus className="size-4" />
          </button>
        </form>
      </div>

      {mostrarMoedas && (
        <fieldset>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-suave">Moedas</legend>
          <div className="grid grid-cols-4 gap-2">
            {(['pl', 'po', 'pp', 'pc'] as const).map((m) => (
              <label key={m} className="text-center text-xs font-semibold uppercase text-suave">
                {m}
                <input
                  value={p.moedas[m]}
                  onChange={(e) => atualizar({ moedas: { ...p.moedas, [m]: Math.max(0, Math.floor(numero(e.target.value))) } })}
                  inputMode="numeric"
                  className={`${CAMPO} text-center`}
                />
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <SeletorCatalogo tipos={['item', 'arma', 'armadura', 'escudo']} aberto={catalogo} aoFechar={() => setCatalogo(false)} aoEscolher={(e) => adicionar(itemDoCatalogo(e))} />
      <SeletorTesouro
        aberto={tesouro}
        aoFechar={() => setTesouro(false)}
        aoEscolher={(o) =>
          adicionar({
            itemId: o.chave,
            nome: o.nome,
            quantidade: 1,
            ...(o.preco !== null ? { preco: o.preco } : {}),
            ...(o.item.volume === 'L' ? { volume: 'L' as const } : Number(o.item.volume) ? { volume: Number(o.item.volume) } : {}),
          })
        }
      />
    </section>
  );
}
