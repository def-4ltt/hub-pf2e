'use client';
import { rotaPersonagem } from '@/compendio/rotas';
import { ChevronDown, Download, Hammer, Heart, Shield, Swords, Trash2, TrendingUp, Zap } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MAGIAS } from '@/compendio/magias';
import { buscarAncestralidade, buscarBiografia, buscarClasse, buscarHeranca, escolhasDeClasse } from '@/compendio/opcoes';
import { NOMES_TRADICOES } from '@/compendio/rotulos';
import { TALENTOS } from '@/compendio/talentos';
import { CartaoMagia } from '@/componentes/compendio/CartaoMagia';
import { CartaoTalento } from '@/componentes/compendio/CartaoTalento';
import { magiasConcedidasIniciais } from '@/componentes/criador/PassoMagias';
import { Dado, SIGLAS } from '@/componentes/criador/ui';
import { TextoRegra } from '@/componentes/ui/TextoRegra';
import { exportarPersonagem } from '@/estado/arquivos';
import { usePersonagens } from '@/estado/personagens';
import { calcularCa, calcularMagia, penalidadesDeArmadura } from '@/regras/combate';
import { grausNoNivel } from '@/regras/proficiencias';
import { pendenciasDeMagias, pendenciasDoNivel } from '@/regras/progressao';
import { calcularFicha } from '@/regras/ficha';
import { PERICIAS, PERICIAS_POR_ID, atributoDaPericia, ehSaber, nomePericia } from '@/regras/pericias';
import { bonusProficiencia, formatarBonus } from '@/regras/proficiencia';
import { OPCOES_TESOURO } from '@/componentes/equipamento/SeletorTesouro';
import { pendenciasDeFormulas, reagentesInfundidos } from '@/regras/alquimia';
import { divindadeDo, fonteDivinaEscolhida } from '@/regras/divindade';
import { resumoDasEscolhas } from '@/regras/escolhasNivel';
import { magiasDeFoco } from '@/regras/foco';
import { talentosConcedidos } from '@/regras/talentos';
import { grausDePericia } from '@/regras/treinamento';
import { ATRIBUTOS, NOMES_GRAUS, type GrauProficiencia } from '@/tipos/comum';
import type { Personagem } from '@/tipos/personagem';
import { EditorArmas } from '@/componentes/equipamento/EditorArmas';
import { EditorDefesa } from '@/componentes/equipamento/EditorDefesa';
import { EditorInventario } from '@/componentes/equipamento/EditorInventario';

const SIGLA_GRAU = ['D', 'T', 'E', 'M', 'L'];

function Grau({ g }: { g: GrauProficiencia }) {
  return (
    <abbr
      title={NOMES_GRAUS[g]}
      className={`inline-flex size-5 items-center justify-center rounded text-[0.65rem] font-bold no-underline ${
        g > 0 ? 'bg-destaque text-destaque-texto' : 'bg-superficie-alta text-suave'
      }`}
    >
      {SIGLA_GRAU[g]}
    </abbr>
  );
}

