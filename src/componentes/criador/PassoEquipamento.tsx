'use client';
import { buscarEquipamento } from '@/compendio/equipamentos';
import { EditorArmas } from '@/componentes/equipamento/EditorArmas';
import { EditorDefesa } from '@/componentes/equipamento/EditorDefesa';
import { EditorInventario } from '@/componentes/equipamento/EditorInventario';
import type { Personagem } from '@/tipos/personagem';
import { Secao, type PropsPasso } from './ui';

/** Personagens de 1º nível começam com 15 po (Livro Básico, cap. 1). */
export const ORCAMENTO_INICIAL = 15;

/** Custo total em po: itens do inventário + armas, armadura e escudo do catálogo. */
export function custoEquipamento(p: Personagem): number {
  const preco = (id?: string) => buscarEquipamento(id)?.preco ?? 0;
  const total =
    p.inventario.reduce((s, i) => s + (i.preco ?? 0) * i.quantidade, 0) +
    (p.armas ?? []).reduce((s, a) => s + preco(a.itemId), 0) +
    preco(p.armadura?.itemId) +
    preco(p.escudo?.itemId);
  return Math.round(total * 100) / 100;
}

/** 1 po = 10 pp = 100 pc. */
export function emMoedas(po: number) {
  const pc = Math.max(0, Math.round(po * 100));
  return { pl: 0, po: Math.floor(pc / 100), pp: Math.floor((pc % 100) / 10), pc: pc % 10 };
}

const formatar = (po: number) => po.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

export function PassoEquipamento({ p, alterar }: PropsPasso) {
  const gasto = custoEquipamento(p);
  const restante = Math.round((ORCAMENTO_INICIAL - gasto) * 100) / 100;

  return (
    <div className="space-y-6">
      <Secao
        titulo="Equipamento inicial"
        descricao={`Você começa com ${ORCAMENTO_INICIAL} po. Escolha do catálogo do Livro Básico (os preços são descontados automaticamente) ou crie itens personalizados.`}
      >
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-borda bg-superficie-alta p-4 text-sm">
          <span>
            Gasto: <strong>{formatar(gasto)} po</strong>
          </span>
          <span className={restante < 0 ? 'font-semibold text-destaque' : ''}>
            Restante: <strong>{formatar(restante)} po</strong>
            {restante < 0 && ' (acima do orçamento)'}
          </span>
          <button
            type="button"
            onClick={() => alterar({ moedas: emMoedas(restante) })}
            disabled={restante < 0}
            className="rounded-md border border-borda bg-superficie px-3 py-1.5 hover:border-destaque disabled:opacity-40"
          >
            Guardar o restante como moedas
          </button>
          <span className="text-suave">
            Moedas: {p.moedas.po} po, {p.moedas.pp} pp, {p.moedas.pc} pc
          </span>
        </div>
      </Secao>
      <div className="grid gap-4 xl:grid-cols-2">
        <EditorArmas p={p} atualizar={alterar} />
        <EditorDefesa p={p} atualizar={alterar} />
      </div>
      <EditorInventario p={p} atualizar={alterar} mostrarMoedas={false} />
    </div>
  );
}
