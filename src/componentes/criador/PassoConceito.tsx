'use client';
import { NOMES_TENDENCIAS } from '@/compendio/opcoes';
import type { Tendencia } from '@/tipos/comum';
import { Secao, type PropsPasso } from './ui';

const CLASSE_CAMPO =
  'w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none';

export function PassoConceito({ p, alterar }: PropsPasso) {
  return (
    <Secao titulo="Conceito" descricao="Quem é seu personagem? Os detalhes mecânicos vêm nos próximos passos.">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-semibold">Nome do personagem</span>
          <input
            value={p.nome}
            onChange={(e) => alterar({ nome: e.target.value })}
            placeholder="Ex.: Valeros"
            className={CLASSE_CAMPO}
            autoFocus
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Jogador</span>
          <input
            value={p.jogador ?? ''}
            onChange={(e) => alterar({ jogador: e.target.value })}
            placeholder="Opcional"
            className={CLASSE_CAMPO}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Tendência</span>
          <select
            value={p.tendencia ?? ''}
            onChange={(e) => alterar({ tendencia: (e.target.value || null) as Tendencia | null })}
            className={CLASSE_CAMPO}
          >
            <option value="">Escolher depois</option>
            {(Object.keys(NOMES_TENDENCIAS) as Tendencia[]).map((t) => (
              <option key={t} value={t}>
                {NOMES_TENDENCIAS[t]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-xs text-suave">Personagens começam no 1º nível. A subida de nível vem depois, na ficha.</p>
    </Secao>
  );
}
