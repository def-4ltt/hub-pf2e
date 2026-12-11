'use client';
import { ChevronDown } from 'lucide-react';
import { formatarPreco } from '@/compendio/equipamentos';
import { NOMES_CATEGORIAS_ITEM, precoMinimo } from '@/compendio/itens';
import { TextoInline, TextoRegra } from '@/componentes/ui/TextoRegra';
import { Traco } from '@/componentes/ui/Traco';
import { NOMES_LIVROS } from '@/tipos/comum';
import type { ItemCompendio } from '@/tipos/item';

function Campo({ rotulo, texto }: { rotulo: string; texto: string }) {
  return (
    <p>
      <strong className="font-semibold">{rotulo}</strong> <TextoInline texto={texto} />
    </p>
  );
}

export function CartaoItem({ item, aberto, alternar }: { item: ItemCompendio; aberto: boolean; alternar: () => void }) {
  const idConteudo = `item-${item.id}`;
  const preco = precoMinimo(item);

  return (
    <article className="overflow-hidden rounded-xl border border-borda bg-superficie shadow-cartao transition-shadow hover:shadow-cartao-destaque">
      <button
        type="button"
        onClick={alternar}
        aria-expanded={aberto}
        aria-controls={idConteudo}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-superficie-alta/50"
      >
        <span className="min-w-0 flex-1">
          <span className="font-titulo text-[0.95rem] font-bold">{item.nome}</span>
          <span className="mt-0.5 block truncate text-xs text-suave">
            {NOMES_CATEGORIAS_ITEM[item.categoria]}
            {preco !== null && ` · ${item.variantes ? 'a partir de ' : ''}${formatarPreco(preco)}`} · {item.tracos.join(', ')}
          </span>
        </span>
        <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-suave">
          Item {item.nivel}
          {item.variantes && item.variantes.length > 1 ? '+' : ''}
        </span>
        <ChevronDown aria-hidden className={`size-4 shrink-0 text-suave transition-transform ${aberto ? 'rotate-180' : ''}`} />
      </button>

      {aberto && (
        <div id={idConteudo} className="space-y-3 border-t border-borda px-4 py-4 text-sm">
          <div className="flex flex-wrap gap-1">
            {item.raridade !== 'comum' && <Traco nome={item.raridade === 'unico' ? 'único' : item.raridade} raridade={item.raridade} />}
            {item.tracos.map((t) => (
              <Traco key={t} nome={t} />
            ))}
          </div>
          <div className="space-y-0.5">
            {item.preco !== null && !item.variantes && <Campo rotulo="Preço" texto={formatarPreco(item.preco)} />}
            {item.uso && <Campo rotulo="Uso" texto={`${item.uso}${item.volume ? `; Volume ${item.volume}` : ''}`} />}
            {item.ativacao && <Campo rotulo="Ativação" texto={item.ativacao} />}
            {item.acesso && <Campo rotulo="Acesso" texto={item.acesso} />}
          </div>
          {item.descricao && <TextoRegra texto={item.descricao} />}
          {item.variantes && (
            <ul className="space-y-2">
              {item.variantes.map((v) => (
                <li key={`${v.tipo}-${v.nivel}`} className="rounded-lg bg-superficie-alta p-3">
                  <p className="mb-1 font-semibold">
                    <span className="capitalize">{v.tipo}</span> · nível {v.nivel}
                    {v.preco !== null && ` · ${formatarPreco(v.preco)}`}
                  </p>
                  {v.texto && <TextoRegra texto={v.texto} />}
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-suave">
            {NOMES_LIVROS[item.fonte.livro]}
            {item.fonte.pagina && `, p. ${item.fonte.pagina}`}
          </p>
        </div>
      )}
    </article>
  );
}
