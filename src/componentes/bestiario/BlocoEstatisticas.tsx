'use client';
// Bloco de estatísticas no formato dos Bestiários.
import Link from 'next/link';
import { NOMES_TAMANHOS } from '@/compendio/opcoes';
import { CustoAcaoVisual } from '@/componentes/ui/IconeAcao';
import { TextoInline } from '@/componentes/ui/TextoRegra';
import { Traco } from '@/componentes/ui/Traco';
import { formatarBonus } from '@/regras/proficiencia';
import { NOMES_LIVROS } from '@/tipos/comum';
import type { Criatura, HabilidadeCriatura } from '@/tipos/criatura';

const SIGLAS = { for: 'For', des: 'Des', con: 'Con', int: 'Int', sab: 'Sab', car: 'Car' } as const;

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <p className="pl-3 -indent-3">
      <strong>{rotulo}</strong> {children}
    </p>
  );
}

function Habilidade({ h }: { h: HabilidadeCriatura }) {
  return (
    <p className="pl-3 -indent-3">
      <strong>{h.nome}</strong> {h.custo && <CustoAcaoVisual custo={h.custo} />}{' '}
      {h.tracos.length > 0 && `(${h.tracos.join(', ')}) `}
      <TextoInline texto={h.texto} />
    </p>
  );
}

const valores = (lista: { tipo: string; valor: number; nota?: string }[]) =>
  lista.map((v) => `${v.tipo}${v.valor ? ` ${v.valor}` : ''}${v.nota ? ` (${v.nota})` : ''}`).join(', ');

export function BlocoEstatisticas({ c }: { c: Criatura }) {
  const d = c.defesas;
  const porSecao = (s: HabilidadeCriatura['secao']) => c.habilidades.filter((h) => h.secao === s);

  return (
    <div className="space-y-1 text-sm leading-relaxed">
      <div className="flex flex-wrap gap-1 pb-1">
        {c.raridade !== 'comum' && <Traco nome={c.raridade === 'unico' ? 'único' : c.raridade} raridade={c.raridade} />}
        <Traco nome={c.tendencia} />
        <Traco nome={NOMES_TAMANHOS[c.tamanho]} />
        {c.tracos.map((t) => (
          <Traco key={t} nome={t} />
        ))}
      </div>

      <Linha rotulo="Percepção">
        {formatarBonus(c.percepcao.modificador)}
        {c.percepcao.sentidos.length > 0 && `; ${c.percepcao.sentidos.join(', ')}`}
      </Linha>
      {c.idiomas.length > 0 && <Linha rotulo="Idiomas">{c.idiomas.join(', ')}</Linha>}
      {Object.keys(c.pericias).length > 0 && (
        <Linha rotulo="Perícias">
          {Object.entries(c.pericias)
            .map(([n, v]) => `${n} ${formatarBonus(v)}`)
            .join(', ')}
        </Linha>
      )}
      <p>
        {(Object.keys(SIGLAS) as (keyof typeof SIGLAS)[]).map((a, i) => (
          <span key={a}>
            {i > 0 && ', '}
            <strong>{SIGLAS[a]}</strong> {formatarBonus(c.modificadores[a])}
          </span>
        ))}
      </p>
      {c.itens.length > 0 && (
        <Linha rotulo="Itens">
          <TextoInline texto={c.itens.join(', ')} />
        </Linha>
      )}
      {porSecao('topo').map((h) => (
        <Habilidade key={h.nome} h={h} />
      ))}

      <hr className="my-2 border-destaque/40" />
      <p>
        <strong>CA</strong> {d.ca}
        {d.notaCa && ` (${d.notaCa})`}; <strong>Fort</strong> {formatarBonus(d.salvamentos.fortitude)}, <strong>Ref</strong>{' '}
        {formatarBonus(d.salvamentos.reflexos)}, <strong>Von</strong> {formatarBonus(d.salvamentos.vontade)}
        {d.salvamentos.nota && `; ${d.salvamentos.nota}`}
      </p>
      <p>
        <strong>PV</strong> {d.pv}
        {d.notaPv && `, ${d.notaPv}`}
        {d.imunidades.length > 0 && (
          <>
            ; <strong>Imunidades</strong> {d.imunidades.join(', ')}
          </>
        )}
        {d.fraquezas.length > 0 && (
          <>
            ; <strong>Fraquezas</strong> {valores(d.fraquezas)}
          </>
        )}
        {d.resistencias.length > 0 && (
          <>
            ; <strong>Resistências</strong> {valores(d.resistencias)}
          </>
        )}
      </p>
      {porSecao('defesa').map((h) => (
        <Habilidade key={h.nome} h={h} />
      ))}

      <hr className="my-2 border-destaque/40" />
      <Linha rotulo="Velocidade">
        {c.deslocamentos
          .map((v) => (v.metros ? `${v.tipo === 'terrestre' ? '' : `${v.tipo} `}${String(v.metros).replace('.', ',')} metros` : v.tipo))
          .join(', ')}
      </Linha>
      {c.golpes.map((g, i) => (
        <p key={i} className="pl-3 -indent-3">
          <strong>{g.tipo === 'corpo-a-corpo' ? 'Corpo a Corpo' : 'À Distância'}</strong> <CustoAcaoVisual custo={{ tipo: 'acoes', min: 1 }} />{' '}
          {g.nome} {formatarBonus(g.bonus)}
          {g.tracos.length > 0 && ` (${g.tracos.join(', ')})`}, <strong>Dano</strong> {g.dano}
        </p>
      ))}
      {c.conjuracao.map((cj) => (
        <p key={cj.nome} className="pl-3 -indent-3">
          <strong>{cj.nome}</strong> CD {cj.cd}
          {cj.ataque !== undefined && `, ataque ${formatarBonus(cj.ataque)}`}
          {cj.pontosDeFoco && `, ${cj.pontosDeFoco} Pontos de Foco`}
          {cj.niveis.map((n, i) => (
            <span key={i}>
              ; <strong>{n.truque ? `Truques Mágicos (${n.nivel}º)` : `${n.nivel}º`}</strong>{' '}
              {n.magias.map((m, j) => (
                <span key={j}>
                  {j > 0 && ', '}
                  {m.id ? (
                    <Link href={`/magias?busca=${encodeURIComponent(m.nome)}`} className="italic text-destaque hover:underline">
                      {m.nome}
                    </Link>
                  ) : (
                    <em>{m.nome}</em>
                  )}
                  {m.usos && ` (${m.usos})`}
                </span>
              ))}
            </span>
          ))}
        </p>
      ))}
      {porSecao('ofensiva').map((h) => (
        <Habilidade key={h.nome} h={h} />
      ))}

      <p className="pt-2 text-xs text-suave">
        {NOMES_LIVROS[c.fonte.livro]}
        {c.fonte.pagina && `, p. ${c.fonte.pagina}`}
      </p>
    </div>
  );
}
