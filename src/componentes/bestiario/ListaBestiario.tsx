'use client';
import { rotaCriatura } from '@/compendio/rotas';
import { ChevronDown, ExternalLink, Heart, Shield } from 'lucide-react';
import Link from 'next/link';
import { useDeferredValue, useMemo, useState } from 'react';
import { useCriaturas } from '@/compendio/criaturas';
import { NOMES_TAMANHOS } from '@/compendio/opcoes';
import { normalizarBusca } from '@/compendio/rotulos';
import { CampoBusca, GrupoChips } from '@/componentes/compendio/Filtros';
import type { Livro, Raridade, Tamanho } from '@/tipos/comum';
import type { Criatura } from '@/tipos/criatura';
import { BlocoEstatisticas } from './BlocoEstatisticas';

const NIVEIS = Array.from({ length: 27 }, (_, i) => i - 1);
const LOTE = 50;
const SELECT =
  'rounded-md border border-borda bg-superficie px-2 py-1 text-sm normal-case tracking-normal text-texto focus:border-destaque focus:outline-none';

interface Filtro {
  busca: string;
  min: number;
  max: number;
  livros: Livro[];
  tamanho: Tamanho | '';
  tipo: string;
  raridade: Raridade | '';
}

const VAZIO: Filtro = { busca: '', min: -1, max: 25, livros: [], tamanho: '', tipo: '', raridade: '' };

function CartaoCriatura({ c }: { c: Criatura }) {
  const [aberto, setAberto] = useState(false);
  return (
    <article className="overflow-hidden rounded-xl border border-borda bg-superficie shadow-cartao transition-shadow hover:shadow-cartao-destaque">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-superficie-alta/50"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-titulo text-[0.95rem] font-bold">{c.nome}</span>
          <span className="block truncate text-xs text-suave">
            {NOMES_TAMANHOS[c.tamanho]} · {c.tracos.join(', ')}
          </span>
        </span>
        <span className="hidden shrink-0 items-center gap-3 text-xs text-suave sm:flex">
          <span className="inline-flex items-center gap-1" title="Classe de Armadura">
            <Shield aria-hidden className="size-3.5" /> {c.defesas.ca}
          </span>
          <span className="inline-flex items-center gap-1" title="Pontos de Vida">
            <Heart aria-hidden className="size-3.5" /> {c.defesas.pv}
          </span>
        </span>
        <span className="shrink-0 rounded-md bg-destaque px-2 py-0.5 text-xs font-bold text-destaque-texto">
          {c.nivel}
        </span>
        <ChevronDown aria-hidden className={`size-4 shrink-0 text-suave transition-transform ${aberto ? 'rotate-180' : ''}`} />
      </button>
      {aberto && (
        <div className="border-t border-borda px-4 py-4">
          <BlocoEstatisticas c={c} />
          <Link href={rotaCriatura(c.id)} className="mt-2 inline-flex items-center gap-1 text-xs text-destaque hover:underline">
            <ExternalLink aria-hidden className="size-3" /> Abrir em página própria
          </Link>
        </div>
      )}
    </article>
  );
}

export function ListaBestiario() {
  const criaturas = useCriaturas();
  const [filtro, setFiltro] = useState<Filtro>(VAZIO);
  const [limite, setLimite] = useState(LOTE);
  const adiado = useDeferredValue(filtro);

  // Tipos de criatura mais comuns (traços que aparecem em várias criaturas)
  const tipos = useMemo(() => {
    const contagem = new Map<string, number>();
    for (const c of criaturas ?? []) for (const t of c.tracos) contagem.set(t, (contagem.get(t) ?? 0) + 1);
    return [...contagem].filter(([, n]) => n >= 5).map(([t]) => t).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [criaturas]);

  const resultado = useMemo(() => {
    if (!criaturas) return [];
    const termos = normalizarBusca(adiado.busca).split(/\s+/).filter(Boolean);
    return criaturas
      .filter(
        (c) =>
          c.nivel >= adiado.min &&
          c.nivel <= adiado.max &&
          (adiado.livros.length === 0 || adiado.livros.includes(c.fonte.livro)) &&
          (!adiado.tamanho || c.tamanho === adiado.tamanho) &&
          (!adiado.tipo || c.tracos.includes(adiado.tipo)) &&
          (!adiado.raridade || c.raridade === adiado.raridade) &&
          termos.every((t) => normalizarBusca(`${c.nome} ${c.tracos.join(' ')}`).includes(t)),
      )
      .sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [criaturas, adiado]);

  const mudar = <K extends keyof Filtro>(k: K, v: Filtro[K]) => {
    setFiltro((f) => ({ ...f, [k]: v }));
    setLimite(LOTE);
  };

  if (!criaturas) return <p className="text-sm text-suave">Carregando o bestiário…</p>;

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
        <CampoBusca valor={filtro.busca} aoMudar={(v) => mudar('busca', v)} rotulo="Buscar por nome ou traço" />
        <GrupoChips
          rotulo="Livro"
          opcoes={[
            { valor: 'B1' as Livro, nome: 'Bestiário 1' },
            { valor: 'B2' as Livro, nome: 'Bestiário 2' },
          ]}
          selecionados={filtro.livros}
          aoMudar={(v) => mudar('livros', v)}
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium uppercase tracking-wide text-suave">
          <label className="flex items-center gap-2">
            Nível
            <select value={filtro.min} onChange={(e) => mudar('min', Number(e.target.value))} aria-label="Nível mínimo" className={SELECT}>
              {NIVEIS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            a
            <select value={filtro.max} onChange={(e) => mudar('max', Number(e.target.value))} aria-label="Nível máximo" className={SELECT}>
              {NIVEIS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            Tipo
            <select value={filtro.tipo} onChange={(e) => mudar('tipo', e.target.value)} className={SELECT}>
              <option value="">Todos</option>
              {tipos.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            Tamanho
            <select value={filtro.tamanho} onChange={(e) => mudar('tamanho', e.target.value as Tamanho | '')} className={SELECT}>
              <option value="">Todos</option>
              {Object.entries(NOMES_TAMANHOS).map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            Raridade
            <select value={filtro.raridade} onChange={(e) => mudar('raridade', e.target.value as Raridade | '')} className={SELECT}>
              <option value="">Todas</option>
              <option value="comum">Comum</option>
              <option value="incomum">Incomum</option>
              <option value="raro">Raro</option>
              <option value="unico">Único</option>
            </select>
          </label>
          {JSON.stringify(filtro) !== JSON.stringify(VAZIO) && (
            <button type="button" onClick={() => setFiltro(VAZIO)} className="normal-case tracking-normal text-destaque hover:underline">
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      <p className="text-sm text-suave" aria-live="polite">
        {resultado.length} {resultado.length === 1 ? 'criatura' : 'criaturas'}
      </p>
      <ul className="space-y-2">
        {resultado.slice(0, limite).map((c) => (
          <li key={c.id}>
            <CartaoCriatura c={c} />
          </li>
        ))}
      </ul>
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
