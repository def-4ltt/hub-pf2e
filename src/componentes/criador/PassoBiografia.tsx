'use client';
import { useMemo, useState } from 'react';
import { BIOGRAFIAS, buscarBiografia } from '@/compendio/opcoes';
import { normalizarBusca } from '@/compendio/rotulos';
import { CampoBusca } from '@/componentes/compendio/Filtros';
import { TextoRegra } from '@/componentes/ui/TextoRegra';
import { PERICIAS_POR_ID } from '@/regras/pericias';
import { NOMES_ATRIBUTOS, type Atributo } from '@/tipos/comum';
import type { Biografia } from '@/tipos/opcoes';
import { CartaoEscolha, SeletorAtributo, Secao, SIGLAS, type PropsPasso } from './ui';

const nomePericia = (id: string) => PERICIAS_POR_ID[id]?.nome ?? id;

function resumo(b: Biografia) {
  const pericias = b.periciasEscolha.length
    ? b.periciasEscolha.map(nomePericia).join(' ou ')
    : b.periciasTreinadas.map(nomePericia).join(', ');
  return `${b.aumentosOpcoes.map((a) => SIGLAS[a]).join(' ou ')} · ${pericias}${b.talentoNome ? ` · ${b.talentoNome}` : ''}`;
}

export function PassoBiografia({ p, alterar }: PropsPasso) {
  const [busca, setBusca] = useState('');
  const biografia = buscarBiografia(p.biografiaId);
  const [restrito, livre] = p.aumentos.biografia;

  const lista = useMemo(() => {
    const termos = normalizarBusca(busca).split(/\s+/).filter(Boolean);
    return BIOGRAFIAS.filter((b) => {
      const alvo = normalizarBusca(`${b.nome} ${resumo(b)}`);
      return termos.every((t) => alvo.includes(t));
    });
  }, [busca]);

  const escolher = (b: Biografia) => {
    if (b.id === p.biografiaId) return;
    alterar({ biografiaId: b.id, aumentos: { ...p.aumentos, biografia: [null, null] }, escolhasBiografia: {} });
  };

  const definirAumento = (indice: 0 | 1, a: Atributo) => {
    const nova = [restrito ?? null, livre ?? null];
    nova[indice] = a;
    alterar({ aumentos: { ...p.aumentos, biografia: nova } });
  };

  return (
    <div className="space-y-8">
      <Secao titulo="Biografia" descricao="O que seu personagem fazia antes de se tornar aventureiro.">
        <CampoBusca valor={busca} aoMudar={setBusca} rotulo="Buscar por nome, atributo ou perícia" />
        <div role="radiogroup" aria-label="Biografia" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((b) => (
            <CartaoEscolha
              key={b.id}
              titulo={b.nome}
              subtitulo={resumo(b)}
              selecionado={b.id === p.biografiaId}
              aoSelecionar={() => escolher(b)}
              detalhes={<TextoRegra texto={b.descricao} />}
            />
          ))}
        </div>
        {lista.length === 0 && <p className="text-sm text-suave">Nenhuma biografia encontrada.</p>}
      </Secao>

      {biografia && (
        <Secao titulo={`Escolhas de ${biografia.nome}`}>
          <div className="space-y-4 rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
            <SeletorAtributo
              rotulo={`Aumento restrito: ${biografia.aumentosOpcoes.map((a) => NOMES_ATRIBUTOS[a]).join(' ou ')}`}
              valor={restrito ?? null}
              opcoes={biografia.aumentosOpcoes}
              bloqueados={livre ? [livre] : []}
              aoMudar={(a) => definirAumento(0, a)}
            />
            <SeletorAtributo
              rotulo="Aumento livre"
              valor={livre ?? null}
              bloqueados={restrito ? [restrito] : []}
              aoMudar={(a) => definirAumento(1, a)}
            />

            {biografia.periciasEscolha.length > 0 && (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-suave">Perícia treinada</span>
                <select
                  value={p.escolhasBiografia.pericia ?? ''}
                  onChange={(e) =>
                    alterar({ escolhasBiografia: { ...p.escolhasBiografia, pericia: e.target.value || undefined } })
                  }
                  className="w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none sm:w-64"
                >
                  <option value="">Escolha…</option>
                  {biografia.periciasEscolha.map((id) => (
                    <option key={id} value={id}>
                      {nomePericia(id)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {biografia.saber?.escolha &&
              (biografia.saber.opcoes ? (
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-suave">Saber</span>
                  <select
                    value={p.escolhasBiografia.saber ?? ''}
                    onChange={(e) =>
                      alterar({ escolhasBiografia: { ...p.escolhasBiografia, saber: e.target.value || undefined } })
                    }
                    className="w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none sm:w-64"
                  >
                    <option value="">Escolha…</option>
                    {biografia.saber.opcoes.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-suave">Saber</span>
                  <input
                    value={p.escolhasBiografia.saber ?? ''}
                    onChange={(e) => alterar({ escolhasBiografia: { ...p.escolhasBiografia, saber: e.target.value } })}
                    placeholder="Ex.: Saber de Florestas"
                    className="w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none sm:w-80"
                  />
                  <span className="block text-xs text-suave">{biografia.saber.nome}</span>
                </label>
              ))}

            <p className="text-sm text-suave">
              Concede: treinamento em{' '}
              {[
                ...biografia.periciasTreinadas.map(nomePericia),
                biografia.saber && !biografia.saber.escolha ? biografia.saber.nome : null,
              ]
                .filter(Boolean)
                .join(' e ') || 'perícias escolhidas acima'}
              {biografia.talentoNome && ` · talento de perícia ${biografia.talentoNome}`}.
            </p>
          </div>
        </Secao>
      )}
    </div>
  );
}
