'use client';
// Divindade do clérigo e do campeão (Livro Básico, p. 437–440): define perícia
// divina, arma favorecida e fonte divina; o campeão só vê as compatíveis com a causa.
import { NOMES_TENDENCIAS } from '@/compendio/opcoes';
import { nomePericia } from '@/regras/pericias';
import { divindadeDo, divindadesPermitidas, exigeDivindade } from '@/regras/divindade';
import type { Personagem } from '@/tipos/personagem';
import { CartaoEscolha, Dado, Secao } from './ui';

const capitalizar = (t: string) => t.charAt(0).toLocaleUpperCase('pt-BR') + t.slice(1);

export function EscolhaDivindade({ p, alterar }: { p: Personagem; alterar: (a: Partial<Personagem>) => void }) {
  if (!exigeDivindade(p)) return null;
  const permitidas = divindadesPermitidas(p);
  const atual = divindadeDo(p);
  const clerigo = p.classeId === 'clerigo';

  return (
    <>
      <Secao
        titulo="Divindade"
        descricao={
          clerigo
            ? 'Define a perícia divina, a arma favorecida, a fonte divina e os domínios do clérigo.'
            : 'Define a perícia divina. O campeão segue uma divindade que aceite a tendência da sua causa.'
        }
      >
        <div role="radiogroup" aria-label="Divindade" className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
          {permitidas.map((d) => (
            <CartaoEscolha
              key={d.id}
              titulo={`${d.nome} (${d.tendencia})`}
              subtitulo={`${d.periciasDivinas.map(nomePericia).join(' ou ')} · ${d.armaFavorecida} · ${d.fonteDivina.join(' ou ')}`}
              selecionado={d.id === p.divindadeId}
              aoSelecionar={() => alterar({ divindadeId: d.id, escolhasDivindade: {} })}
              detalhes={
                <div className="space-y-2 text-sm">
                  <p className="leading-relaxed">{d.descricao}</p>
                  <dl className="space-y-1.5">
                    <Dado rotulo="Éditos">{d.editos}</Dado>
                    <Dado rotulo="Anátema">{d.anatema}</Dado>
                    <Dado rotulo="Tendências dos seguidores">{d.tendenciasSeguidores.map((t) => NOMES_TENDENCIAS[t]).join(', ')}</Dado>
                    <Dado rotulo="Domínios">{d.dominios.join(', ')}</Dado>
                    <Dado rotulo="Magias de clérigo">{d.magiasClerigo.map((m) => `${m.nivel}º: ${m.nome}`).join('; ')}</Dado>
                  </dl>
                </div>
              }
            />
          ))}
        </div>
      </Secao>

      {atual && atual.periciasDivinas.length > 1 && (
        <Secao titulo="Perícia divina" descricao={`${atual.nome} deixa o devoto escolher a perícia.`}>
          <div role="radiogroup" aria-label="Perícia divina" className="flex flex-wrap gap-2">
            {atual.periciasDivinas.map((id) => (
              <CartaoEscolha
                key={id}
                titulo={nomePericia(id)}
                selecionado={p.escolhasDivindade?.pericia === id}
                aoSelecionar={() => alterar({ escolhasDivindade: { ...p.escolhasDivindade, pericia: id } })}
              />
            ))}
          </div>
        </Secao>
      )}

      {clerigo && atual && atual.fonteDivina.length > 1 && (
        <Secao titulo="Fonte divina" descricao="Espaços extras do maior nível de magia, só para a magia escolhida.">
          <div role="radiogroup" aria-label="Fonte divina" className="flex flex-wrap gap-2">
            {atual.fonteDivina.map((f) => (
              <CartaoEscolha
                key={f}
                titulo={capitalizar(f)}
                selecionado={p.escolhasDivindade?.fonte === f}
                aoSelecionar={() => alterar({ escolhasDivindade: { ...p.escolhasDivindade, fonte: f } })}
              />
            ))}
          </div>
        </Secao>
      )}
    </>
  );
}
