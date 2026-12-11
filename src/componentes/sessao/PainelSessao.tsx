'use client';
import { rotaPersonagem } from '@/compendio/rotas';
import { ArrowLeft, BedDouble, ChevronDown, Heart, Minus, Plus, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CONDICOES, buscarCondicao } from '@/compendio/condicoes';
import { MAGIAS } from '@/compendio/magias';
import { buscarClasse } from '@/compendio/opcoes';
import { NOMES_ESCOLAS } from '@/compendio/rotulos';
import { magiasConcedidasIniciais } from '@/componentes/criador/PassoMagias';
import { CustoAcaoVisual } from '@/componentes/ui/IconeAcao';
import { TextoRegra } from '@/componentes/ui/TextoRegra';
import { usePersonagens } from '@/estado/personagens';
import { useSessao } from '@/estado/sessao';
import { calcularCa, calcularMagia } from '@/regras/combate';
import { calcularFicha } from '@/regras/ficha';
import { formatarBonus } from '@/regras/proficiencia';
import { reagentesInfundidos } from '@/regras/alquimia';
import { divindadeDo, fonteDivinaEscolhida } from '@/regras/divindade';
import { espacosDoDia, focoInicialSugerido, fonteDivina } from '@/regras/sessao';
import type { Magia } from '@/tipos/magia';
import type { ConjuracaoPersonagem, EstadoSessao, Personagem } from '@/tipos/personagem';

function Cartao({ titulo, acoes, children }: { titulo: React.ReactNode; acoes?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-titulo text-base font-bold">{titulo}</h2>
        {acoes}
      </div>
      {children}
    </section>
  );
}

/** Marcadores clicáveis: cheios = disponíveis, vazios = gastos. */
function Pips({ total, gastos, aoMudar, rotulo }: { total: number; gastos: number; aoMudar: (gastos: number) => void; rotulo: string }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={rotulo}>
      {Array.from({ length: total }, (_, i) => {
        const disponivel = i < total - gastos;
        return (
          <button
            key={i}
            type="button"
            aria-label={`${rotulo}: ${disponivel ? 'gastar' : 'recuperar'} um`}
            onClick={() => aoMudar(disponivel ? gastos + 1 : gastos - 1)}
            className={`size-6 rounded-full border-2 transition-colors ${
              disponivel ? 'border-destaque bg-destaque' : 'border-borda bg-transparent'
            }`}
          />
        );
      })}
    </div>
  );
}

function ControlePv({ s, pvMaximo, alterarPv, definirTemp }: {
  s: EstadoSessao;
  pvMaximo: number;
  alterarPv: (delta: number) => void;
  definirTemp: (v: number) => void;
}) {
  const [valor, setValor] = useState('');
  const n = Math.max(0, Math.floor(Number(valor) || 0));
  const pv = Math.min(s.pv, pvMaximo);
  const proporcao = pvMaximo ? pv / pvMaximo : 0;
  const aplicar = (sinal: 1 | -1) => {
    if (!n) return;
    alterarPv(sinal * n);
    setValor('');
  };

  return (
    <Cartao titulo={<><Heart aria-hidden className="size-4 text-destaque" /> Pontos de Vida</>}>
      <div className="flex items-end gap-3">
        <p className="font-titulo text-4xl font-bold tabular-nums" aria-live="polite">
          {pv}
          <span className="text-lg text-suave">/{pvMaximo}</span>
        </p>
        {s.pvTemporarios > 0 && <p className="pb-1 text-sm font-semibold text-sky-600 dark:text-sky-400">+{s.pvTemporarios} temp.</p>}
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-superficie-alta" aria-hidden>
        <div
          className={`h-full rounded-full transition-all ${proporcao > 0.5 ? 'bg-emerald-500' : proporcao > 0.25 ? 'bg-amber-500' : 'bg-destaque'}`}
          style={{ width: `${proporcao * 100}%` }}
        />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          aplicar(-1);
        }}
        className="mt-4 flex gap-2"
      >
        <input
          value={valor}
          onChange={(e) => setValor(e.target.value.replace(/\D/g, ''))}
          inputMode="numeric"
          placeholder="Valor"
          aria-label="Quantidade de dano ou cura"
          className="w-24 rounded-md border border-borda bg-superficie px-3 py-2 text-center text-sm focus:border-destaque focus:outline-none"
        />
        <button type="submit" className="flex-1 rounded-md bg-destaque px-3 py-2 text-sm font-semibold text-destaque-texto hover:bg-destaque-escuro">
          Dano
        </button>
        <button type="button" onClick={() => aplicar(1)} className="flex-1 rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
          Cura
        </button>
      </form>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[-5, -1, 1, 5].map((d) => (
          <button key={d} type="button" onClick={() => alterarPv(d)} className="rounded border border-borda px-2 py-1 text-xs font-semibold hover:border-destaque">
            {d > 0 ? `+${d}` : d}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-1.5 text-xs text-suave">
          PV temporários
          <input
            value={s.pvTemporarios || ''}
            onChange={(e) => definirTemp(Number(e.target.value.replace(/\D/g, '')) || 0)}
            inputMode="numeric"
            className="w-14 rounded border border-borda bg-superficie px-2 py-1 text-center"
          />
        </label>
      </div>
      {pv === 0 && (
        <p className="mt-3 rounded-md bg-destaque/10 p-2 text-xs">
          Com 0 PV você fica inconsciente e com a condição <strong>morrendo</strong> (1, ou 2 num acerto crítico), somando seu valor de <strong>ferido</strong>.
        </p>
      )}
    </Cartao>
  );
}

