'use client';
import { ANCESTRALIDADES, NOMES_TAMANHOS, buscarAncestralidade, herancasDe } from '@/compendio/opcoes';
import { TextoRegra } from '@/componentes/ui/TextoRegra';
import { NOMES_ATRIBUTOS, type Atributo } from '@/tipos/comum';
import type { Ancestralidade } from '@/tipos/opcoes';
import { CartaoEscolha, Dado, SeletorAtributo, Secao, SIGLAS, primeiraFrase, type PropsPasso } from './ui';

function resumoAumentos(a: Ancestralidade) {
  const aum = a.aumentos.map((x) => (x === 'livre' ? 'Livre' : SIGLAS[x])).join(', ');
  const falha = a.falhas.map((f) => SIGLAS[f]).join(', ');
  return `PV ${a.pv} · ${aum}${falha ? ` · Falha ${falha}` : ''}`;
}

export function PassoAncestralidade({ p, alterar }: PropsPasso) {
  const ancestralidade = buscarAncestralidade(p.ancestralidadeId);

  const escolherAncestralidade = (a: Ancestralidade) => {
    if (a.id === p.ancestralidadeId) return;
    // Trocar de ancestralidade invalida herança, aumentos e talento de ancestralidade
    alterar({
      ancestralidadeId: a.id,
      herancaId: null,
      aumentos: {
        ...p.aumentos,
        ancestralidade: a.aumentos.map((x) => (x === 'livre' ? null : x)),
        falhasAncestralidade: a.falhas,
      },
      idiomas: a.idiomas,
      talentos: p.talentos.filter((t) => !t.espaco.startsWith('ancestralidade')),
    });
  };

  const definirLivre = (indice: number, atributo: Atributo) => {
    const lista = [...p.aumentos.ancestralidade];
    lista[indice] = atributo;
    alterar({ aumentos: { ...p.aumentos, ancestralidade: lista } });
  };

  return (
    <div className="space-y-8">
      <Secao titulo="Ancestralidade" descricao="O povo do qual seu personagem descende.">
        <div role="radiogroup" aria-label="Ancestralidade" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ANCESTRALIDADES.map((a) => (
            <CartaoEscolha
              key={a.id}
              titulo={a.nome}
              subtitulo={resumoAumentos(a)}
              selecionado={a.id === p.ancestralidadeId}
              aoSelecionar={() => escolherAncestralidade(a)}
              detalhes={<p className="leading-relaxed text-suave">{a.descricao}</p>}
            />
          ))}
        </div>
      </Secao>

      {ancestralidade && (
        <>
          <div className="rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <Dado rotulo="Pontos de Vida">{ancestralidade.pv}</Dado>
              <Dado rotulo="Tamanho">{NOMES_TAMANHOS[ancestralidade.tamanho]}</Dado>
              <Dado rotulo="Velocidade">{String(ancestralidade.deslocamento).replace('.', ',')} metros</Dado>
              <Dado rotulo="Idiomas">{ancestralidade.idiomas.join(', ')}</Dado>
            </dl>
            {ancestralidade.habilidades.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-borda pt-3 text-sm">
                {ancestralidade.habilidades.map((h) => (
                  <p key={h.nome}>
                    <strong>{h.nome}.</strong> {h.texto}
                  </p>
                ))}
              </div>
            )}
          </div>

          {ancestralidade.aumentos.some((x) => x === 'livre') && (
            <Secao
              titulo="Aumentos de atributo"
              descricao={`Fixos: ${
                ancestralidade.aumentos
                  .filter((x): x is Atributo => x !== 'livre')
                  .map((x) => NOMES_ATRIBUTOS[x])
                  .join(', ') || 'nenhum'
              }${ancestralidade.falhas.length ? `. Falha: ${ancestralidade.falhas.map((f) => NOMES_ATRIBUTOS[f]).join(', ')}` : ''}. Cada aumento deve ir num atributo diferente.`}
            >
              <div className="space-y-3">
                {ancestralidade.aumentos.map((x, i) =>
                  x === 'livre' ? (
                    <SeletorAtributo
                      key={i}
                      rotulo={`Aumento livre${ancestralidade.aumentos.filter((y) => y === 'livre').length > 1 ? ` ${i + 1}` : ''}`}
                      valor={p.aumentos.ancestralidade[i] ?? null}
                      bloqueados={p.aumentos.ancestralidade.filter((v, j): v is Atributo => j !== i && v !== null)}
                      aoMudar={(a) => definirLivre(i, a)}
                    />
                  ) : null,
                )}
              </div>
            </Secao>
          )}

          <Secao titulo="Herança" descricao="Uma linhagem dentro da ancestralidade, com uma habilidade própria.">
            <div role="radiogroup" aria-label="Herança" className="grid gap-2 md:grid-cols-2">
              {herancasDe(ancestralidade.id).map((h) => (
                <CartaoEscolha
                  key={h.id}
                  titulo={h.nome}
                  subtitulo={primeiraFrase(h.descricao)}
                  selecionado={h.id === p.herancaId}
                  aoSelecionar={() => alterar({ herancaId: h.id })}
                  detalhes={<TextoRegra texto={h.descricao} />}
                />
              ))}
            </div>
          </Secao>
        </>
      )}
    </div>
  );
}
