'use client';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { PERICIAS, chaveSaber, ehSaber, nomePericia } from '@/regras/pericias';
import { escolhasDePericiaDaClasse, periciasAutomaticas, quantidadeAdicionais } from '@/regras/treinamento';
import type { ProficienciaEscolhida } from '@/tipos/personagem';
import { Secao, type PropsPasso } from './ui';

const ORIGEM_ADICIONAL = 'adicional';

export function PassoPericias({ p, alterar }: PropsPasso) {
  const [novoSaber, setNovoSaber] = useState('');
  const automaticas = periciasAutomaticas(p);
  const chavesAutomaticas = new Set(automaticas.map((a) => a.chave));
  const escolhasClasse = escolhasDePericiaDaClasse(p);
  const total = quantidadeAdicionais(p);
  const adicionais = p.proficiencias.filter((x) => x.origem === ORIGEM_ADICIONAL);
  const escolhidas = new Set(p.proficiencias.map((x) => x.chave));

  const salvar = (lista: ProficienciaEscolhida[]) => alterar({ proficiencias: lista });

  const definirEscolhaClasse = (origem: string, chave: string) =>
    salvar([...p.proficiencias.filter((x) => x.origem !== origem), ...(chave ? [{ chave, grau: 1 as const, origem }] : [])]);

  const alternarAdicional = (chave: string) => {
    if (adicionais.some((x) => x.chave === chave)) salvar(p.proficiencias.filter((x) => !(x.origem === ORIGEM_ADICIONAL && x.chave === chave)));
    else if (adicionais.length < total) salvar([...p.proficiencias, { chave, grau: 1, origem: ORIGEM_ADICIONAL }]);
  };

  const adicionarSaber = () => {
    const nome = novoSaber.trim();
    if (!nome) return;
    const completo = /^saber\b/i.test(nome) ? nome.replace(/^saber/i, 'Saber') : `Saber de ${nome}`;
    alternarAdicional(chaveSaber(completo));
    setNovoSaber('');
  };

  // Perícias que já vêm de outra fonte não podem ser escolhidas de novo
  const indisponivel = (chave: string, origemAtual?: string) =>
    chavesAutomaticas.has(chave) || p.proficiencias.some((x) => x.chave === chave && x.origem !== origemAtual);

  return (
    <div className="space-y-8">
      <Secao titulo="Perícias automáticas" descricao="Concedidas pela classe, biografia e subclasse.">
        {automaticas.length === 0 ? (
          <p className="text-sm text-suave">Escolha classe e biografia para ver as perícias concedidas.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {automaticas.map((a, i) => (
              <li key={`${a.chave}-${i}`} className="rounded-full border border-borda bg-superficie px-3 py-1 text-sm shadow-cartao">
                <strong>{nomePericia(a.chave)}</strong> <span className="text-xs text-suave">· {a.origem}</span>
              </li>
            ))}
          </ul>
        )}
      </Secao>

      {escolhasClasse.length > 0 && (
        <Secao titulo="Escolhas da classe">
          <div className="space-y-3">
            {escolhasClasse.map((e) => {
              const atual = p.proficiencias.find((x) => x.origem === e.origem)?.chave ?? '';
              const opcoes = (e.opcoes.length ? e.opcoes : PERICIAS.map((d) => d.id)).filter(
                (c) => c === atual || !indisponivel(c, e.origem),
              );
              return (
                <label key={e.origem} className="block space-y-1.5">
                  <span className="text-sm font-medium">{e.descricao}</span>
                  <select
                    value={atual}
                    onChange={(ev) => definirEscolhaClasse(e.origem, ev.target.value)}
                    className="w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none sm:w-72"
                  >
                    <option value="">Escolha…</option>
                    {opcoes.map((c) => (
                      <option key={c} value={c}>
                        {nomePericia(c)}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
          </div>
        </Secao>
      )}

      <Secao
        titulo="Perícias adicionais"
        descricao="Quantidade da classe + modificador de Inteligência. Se uma perícia vier repetida de duas fontes, você ganha uma escolha extra."
      >
        <p className="text-sm font-medium" aria-live="polite">
          {adicionais.length}/{total} escolhidas
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {PERICIAS.map((d) => {
            const ativa = adicionais.some((x) => x.chave === d.id);
            const bloqueada = !ativa && (indisponivel(d.id) || adicionais.length >= total);
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={ativa}
                disabled={bloqueada}
                title={chavesAutomaticas.has(d.id) || (escolhidas.has(d.id) && !ativa) ? 'Já treinada' : undefined}
                onClick={() => alternarAdicional(d.id)}
                className="rounded-md border border-borda bg-superficie px-3 py-2 text-left text-sm hover:border-destaque disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:border-destaque aria-pressed:bg-destaque aria-pressed:text-destaque-texto"
              >
                {d.nome}
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {adicionais
              .filter((x) => ehSaber(x.chave))
              .map((x) => (
                <span key={x.chave} className="inline-flex items-center gap-1 rounded-full bg-destaque px-3 py-1 text-sm text-destaque-texto">
                  {nomePericia(x.chave)}
                  <button type="button" onClick={() => alternarAdicional(x.chave)} aria-label={`Remover ${nomePericia(x.chave)}`}>
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              adicionarSaber();
            }}
            className="flex gap-2"
          >
            <input
              value={novoSaber}
              onChange={(e) => setNovoSaber(e.target.value)}
              placeholder="Outro Saber (ex.: Guerra)"
              aria-label="Tema de Saber adicional"
              disabled={adicionais.length >= total}
              className="w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none disabled:opacity-50 sm:w-72"
            />
            <button
              type="submit"
              disabled={adicionais.length >= total || !novoSaber.trim()}
              className="flex items-center gap-1 rounded-md border border-borda px-3 text-sm hover:border-destaque disabled:opacity-40"
            >
              <Plus aria-hidden className="size-4" /> Saber
            </button>
          </form>
        </div>
      </Secao>
    </div>
  );
}