function Cartao({ titulo, icone, children, className = '' }: { titulo: string; icone?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-borda bg-superficie p-4 shadow-cartao ${className}`}>
      <h2 className="mb-3 flex items-center gap-2 font-titulo text-base font-bold">
        {icone}
        {titulo}
      </h2>
      {children}
    </section>
  );
}

function ItemExpansivel({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <li className="rounded-lg border border-borda">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-superficie-alta/50"
      >
        <span className="flex-1">
          <span className="font-semibold">{titulo}</span>
          {subtitulo && <span className="ml-2 text-xs text-suave">{subtitulo}</span>}
        </span>
        <ChevronDown aria-hidden className={`size-4 text-suave transition-transform ${aberto ? 'rotate-180' : ''}`} />
      </button>
      {aberto && <div className="border-t border-borda px-3 py-2 text-sm">{children}</div>}
    </li>
  );
}

export function FichaPersonagem({ p }: { p: Personagem }) {
  const router = useRouter();
  const { atualizar, remover } = usePersonagens();
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const alternar = (id: string) =>
    setAbertos((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const ficha = calcularFicha(p);
  const ca = calcularCa(p);
  const grausProf = grausNoNivel(p);
  const penalidades = penalidadesDeArmadura(p);
  const magia = calcularMagia(p);
  const graus = grausDePericia(p);
  const ancestralidade = buscarAncestralidade(p.ancestralidadeId);
  const heranca = buscarHeranca(p.herancaId);
  const biografia = buscarBiografia(p.biografiaId);
  const classe = buscarClasse(p.classeId);

  const saberes = [...graus.keys()].filter(ehSaber);
  const linhasPericia = [...PERICIAS.map((d) => d.id), ...saberes].map((chave) => {
    const grau = graus.get(chave) ?? 0;
    const atributo = atributoDaPericia(chave);
    // Penalidade da armadura em perícias de Força e Destreza marcadas no livro
    const penalidade = PERICIAS_POR_ID[chave]?.armadura ? penalidades.testes : 0;
    return { chave, grau, atributo, penalidade, total: ficha.modificadores[atributo] + bonusProficiencia(grau, p.nivel) + penalidade };
  });

  const talentosEscolhidos = p.talentos.flatMap((t) => TALENTOS.filter((x) => x.id === t.talentoId));
  const concedidos = talentosConcedidos(p).flatMap((c) => (c.talento ? [c.talento] : []));
  const repertorio = p.conjuracao.flatMap((c) => c.repertorio).flatMap((id) => MAGIAS.filter((m) => m.id === id));
  const magias = [...magiasConcedidasIniciais(p), ...repertorio].sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome));
  const focos = magiasDeFoco(p);
  const divindade = divindadeDo(p);

  const caracteristicas = (classe?.caracteristicas ?? []).filter(
    (c) => (c.nivel ?? 99) <= p.nivel && !/^(Ancestralidade e Biografia|Proficiências Iniciais|Talentos d)/.test(c.nome),
  );

  // Escolhas pendentes em qualquer nível (2º em diante) e no repertório
  const pendentes =
    Array.from({ length: p.nivel - 1 }, (_, i) => pendenciasDoNivel(p, i + 2)).flat().length +
    pendenciasDeMagias(p).length +
    pendenciasDeFormulas(p).length;

  const excluir = () => {
    if (confirm(`Excluir a ficha de ${p.nome}? Isso não pode ser desfeito.`)) {
      remover(p.id);
      router.push('/');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-titulo text-3xl font-bold">{p.nome || 'Sem nome'}</h1>
          <p className="text-sm text-suave">
            {[heranca?.nome ?? ancestralidade?.nome, biografia?.nome, classe?.nome].filter(Boolean).join(' · ')} · Nível {p.nivel}
            {p.jogador && ` · Jogador: ${p.jogador}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={rotaPersonagem(p.id, 'sessao')}
            className="flex items-center gap-1.5 rounded-md bg-destaque px-4 py-2 text-sm font-semibold text-destaque-texto hover:bg-destaque-escuro"
          >
            <Zap aria-hidden className="size-4" /> Painel de sessão
          </Link>
          <Link
            href={rotaPersonagem(p.id, 'progressao')}
            className="relative flex items-center gap-1.5 rounded-md border border-borda bg-superficie px-3 py-2 text-sm hover:border-destaque"
          >
            <TrendingUp aria-hidden className="size-4" /> Progressão
            {pendentes > 0 && (
              <span className="rounded-full bg-destaque px-1.5 text-xs font-bold text-destaque-texto" title="Escolhas pendentes">
                {pendentes}
              </span>
            )}
          </Link>
          <Link
            href={rotaPersonagem(p.id, 'forja')}
            className="flex items-center gap-1.5 rounded-md border border-borda bg-superficie px-3 py-2 text-sm hover:border-destaque"
          >
            <Hammer aria-hidden className="size-4" /> Forja
          </Link>
          <button
            type="button"
            onClick={() => exportarPersonagem(p)}
            className="flex items-center gap-1.5 rounded-md border border-borda bg-superficie px-3 py-2 text-sm hover:border-destaque"
          >
            <Download aria-hidden className="size-4" /> Exportar
          </button>
          <button
            type="button"
            onClick={excluir}
            aria-label="Excluir ficha"
            className="rounded-md border border-borda bg-superficie px-3 py-2 text-suave hover:border-destaque hover:text-destaque"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Cartao titulo="Atributos">
            <div className="grid grid-cols-3 gap-2">
              {ATRIBUTOS.map((a) => (
                <div key={a} className="rounded-lg border border-borda bg-superficie-alta px-2 py-2 text-center">
                  <p className="text-[0.65rem] font-bold tracking-widest text-suave">{SIGLAS[a]}</p>
                  <p className="font-titulo text-xl font-bold leading-tight">{formatarBonus(ficha.modificadores[a])}</p>
                  <p className="text-xs text-suave">{ficha.valores[a]}</p>
                </div>
              ))}
            </div>
          </Cartao>

          <Cartao titulo="Defesas" icone={<Shield aria-hidden className="size-4 text-destaque" />}>
            <dl className="grid grid-cols-3 gap-3 text-sm">
              <Dado rotulo="CA">
                <span className="font-titulo text-xl font-bold">{ca?.total ?? '—'}</span>
              </Dado>
              <Dado rotulo="PV máx.">
                <span className="inline-flex items-center gap-1 font-titulo text-xl font-bold">
                  <Heart aria-hidden className="size-4 text-destaque" />
                  {ficha.pvMaximo ?? '—'}
                </span>
              </Dado>
              <Dado rotulo="CD Classe">{ficha.cdClasse ?? '—'}</Dado>
              {ficha.salvamentos &&
                (
                  [
                    ['Fortitude', ficha.salvamentos.fortitude],
                    ['Reflexos', ficha.salvamentos.reflexos],
                    ['Vontade', ficha.salvamentos.vontade],
                  ] as const
                ).map(([n, t]) => (
                  <Dado key={n} rotulo={n}>
                    <span className="inline-flex items-center gap-1.5">
                      {formatarBonus(t.total)} <Grau g={t.grau} />
                    </span>
                  </Dado>
                ))}
              {ficha.percepcao && (
                <Dado rotulo="Percepção">
                  <span className="inline-flex items-center gap-1.5">
                    {formatarBonus(ficha.percepcao.total)} <Grau g={ficha.percepcao.grau} />
                  </span>
                </Dado>
              )}
              {ancestralidade && (
                <Dado rotulo="Velocidade">
                  {String(Math.max(1.5, ancestralidade.deslocamento + penalidades.velocidade)).replace('.', ',')} m
                </Dado>
              )}
              {ca && (
                <Dado rotulo="Armadura">
                  <span className="inline-flex items-center gap-1.5">
                    {ca.descricao} <Grau g={ca.grau} />
                  </span>
                </Dado>
              )}
            </dl>
            {ancestralidade?.habilidades.length ? (
              <p className="mt-3 text-xs text-suave">Sentidos e habilidades: {ancestralidade.habilidades.map((h) => h.nome).join(', ')}</p>
            ) : null}
          </Cartao>

          <Cartao titulo="Proficiências" icone={<Swords aria-hidden className="size-4 text-destaque" />}>
            <ul className="space-y-1 text-sm">
              {[...(grausProf?.ataques ?? []), ...(grausProf?.defesas ?? [])].map((a) => (
                <li key={a.alvo} className="flex items-center gap-1.5">
                  <Grau g={a.grau} /> {a.alvo}
                </li>
              ))}
            </ul>
            {magia && (
              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-borda pt-3 text-sm">
                <Dado rotulo="Ataque de magia">{formatarBonus(magia.ataque)}</Dado>
                <Dado rotulo="CD de magia">{magia.cd}</Dado>
              </dl>
            )}
          </Cartao>
        </div>

        <Cartao titulo="Perícias">
          <ul className="space-y-0.5 text-sm">
            {linhasPericia.map((l) => (
              <li key={l.chave} className={`flex items-center gap-2 rounded px-1 py-1 ${l.grau ? '' : 'text-suave'}`}>
                <Grau g={l.grau} />
                <span className="flex-1">{nomePericia(l.chave)}</span>
                <span className="text-[0.65rem] font-semibold tracking-wider text-suave">{SIGLAS[l.atributo]}</span>
                <span className="w-9 text-right font-semibold tabular-nums" title={l.penalidade ? `Inclui ${l.penalidade} da armadura` : undefined}>
                  {formatarBonus(l.total)}
                  {l.penalidade !== 0 && <sup className="text-destaque">*</sup>}
                </span>
              </li>
            ))}
          </ul>
        </Cartao>

        <div className="space-y-4">
          <EditorArmas p={p} atualizar={(alt) => atualizar(p.id, alt)} />
          <EditorDefesa p={p} atualizar={(alt) => atualizar(p.id, alt)} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <EditorInventario p={p} atualizar={(alt) => atualizar(p.id, alt)} />
      </div>

      <Cartao titulo="Talentos">
        <ul className="space-y-2">
          {[...talentosEscolhidos, ...concedidos].map((t) => (
            <li key={t.id}>
              <CartaoTalento talento={t} aberto={abertos.has(`t-${t.id}`)} alternar={() => alternar(`t-${t.id}`)} />
            </li>
          ))}
          {talentosEscolhidos.length + concedidos.length === 0 && <p className="text-sm text-suave">Nenhum talento.</p>}
        </ul>
      </Cartao>

      {classe && (
        <Cartao titulo={`Características de ${classe.nome}`}>
          <ul className="space-y-2">
            {escolhasDeClasse(classe).map((c) => {
              const opcao = c.opcoes!.find((o) => o.id === p.escolhasClasse[c.id]);
              return opcao ? (
                <ItemExpansivel key={c.id} titulo={`${c.nome}: ${opcao.nome}`}>
                  <TextoRegra texto={opcao.texto} />
                </ItemExpansivel>
              ) : null;
            })}
            {divindade && (
              <ItemExpansivel
                titulo={`Divindade: ${divindade.nome} (${divindade.tendencia})`}
                subtitulo={[divindade.armaFavorecida, fonteDivinaEscolhida(p) && `fonte: ${fonteDivinaEscolhida(p)}`].filter(Boolean).join(' · ')}
              >
                <div className="space-y-1.5 text-sm">
                  <p>{divindade.descricao}</p>
                  <p><strong>Éditos</strong> {divindade.editos}</p>
                  <p><strong>Anátema</strong> {divindade.anatema}</p>
                  <p><strong>Domínios</strong> {divindade.dominios.join(', ')}</p>
                  <p><strong>Magias de clérigo</strong> {divindade.magiasClerigo.map((m) => `${m.nivel}º: ${m.nome}`).join('; ')}</p>
                </div>
              </ItemExpansivel>
            )}
            {resumoDasEscolhas(p).map((e) => (
              <li key={e.titulo} className="rounded-lg border border-borda bg-superficie px-3 py-2 text-sm">
                <strong>{e.titulo}:</strong> {e.escolha}
              </li>
            ))}
            {caracteristicas
              .filter((c) => !c.opcoes)
              .map((c) => (
                <ItemExpansivel key={c.id} titulo={c.nome} subtitulo={c.nivel ? `${c.nivel}º nível` : undefined}>
                  <TextoRegra texto={c.texto} />
                </ItemExpansivel>
              ))}
          </ul>
        </Cartao>
      )}

      {(magias.length > 0 || focos.length > 0) && (
        <Cartao titulo={`Magias${p.conjuracao[0] ? ` · ${NOMES_TRADICOES[p.conjuracao[0].tradicao]}` : ''}`}>
          <ul className="space-y-2">
            {focos.map(({ magia, origem }) => (
              <li key={magia.id}>
                <CartaoMagia magia={magia} aberto={abertos.has(`m-${magia.id}`)} alternar={() => alternar(`m-${magia.id}`)} />
                <p className="mt-1 px-1 text-xs text-suave">Magia de foco · {origem}</p>
              </li>
            ))}
            {magias.map((m) => (
              <li key={m.id}>
                <CartaoMagia magia={m} aberto={abertos.has(`m-${m.id}`)} alternar={() => alternar(`m-${m.id}`)} />
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      {p.classeId === 'alquimista' && (
        <Cartao titulo={`Livro de fórmulas · ${reagentesInfundidos(p)} reagentes infundidos por dia`}>
          <ul className="grid gap-1 text-sm sm:grid-cols-2">
            {(p.formulas ?? [])
              .map((c) => OPCOES_TESOURO.find((o) => o.chave === c))
              .filter((o) => o !== undefined)
              .sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, 'pt-BR'))
              .map((o) => (
                <li key={o.chave}>
                  {o.nome} <span className="text-xs text-suave">· nível {o.nivel}</span>
                </li>
              ))}
            {(p.formulas ?? []).length === 0 && <li className="text-suave">Nenhuma fórmula. Adicione na Progressão, aba Fórmulas.</li>}
          </ul>
        </Cartao>
      )}

      <Cartao titulo="Anotações">
        <textarea
          value={p.anotacoes}
          onChange={(e) => atualizar(p.id, { anotacoes: e.target.value })}
          rows={5}
          aria-label="Anotações"
          placeholder="História, aliados, objetivos, idiomas extras…"
          className="w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none"
        />
      </Cartao>
    </div>
  );
}