function Condicoes({ s, definir, remover }: {
  s: EstadoSessao;
  definir: (id: string, valor?: number) => void;
  remover: (id: string) => void;
}) {
  const [selecionada, setSelecionada] = useState('');
  const [abertas, setAbertas] = useState<Set<string>>(new Set());
  const ativas = new Set(s.condicoes.map((c) => c.id));

  return (
    <Cartao titulo="Condições">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!selecionada) return;
          definir(selecionada, buscarCondicao(selecionada)?.temValor ? 1 : undefined);
          setSelecionada('');
        }}
        className="flex gap-2"
      >
        <select
          value={selecionada}
          onChange={(e) => setSelecionada(e.target.value)}
          aria-label="Adicionar condição"
          className="w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none"
        >
          <option value="">Adicionar condição…</option>
          {CONDICOES.filter((c) => !ativas.has(c.id)).map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        <button type="submit" disabled={!selecionada} aria-label="Adicionar" className="rounded-md bg-destaque px-3 text-destaque-texto disabled:opacity-40">
          <Plus className="size-4" />
        </button>
      </form>

      <ul className="mt-3 space-y-2">
        {s.condicoes.length === 0 && <li className="text-sm text-suave">Nenhuma condição ativa.</li>}
        {s.condicoes.map((ativa) => {
          const c = buscarCondicao(ativa.id);
          if (!c) return null;
          const aberta = abertas.has(c.id);
          return (
            <li key={c.id} className="rounded-lg border border-borda">
              <div className="flex items-center gap-2 px-3 py-2">
                <button
                  type="button"
                  onClick={() =>
                    setAbertas((a) => {
                      const n = new Set(a);
                      if (n.has(c.id)) n.delete(c.id);
                      else n.add(c.id);
                      return n;
                    })
                  }
                  aria-expanded={aberta}
                  className="flex flex-1 items-center gap-2 text-left font-semibold"
                >
                  <ChevronDown aria-hidden className={`size-4 text-suave transition-transform ${aberta ? 'rotate-180' : ''}`} />
                  {c.nome}
                  {c.temValor && <span className="font-titulo text-lg text-destaque">{ativa.valor}</span>}
                </button>
                {c.temValor && (
                  <>
                    <button type="button" aria-label={`Diminuir ${c.nome}`} onClick={() => (ativa.valor ?? 1) <= 1 ? remover(c.id) : definir(c.id, (ativa.valor ?? 1) - 1)} className="rounded border border-borda p-1 hover:border-destaque">
                      <Minus className="size-3.5" />
                    </button>
                    <button type="button" aria-label={`Aumentar ${c.nome}`} onClick={() => definir(c.id, (ativa.valor ?? 0) + 1)} className="rounded border border-borda p-1 hover:border-destaque">
                      <Plus className="size-3.5" />
                    </button>
                  </>
                )}
                <button type="button" aria-label={`Remover ${c.nome}`} onClick={() => remover(c.id)} className="rounded p-1 text-suave hover:text-destaque">
                  <X className="size-4" />
                </button>
              </div>
              {aberta && (
                <div className="border-t border-borda px-3 py-2 text-sm">
                  <TextoRegra texto={c.descricao} />
                  <p className="mt-1 text-xs text-suave">Livro Básico, p. {c.pagina}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Cartao>
  );
}

function LinhaMagiaSessao({ m, children }: { m: Magia; children?: React.ReactNode }) {
  const [aberta, setAberta] = useState(false);
  return (
    <li className="rounded-lg border border-borda">
      <div className="flex items-center gap-2 px-3 py-1.5">
        <button type="button" onClick={() => setAberta((a) => !a)} aria-expanded={aberta} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <ChevronDown aria-hidden className={`size-4 shrink-0 text-suave transition-transform ${aberta ? 'rotate-180' : ''}`} />
          <span className="truncate font-medium">{m.nome}</span>
          <span className="shrink-0 text-sm"><CustoAcaoVisual custo={m.execucao.custo} /></span>
        </button>
        {children}
      </div>
      {aberta && (
        <div className="space-y-1 border-t border-borda px-3 py-2 text-sm">
          <p className="text-xs text-suave">
            {NOMES_ESCOLAS[m.escola]}
            {m.distancia && ` · Distância ${m.distancia}`}
            {m.area && ` · Área ${m.area}`}
            {m.alvos && ` · Alvos ${m.alvos}`}
            {m.salvamento && ` · ${m.salvamento.tipo}${m.salvamento.basico ? ' básico' : ''}`}
            {m.duracao && ` · ${m.duracao}`}
          </p>
          <TextoRegra texto={m.descricao} />
          {m.resultados &&
            Object.entries(m.resultados).map(([k, v]) => (
              <p key={k}>
                <strong>{{ sucessoCritico: 'Sucesso Crítico', sucesso: 'Sucesso', falha: 'Falha', falhaCritica: 'Falha Crítica' }[k]}</strong> {v.replace(/\*/g, '')}
              </p>
            ))}
        </div>
      )}
    </li>
  );
}

function Magias({ p, s }: { p: Personagem; s: EstadoSessao }) {
  const { atualizar } = usePersonagens();
  const { gastarEspaco, alternarPreparada } = useSessao();
  const classe = buscarClasse(p.classeId);
  const dia = espacosDoDia(p);
  const fonte = fonteDivina(p);
  const magia = calcularMagia(p);
  if (!classe?.conjuracao || !dia) return null;

  const entrada: ConjuracaoPersonagem = p.conjuracao.find((c) => c.id === classe.id) ?? {
    id: classe.id,
    tradicao: classe.conjuracao.tradicao === 'escolha' ? 'arcana' : classe.conjuracao.tradicao,
    tipo: classe.conjuracao.tipo,
    repertorio: [],
  };
  const espontaneo = entrada.tipo === 'espontanea';
  const conhecidas = [...magiasConcedidasIniciais(p), ...entrada.repertorio.flatMap((id) => MAGIAS.filter((m) => m.id === id))];

  // Preparados: mago prepara do grimório; clérigo e druida, da lista comum da tradição
  // (o clérigo também pode preparar as magias de clérigo da divindade, mesmo de outra tradição)
  const daDivindade = classe.id === 'clerigo' ? (divindadeDo(p)?.magiasClerigo ?? []).flatMap((x) => MAGIAS.filter((m) => m.id === x.id)) : [];
  const disponiveis = (nivel: number) =>
    (classe.id === 'mago'
      ? conhecidas
      : [...new Set([...MAGIAS.filter((m) => m.tradicoes.includes(entrada.tradicao) && m.raridade === 'comum'), ...daDivindade])])
      .filter((m) => (nivel === 0 ? m.categoria === 'truque' : m.categoria === 'magia' && m.nivel === nivel))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  const preparar = (nivel: number, indice: number, id: string | null) => {
    const preparadas = { ...(entrada.preparadas ?? {}) };
    const lista = [...(preparadas[nivel] ?? [])];
    lista[indice] = id;
    preparadas[nivel] = lista;
    atualizar(p.id, { conjuracao: [...p.conjuracao.filter((c) => c.id !== entrada.id), { ...entrada, preparadas }] });
  };

  const gastos = (nivel: number) => s.espacosGastos[entrada.id]?.[nivel] ?? 0;

  return (
    <Cartao
      titulo={<><Sparkles aria-hidden className="size-4 text-destaque" /> Magias</>}
      acoes={magia && <span className="text-sm text-suave">Ataque {formatarBonus(magia.ataque)} · CD {magia.cd}</span>}
    >
      <div className="space-y-5">
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-suave">
            Truques {espontaneo ? '' : `(prepare ${dia.truques})`} · à vontade
          </h3>
          {espontaneo ? (
            <ul className="space-y-1.5">
              {conhecidas.filter((m) => m.categoria === 'truque').map((m) => <LinhaMagiaSessao key={m.id} m={m} />)}
            </ul>
          ) : (
            <SeletoresPreparo quantidade={dia.truques} nivel={0} preparadas={entrada.preparadas?.[0] ?? []} opcoes={disponiveis(0)} preparar={preparar} />
          )}
        </div>

        {dia.espacos.map((e) => (
          <div key={e.nivel}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-suave">{e.nivel}º nível</h3>
              {espontaneo && (
                <Pips total={e.total} gastos={gastos(e.nivel)} rotulo={`Espaços de ${e.nivel}º nível`} aoMudar={(g) => gastarEspaco(p.id, entrada.id, e.nivel, g > gastos(e.nivel) ? 1 : -1)} />
              )}
            </div>
            {espontaneo ? (
              <ul className="space-y-1.5">
                {conhecidas.filter((m) => m.categoria === 'magia' && m.nivel === e.nivel).map((m) => <LinhaMagiaSessao key={m.id} m={m} />)}
              </ul>
            ) : (
              <SeletoresPreparo
                quantidade={e.total}
                nivel={e.nivel}
                preparadas={entrada.preparadas?.[e.nivel] ?? []}
                opcoes={disponiveis(e.nivel)}
                preparar={preparar}
                gastas={s.preparadasGastas[entrada.id] ?? []}
                alternarGasta={(chave) => alternarPreparada(p.id, entrada.id, chave)}
              />
            )}
          </div>
        ))}

        {fonte && fonte.total > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-superficie-alta p-3">
            <p className="text-sm">
              <strong>Fonte Divina</strong> · {fonte.nivel}º nível, só{' '}
              {fonteDivinaEscolhida(p) ? <em>{fonteDivinaEscolhida(p)}</em> : <><em>curar</em> ou <em>ferir</em></>}
            </p>
            <Pips total={fonte.total} gastos={gastos(-1)} rotulo="Fonte Divina" aoMudar={(g) => gastarEspaco(p.id, entrada.id, -1, g > gastos(-1) ? 1 : -1)} />
          </div>
        )}
      </div>
    </Cartao>
  );
}

function SeletoresPreparo({
  quantidade,
  nivel,
  preparadas,
  opcoes,
  preparar,
  gastas,
  alternarGasta,
}: {
  quantidade: number;
  nivel: number;
  preparadas: (string | null)[];
  opcoes: Magia[];
  preparar: (nivel: number, indice: number, id: string | null) => void;
  gastas?: string[];
  alternarGasta?: (chave: string) => void;
}) {
  return (
    <ul className="space-y-1.5">
      {Array.from({ length: quantidade }, (_, i) => {
        const id = preparadas[i] ?? null;
        const m = id ? opcoes.find((x) => x.id === id) : undefined;
        const chave = `${nivel}:${i}`;
        const gasta = gastas?.includes(chave);
        return (
          <li key={i} className={`flex items-center gap-2 ${gasta ? 'opacity-50' : ''}`}>
            {alternarGasta && (
              <button
                type="button"
                role="checkbox"
                aria-checked={gasta}
                aria-label={gasta ? 'Marcar como disponível' : 'Marcar como conjurada'}
                onClick={() => alternarGasta(chave)}
                disabled={!m}
                className={`size-5 shrink-0 rounded-full border-2 ${gasta ? 'border-borda' : 'border-destaque bg-destaque'} disabled:opacity-30`}
              />
            )}
            <select
              value={id ?? ''}
              onChange={(e) => preparar(nivel, i, e.target.value || null)}
              aria-label={`Espaço ${i + 1} de ${nivel === 0 ? 'truque' : `${nivel}º nível`}`}
              className={`w-full rounded-md border border-borda bg-superficie px-2 py-1.5 text-sm focus:border-destaque focus:outline-none ${gasta ? 'line-through' : ''}`}
            >
              <option value="">Vazio — preparar…</option>
              {opcoes.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </select>
          </li>
        );
      })}
    </ul>
  );
}

export function PainelSessao({ p }: { p: Personagem }) {
  const sessoes = useSessao((s) => s.sessoes);
  const acoes = useSessao();
  const iniciarSessao = useSessao((st) => st.iniciarSessao);
  const ficha = useMemo(() => calcularFicha(p), [p]);
  const ca = calcularCa(p);
  const pvMaximo = ficha.pvMaximo ?? 0;
  const s = sessoes[p.id];

  useEffect(() => {
    iniciarSessao(p.id, pvMaximo, focoInicialSugerido(p));
  }, [p, pvMaximo, iniciarSessao]);

  if (!s) return null;
  const reagentes = reagentesInfundidos(p);
  const reagentesGastos = s.espacosGastos.reagentes?.[0] ?? 0;

  const descansar = () => {
    acoes.descansar(p.id, pvMaximo);
    // Descanso noturno reduz condenado em 1 (Apêndice de Condições)
    const condenado = s.condicoes.find((c) => c.id === 'condenado');
    if (condenado) {
      if ((condenado.valor ?? 1) <= 1) acoes.removerCondicao(p.id, 'condenado');
      else acoes.definirCondicao(p.id, { id: 'condenado', valor: (condenado.valor ?? 1) - 1 });
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={rotaPersonagem(p.id)} className="mb-1 inline-flex items-center gap-1 text-sm text-suave hover:text-destaque">
            <ArrowLeft aria-hidden className="size-4" /> Ficha
          </Link>
          <h1 className="font-titulo text-3xl font-bold">{p.nome}</h1>
          <p className="text-sm text-suave">
            CA {ca?.total ?? '—'}
            {p.escudo && ` (${ca ? ca.total + p.escudo.bonus : '—'} com escudo erguido)`} · Percepção {ficha.percepcao ? formatarBonus(ficha.percepcao.total) : '—'}
            {ficha.salvamentos &&
              ` · Fort ${formatarBonus(ficha.salvamentos.fortitude.total)} · Ref ${formatarBonus(ficha.salvamentos.reflexos.total)} · Von ${formatarBonus(ficha.salvamentos.vontade.total)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={descansar} className="flex items-center gap-1.5 rounded-md bg-destaque px-4 py-2 text-sm font-semibold text-destaque-texto hover:bg-destaque-escuro">
            <BedDouble aria-hidden className="size-4" /> Descanso diário
          </button>
          <button
            type="button"
            onClick={() => confirm('Reiniciar a sessão? PV volta ao máximo e as condições são removidas.') && acoes.reiniciar(p.id, pvMaximo, s.pontosFocoMaximo)}
            className="flex items-center gap-1.5 rounded-md border border-borda bg-superficie px-3 py-2 text-sm hover:border-destaque"
          >
            <RotateCcw aria-hidden className="size-4" /> Reiniciar
          </button>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <ControlePv
            s={s}
            pvMaximo={pvMaximo}
            alterarPv={(d) => acoes.alterarPv(p.id, d, pvMaximo)}
            definirTemp={(v) => acoes.definirPvTemporarios(p.id, v)}
          />
          <Cartao titulo={<><Star aria-hidden className="size-4 text-destaque" /> Recursos</>}>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">Pontos de Heroísmo</span>
                <Pips total={3} gastos={3 - s.pontosHeroismo} rotulo="Pontos de Heroísmo" aoMudar={(g) => acoes.alterarHeroismo(p.id, 3 - g > s.pontosHeroismo ? 1 : -1)} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium">
                  Pontos de Foco
                  <span className="flex items-center gap-1">
                    <button type="button" aria-label="Diminuir reserva de foco" onClick={() => acoes.definirFocoMaximo(p.id, s.pontosFocoMaximo - 1)} className="rounded border border-borda p-0.5 hover:border-destaque">
                      <Minus className="size-3" />
                    </button>
                    <button type="button" aria-label="Aumentar reserva de foco" onClick={() => acoes.definirFocoMaximo(p.id, s.pontosFocoMaximo + 1)} className="rounded border border-borda p-0.5 hover:border-destaque">
                      <Plus className="size-3" />
                    </button>
                  </span>
                </span>
                {s.pontosFocoMaximo > 0 ? (
                  <Pips total={s.pontosFocoMaximo} gastos={s.pontosFocoGastos} rotulo="Pontos de Foco" aoMudar={(g) => acoes.alterarFoco(p.id, g > s.pontosFocoGastos ? 1 : -1)} />
                ) : (
                  <span className="text-xs text-suave">Sem reserva</span>
                )}
              </div>
              {reagentes > 0 && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">Reagentes infundidos</span>
                  <Pips total={reagentes} gastos={reagentesGastos} rotulo="Reagentes infundidos" aoMudar={(g) => acoes.gastarEspaco(p.id, 'reagentes', 0, g > reagentesGastos ? 1 : -1)} />
                </div>
              )}
              <p className="text-xs text-suave">Gastar um Ponto de Heroísmo permite rerrolar um teste; gastar todos evita a morte.</p>
            </div>
          </Cartao>
        </div>
        <div className="lg:col-span-2 grid gap-4 md:grid-cols-2 lg:items-start">
          <Condicoes
            s={s}
            definir={(id, valor) => acoes.definirCondicao(p.id, { id, valor })}
            remover={(id) => acoes.removerCondicao(p.id, id)}
          />
          <Magias p={p} s={s} />
        </div>
      </div>
    </div>
  );
}
