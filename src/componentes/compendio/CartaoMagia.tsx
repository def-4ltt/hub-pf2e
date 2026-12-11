'use client';
import { ChevronDown } from 'lucide-react';
import { NOMES_CATEGORIAS_MAGIA, NOMES_ESCOLAS, NOMES_SALVAMENTOS, NOMES_TRADICOES } from '@/compendio/rotulos';
import { CustoAcaoVisual } from '@/componentes/ui/IconeAcao';
import { TextoInline, TextoRegra } from '@/componentes/ui/TextoRegra';
import { Traco } from '@/componentes/ui/Traco';
import { NOMES_LIVROS } from '@/tipos/comum';
import type { Magia } from '@/tipos/magia';

const ROTULOS_RESULTADO = [
  ['sucessoCritico', 'Sucesso Crítico'],
  ['sucesso', 'Sucesso'],
  ['falha', 'Falha'],
  ['falhaCritica', 'Falha Crítica'],
] as const;

function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <p>
      <strong className="font-semibold">{rotulo}</strong> {children}
    </p>
  );
}

export function CartaoMagia({ magia, aberto, alternar }: { magia: Magia; aberto: boolean; alternar: () => void }) {
  const idConteudo = `magia-${magia.id}`;
  const componentes = magia.execucao.componentes
    .map((c) => (c === 'somatico' ? 'somático' : c))
    .join(', ');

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
            <span className="font-titulo text-[0.95rem] font-bold">{magia.nome}</span>
            <span className="text-sm">
              <CustoAcaoVisual custo={magia.execucao.custo} />
            </span>
          </span>
          <span className="mt-0.5 block truncate text-xs text-suave">
            {NOMES_ESCOLAS[magia.escola]}
            {magia.tradicoes.length > 0 && ` · ${magia.tradicoes.map((t) => NOMES_TRADICOES[t]).join(', ')}`}
          </span>
        </span>
        <span className="shrink-0 text-right text-xs font-semibold uppercase tracking-wide text-suave">
          {NOMES_CATEGORIAS_MAGIA[magia.categoria]} {magia.nivel}
        </span>
        <ChevronDown
          aria-hidden
          className={`size-4 shrink-0 text-suave transition-transform ${aberto ? 'rotate-180' : ''}`}
        />
      </button>

      {aberto && (
        <div id={idConteudo} className="space-y-3 border-t border-borda px-4 py-4 text-sm">
          <div className="flex flex-wrap gap-1">
            {magia.raridade !== 'comum' && <Traco nome={magia.raridade === 'unico' ? 'único' : magia.raridade} raridade={magia.raridade} />}
            {magia.tracos.map((t) => (
              <Traco key={t} nome={t} />
            ))}
          </div>

          <div className="space-y-0.5">
            {magia.tradicoes.length > 0 && (
              <Campo rotulo="Tradições">{magia.tradicoes.map((t) => NOMES_TRADICOES[t].toLowerCase()).join(', ')}</Campo>
            )}
            <Campo rotulo="Execução">
              <CustoAcaoVisual custo={magia.execucao.custo} />
              {componentes && ` ${magia.execucao.custo.tipo === 'tempo' ? `(${componentes})` : componentes}`}
            </Campo>
            {(magia.distancia || magia.area || magia.alvos) && (
              <p>
                {[
                  magia.distancia && ['Distância', magia.distancia],
                  magia.area && ['Área', magia.area],
                  magia.alvos && ['Alvos', magia.alvos],
                ]
                  .filter((x): x is [string, string] => Boolean(x))
                  .map(([r, v], i) => (
                    <span key={r}>
                      {i > 0 && '; '}
                      <strong className="font-semibold">{r}</strong> {v}
                    </span>
                  ))}
              </p>
            )}
            {(magia.salvamento || magia.duracao) && (
              <p>
                {magia.salvamento && (
                  <>
                    <strong className="font-semibold">Salvamento</strong> {NOMES_SALVAMENTOS[magia.salvamento.tipo]}
                    {magia.salvamento.basico && ' básico'}
                  </>
                )}
                {magia.salvamento && magia.duracao && '; '}
                {magia.duracao && (
                  <>
                    <strong className="font-semibold">Duração</strong> {magia.duracao}
                  </>
                )}
              </p>
            )}
            {magia.camposExtras?.map((c) => (
              <Campo key={c.rotulo} rotulo={c.rotulo}>
                <TextoInline texto={c.texto} />
              </Campo>
            ))}
          </div>

          <hr className="border-borda" />

          <TextoRegra texto={magia.descricao} />

          {magia.resultados && (
            <div className="space-y-1">
              {ROTULOS_RESULTADO.map(([chave, rotulo]) =>
                magia.resultados?.[chave] ? (
                  <Campo key={chave} rotulo={rotulo}>
                    <TextoInline texto={magia.resultados[chave]} />
                  </Campo>
                ) : null,
              )}
            </div>
          )}

          {magia.elevada && (
            <div className="space-y-1 border-t border-borda pt-3">
              {magia.elevada.tipo === 'intervalo' ? (
                <Campo rotulo={`Elevada (+${magia.elevada.passo})`}>
                  <TextoInline texto={magia.elevada.texto} />
                </Campo>
              ) : (
                magia.elevada.niveis.map((n) => (
                  <Campo key={n.nivel} rotulo={`Elevada (${n.nivel}º)`}>
                    <TextoInline texto={n.texto} />
                  </Campo>
                ))
              )}
            </div>
          )}

          <p className="text-xs text-suave">
            {NOMES_LIVROS[magia.fonte.livro]}
            {magia.fonte.pagina && `, p. ${magia.fonte.pagina}`}
          </p>
        </div>
      )}
    </article>
  );
}
