'use client';
import { ChevronDown } from 'lucide-react';
import { NOMES_CATEGORIAS_TALENTO } from '@/compendio/talentos';
import { CustoAcaoVisual } from '@/componentes/ui/IconeAcao';
import { TextoInline, TextoRegra } from '@/componentes/ui/TextoRegra';
import { Traco } from '@/componentes/ui/Traco';
import { NOMES_LIVROS } from '@/tipos/comum';
import type { Talento } from '@/tipos/talento';

const ROTULOS_RESULTADO = [
  ['sucessoCritico', 'Sucesso Crítico'],
  ['sucesso', 'Sucesso'],
  ['falha', 'Falha'],
  ['falhaCritica', 'Falha Crítica'],
] as const;

function Campo({ rotulo, texto }: { rotulo: string; texto: string }) {
  return (
    <p>
      <strong className="font-semibold">{rotulo}</strong> <TextoInline texto={texto} />
    </p>
  );
}

export function CartaoTalento({ talento, aberto, alternar }: { talento: Talento; aberto: boolean; alternar: () => void }) {
  const idConteudo = `talento-${talento.id}`;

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
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-titulo text-[0.95rem] font-bold">{talento.nome}</span>
            {talento.custo && (
              <span className="text-sm">
                <CustoAcaoVisual custo={talento.custo} />
              </span>
            )}
          </span>
          <span className="mt-0.5 block truncate text-xs text-suave">
            {NOMES_CATEGORIAS_TALENTO[talento.categoria]} · {talento.tracos.join(', ')}
          </span>
        </span>
        <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-suave">
          Talento {talento.nivel}
        </span>
        <ChevronDown
          aria-hidden
          className={`size-4 shrink-0 text-suave transition-transform ${aberto ? 'rotate-180' : ''}`}
        />
      </button>

      {aberto && (
        <div id={idConteudo} className="space-y-3 border-t border-borda px-4 py-4 text-sm">
          <div className="flex flex-wrap gap-1">
            {talento.raridade !== 'comum' && (
              <Traco nome={talento.raridade === 'unico' ? 'único' : talento.raridade} raridade={talento.raridade} />
            )}
            {talento.tracos.map((t) => (
              <Traco key={t} nome={t} />
            ))}
          </div>

          {(talento.preRequisitos.length > 0 || talento.frequencia || talento.acionamento || talento.requisitos) && (
            <div className="space-y-0.5">
              {talento.preRequisitos.length > 0 && (
                <Campo rotulo="Pré-requisitos" texto={talento.preRequisitos.join('; ')} />
              )}
              {talento.frequencia && <Campo rotulo="Frequência" texto={talento.frequencia} />}
              {talento.acionamento && <Campo rotulo="Acionamento" texto={talento.acionamento} />}
              {talento.requisitos && <Campo rotulo="Requerimentos" texto={talento.requisitos} />}
            </div>
          )}

          {talento.descricao && <TextoRegra texto={talento.descricao} />}

          {talento.camposExtras?.map((c, i) => <Campo key={i} rotulo={c.rotulo} texto={c.texto} />)}

          {talento.resultados && (
            <div className="space-y-1">
              {ROTULOS_RESULTADO.map(([chave, rotulo]) =>
                talento.resultados?.[chave] ? <Campo key={chave} rotulo={rotulo} texto={talento.resultados[chave]} /> : null,
              )}
            </div>
          )}

          {talento.especial && <Campo rotulo="Especial" texto={talento.especial} />}

          <p className="text-xs text-suave">
            {NOMES_LIVROS[talento.fonte.livro]}
            {talento.fonte.pagina && `, p. ${talento.fonte.pagina}`}
          </p>
        </div>
      )}
    </article>
  );
}
