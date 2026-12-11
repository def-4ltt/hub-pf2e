'use client';
import { Pencil, Plus, Swords, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { NOMES_CATEGORIA_ARMA, NOMES_DANO, armaDoCatalogo, armaPersonalizada } from '@/compendio/equipamentos';
import { calcularGolpe } from '@/regras/combate';
import { formatarBonus } from '@/regras/proficiencia';
import { NOMES_GRAUS } from '@/tipos/comum';
import type { Arma, CategoriaArma } from '@/tipos/equipamento';
import type { ArmaPersonagem, Personagem } from '@/tipos/personagem';
import { SeletorCatalogo } from './SeletorCatalogo';

const CAMPO = 'w-full rounded-md border border-borda bg-superficie px-2 py-1.5 text-sm focus:border-destaque focus:outline-none';
const ROTULO = 'block space-y-1 text-xs font-semibold uppercase tracking-wide text-suave';

function FormularioArma({ arma, mudar }: { arma: ArmaPersonagem; mudar: (a: Partial<ArmaPersonagem>) => void }) {
  return (
    <div className="grid gap-2 border-t border-borda px-3 py-3 sm:grid-cols-4">
      <label className={`${ROTULO} sm:col-span-2`}>
        Nome
        <input value={arma.nome} onChange={(e) => mudar({ nome: e.target.value })} className={CAMPO} />
      </label>
      <label className={ROTULO}>
        Categoria
        <select value={arma.categoria} onChange={(e) => mudar({ categoria: e.target.value as CategoriaArma })} className={CAMPO}>
          {Object.entries(NOMES_CATEGORIA_ARMA).map(([v, n]) => (
            <option key={v} value={v}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className={ROTULO}>
        Alcance
        <select value={arma.alcance} onChange={(e) => mudar({ alcance: e.target.value as ArmaPersonagem['alcance'] })} className={CAMPO}>
          <option value="corpo-a-corpo">Corpo a corpo</option>
          <option value="distancia">À distância</option>
        </select>
      </label>
      <label className={ROTULO}>
        Dano
        <input value={arma.dano} onChange={(e) => mudar({ dano: e.target.value })} placeholder="1d8" className={CAMPO} />
      </label>
      <label className={ROTULO}>
        Tipo
        <select value={arma.tipoDano} onChange={(e) => mudar({ tipoDano: e.target.value })} className={CAMPO}>
          {Object.entries(NOMES_DANO).map(([v, n]) => (
            <option key={v} value={v}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className={ROTULO}>
        Runa de potência
        <select value={arma.potencia} onChange={(e) => mudar({ potencia: Number(e.target.value) })} className={CAMPO}>
          {[0, 1, 2, 3].map((n) => (
            <option key={n} value={n}>
              {n ? `+${n}` : 'Nenhuma'}
            </option>
          ))}
        </select>
      </label>
      <label className={ROTULO}>
        Runa de golpe
        <select value={arma.golpe} onChange={(e) => mudar({ golpe: Number(e.target.value) })} className={CAMPO}>
          {['Nenhuma', 'Golpe (+1 dado)', 'Maior (+2)', 'Superior (+3)'].map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className={`${ROTULO} sm:col-span-3`}>
        Traços (separados por vírgula)
        <input
          value={arma.tracos.join(', ')}
          onChange={(e) => mudar({ tracos: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })}
          className={CAMPO}
        />
      </label>
      <label className={ROTULO}>
        Atributo
        <select
          value={arma.atributo ?? ''}
          onChange={(e) => mudar({ atributo: (e.target.value || undefined) as ArmaPersonagem['atributo'] })}
          className={CAMPO}
        >
          <option value="">Automático</option>
          <option value="for">Força</option>
          <option value="des">Destreza</option>
        </select>
      </label>
    </div>
  );
}

export function EditorArmas({ p, atualizar }: { p: Personagem; atualizar: (a: Partial<Personagem>) => void }) {
  const [catalogo, setCatalogo] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const armas = p.armas ?? [];

  const salvar = (lista: ArmaPersonagem[]) => atualizar({ armas: lista });
  const mudar = (id: string, alt: Partial<ArmaPersonagem>) => salvar(armas.map((a) => (a.id === id ? { ...a, ...alt } : a)));

  return (
    <section className="rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-titulo text-base font-bold">
          <Swords aria-hidden className="size-4 text-destaque" /> Golpes
        </h2>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setCatalogo(true)} className="flex items-center gap-1 rounded-md bg-destaque px-2.5 py-1 text-xs font-semibold text-destaque-texto hover:bg-destaque-escuro">
            <Plus aria-hidden className="size-3.5" /> Do catálogo
          </button>
          <button
            type="button"
            onClick={() => {
              const nova = armaPersonalizada();
              salvar([...armas, nova]);
              setEditando(nova.id);
            }}
            className="rounded-md border border-borda px-2.5 py-1 text-xs hover:border-destaque"
          >
            Personalizada
          </button>
        </div>
      </div>

      {armas.length === 0 && <p className="text-sm text-suave">Nenhuma arma. Adicione do catálogo do Livro Básico.</p>}
      <ul className="space-y-2">
        {armas.map((a) => {
          const g = calcularGolpe(p, a);
          return (
            <li key={a.id} className="rounded-lg border border-borda">
              <div className="flex items-start gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {a.potencia > 0 && `+${a.potencia} `}
                    {a.nome}{' '}
                    <span className="text-xs font-normal text-suave">
                      ({a.alcance === 'corpo-a-corpo' ? 'corpo a corpo' : `distância${a.distancia ? ` ${String(a.distancia).replace('.', ',')} m` : ''}`})
                    </span>
                  </p>
                  <p className="text-sm">
                    <strong className="tabular-nums">{g.ataques.map(formatarBonus).join(' / ')}</strong>
                    <span className="text-suave"> · Dano </span>
                    <strong>{g.dano}</strong>
                  </p>
                  <p className="text-xs text-suave">
                    {NOMES_GRAUS[g.grau]} · {g.atributo === 'des' ? 'Destreza' : 'Força'}
                    {a.tracos.length > 0 && ` · ${a.tracos.join(', ')}`}
                  </p>
                </div>
                <button type="button" onClick={() => setEditando(editando === a.id ? null : a.id)} aria-label={`Editar ${a.nome}`} aria-expanded={editando === a.id} className="rounded p-1 text-suave hover:text-destaque">
                  <Pencil className="size-4" />
                </button>
                <button type="button" onClick={() => salvar(armas.filter((x) => x.id !== a.id))} aria-label={`Remover ${a.nome}`} className="rounded p-1 text-suave hover:text-destaque">
                  <Trash2 className="size-4" />
                </button>
              </div>
              {editando === a.id && <FormularioArma arma={a} mudar={(alt) => mudar(a.id, alt)} />}
            </li>
          );
        })}
      </ul>

      <SeletorCatalogo
        tipos={['arma']}
        aberto={catalogo}
        aoFechar={() => setCatalogo(false)}
        aoEscolher={(e) => salvar([...armas, armaDoCatalogo(e as Arma)])}
      />
    </section>
  );
}
