'use client';
// Peças de interface compartilhadas pelos passos do Criador de Ficha.
import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { ATRIBUTOS, NOMES_ATRIBUTOS, type Atributo } from '@/tipos/comum';
import type { Personagem } from '@/tipos/personagem';

export interface PropsPasso {
  p: Personagem;
  alterar: (alteracoes: Partial<Personagem>) => void;
}

/** Primeira frase de um texto de regra, sem marcações, para prévias. */
export function primeiraFrase(texto: string, maximo = 160): string {
  const limpo = texto.replace(/\*+/g, '').replace(/\[[123LR]\]/g, '').split('\n\n')[0];
  const frase = limpo.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? limpo;
  return frase.length > maximo ? `${frase.slice(0, maximo - 1).trimEnd()}…` : frase;
}

export const SIGLAS: Record<Atributo, string> = { for: 'FOR', des: 'DES', con: 'CON', int: 'INT', sab: 'SAB', car: 'CAR' };

export function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-titulo text-lg font-bold">{titulo}</h2>
        {descricao && <p className="text-sm text-suave">{descricao}</p>}
      </div>
      {children}
    </section>
  );
}

/** Cartão selecionável (comportamento de rádio) com detalhes expansíveis opcionais. */
export function CartaoEscolha({
  titulo,
  subtitulo,
  selecionado,
  aoSelecionar,
  detalhes,
  desabilitado = false,
  aviso,
}: {
  titulo: string;
  subtitulo?: React.ReactNode;
  selecionado: boolean;
  aoSelecionar: () => void;
  detalhes?: React.ReactNode;
  /** Não pode ser escolhido (ex.: pré-requisito não cumprido) */
  desabilitado?: boolean;
  /** Linha de alerta abaixo do subtítulo */
  aviso?: string;
}) {
  const [aberto, setAberto] = useState(false);
  return (
    <div
      className={`rounded-xl border bg-superficie shadow-cartao transition-shadow ${
        selecionado ? 'border-destaque ring-2 ring-destaque/40' : 'border-borda hover:shadow-cartao-destaque'
      }`}
    >
      <div className="flex items-start gap-2 p-3">
        <button
          type="button"
          role="radio"
          aria-checked={selecionado}
          aria-disabled={desabilitado && !selecionado}
          onClick={() => (!desabilitado || selecionado) && aoSelecionar()}
          className={`flex min-w-0 flex-1 items-start gap-3 text-left ${desabilitado && !selecionado ? 'cursor-not-allowed opacity-50' : ''}`}
        >
          <span
            aria-hidden
            className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
              selecionado ? 'border-destaque bg-destaque text-destaque-texto' : 'border-borda'
            }`}
          >
            {selecionado && <Check className="size-3" strokeWidth={3} />}
          </span>
          <span className="min-w-0">
            <span className="block font-titulo font-bold">{titulo}</span>
            {subtitulo && <span className="mt-0.5 block text-xs text-suave">{subtitulo}</span>}
            {aviso && <span className="mt-1 block text-xs font-medium text-destaque">{aviso}</span>}
          </span>
        </button>
        {detalhes && (
          <button
            type="button"
            onClick={() => setAberto((a) => !a)}
            aria-expanded={aberto}
            aria-label={aberto ? `Ocultar detalhes de ${titulo}` : `Ver detalhes de ${titulo}`}
            className="rounded-md p-1 text-suave hover:bg-superficie-alta hover:text-texto"
          >
            <ChevronDown className={`size-4 transition-transform ${aberto ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>
      {detalhes && aberto && <div className="border-t border-borda px-4 py-3 text-sm">{detalhes}</div>}
    </div>
  );
}

/** Escolha de um atributo entre as opções permitidas. */
export function SeletorAtributo({
  rotulo,
  valor,
  opcoes = ATRIBUTOS,
  bloqueados = [],
  aoMudar,
}: {
  rotulo: string;
  valor: Atributo | null;
  opcoes?: Atributo[];
  /** Atributos já usados neste grupo de aumentos */
  bloqueados?: Atributo[];
  aoMudar: (a: Atributo) => void;
}) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-xs font-semibold uppercase tracking-wide text-suave">{rotulo}</legend>
      <div className="flex flex-wrap gap-1.5" role="radiogroup">
        {opcoes.map((a) => {
          const ativo = valor === a;
          const bloqueado = !ativo && bloqueados.includes(a);
          return (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={ativo}
              disabled={bloqueado}
              title={bloqueado ? 'Já recebeu um aumento neste grupo' : NOMES_ATRIBUTOS[a]}
              onClick={() => aoMudar(a)}
              className="min-w-14 rounded-md border border-borda px-2.5 py-1.5 text-xs font-bold tracking-wide text-suave hover:border-destaque hover:text-texto disabled:cursor-not-allowed disabled:opacity-40 aria-checked:border-destaque aria-checked:bg-destaque aria-checked:text-destaque-texto"
            >
              {SIGLAS[a]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Pendencias({ itens }: { itens: string[] }) {
  if (itens.length === 0) return null;
  return (
    <ul className="space-y-1 rounded-lg border border-destaque/30 bg-destaque/5 p-3 text-sm">
      {itens.map((i) => (
        <li key={i} className="flex gap-2">
          <span aria-hidden className="text-destaque">•</span>
          {i}
        </li>
      ))}
    </ul>
  );
}

/** Rótulo + valor compacto, usado nos resumos. */
export function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[0.7rem] font-semibold uppercase tracking-wide text-suave">{rotulo}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
