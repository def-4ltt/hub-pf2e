'use client';
// Forja: grava runas fundamentais e de propriedade numa arma ou armadura do
// personagem e gera o item forjado (novo, ou aplicado sobre o original).
import { rotaPersonagem } from '@/compendio/rotas';
import { ArrowLeft, ChevronDown, Hammer, Shield, Swords } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { formatarPreco } from '@/compendio/equipamentos';
import { Pendencias } from '@/componentes/criador/ui';
import { TextoRegra } from '@/componentes/ui/TextoRegra';
import { gerarId } from '@/estado/armazenamento';
import { usePersonagens } from '@/estado/personagens';
import {
  RUNAS,
  RUNAS_DE_PROPRIEDADE,
  buscarRuna,
  custoDasRunas,
  danoExtraDasRunas,
  descontar,
  impedimento,
  nomeForjado,
  precoBase,
  runasDaArma,
  runasDaArmadura,
  validarRunas,
  type RunasDoItem,
} from '@/regras/forja';
import type { Runa } from '@/tipos/item';
import type { ArmaPersonagem, ArmaduraVestida, Personagem, RunaGravada } from '@/tipos/personagem';

const CAMPO = 'w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none';

type Selecao = { tipo: 'arma'; id: string } | { tipo: 'armadura' } | null;

function Cartao({ titulo, children }: { titulo: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
      <h2 className="flex items-center gap-2 font-titulo text-base font-bold">{titulo}</h2>
      {children}
    </section>
  );
}

/** Seletor de grau de uma runa fundamental (0 = sem runa) */
function SeletorFundamental({ runaId, rotulo, valor, aoMudar }: { runaId: string; rotulo: string; valor: number; aoMudar: (v: number) => void }) {
  const runa = buscarRuna(runaId);
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{rotulo}</span>
      <select value={valor} onChange={(e) => aoMudar(Number(e.target.value))} className={CAMPO}>
        <option value={0}>Sem runa</option>
        {(runa?.variantes ?? []).map((v, i) => (
          <option key={v.tipo} value={i + 1}>
            {v.tipo} · nível {v.nivel} · {v.preco !== null ? formatarPreco(v.preco) : '—'}
          </option>
        ))}
      </select>
    </label>
  );
}

const chave = (g?: RunaGravada) => (g ? `${g.runaId}|${g.variante ?? ''}` : '');

function EspacoPropriedade({
  indice,
  alvo,
  item,
  runas,
  aoMudar,
}: {
  indice: number;
  alvo: Runa['alvo'];
  item: { arma?: ArmaPersonagem; armadura?: ArmaduraVestida };
  runas: RunasDoItem;
  aoMudar: (g: RunaGravada | null) => void;
}) {
  const [aberta, setAberta] = useState(false);
  const atual = runas.propriedades[indice];
  const outras = runas.propriedades.filter((_, j) => j !== indice);
  const runa = atual && buscarRuna(atual.runaId);
  return (
    <div className="space-y-2 rounded-lg border border-borda p-3">
      <label className="block space-y-1">
        <span className="text-sm font-medium">Runa de propriedade {indice + 1}</span>
        <select
          value={chave(atual)}
          onChange={(e) => {
            const [runaId, variante] = e.target.value.split('|');
            aoMudar(runaId ? { runaId, ...(variante ? { variante } : {}) } : null);
          }}
          className={CAMPO}
        >
          <option value="">Vazio</option>
          {RUNAS_DE_PROPRIEDADE(alvo).map((r) => {
            const motivo = impedimento(r, item, outras);
            const versoes = r.variantes?.length ? r.variantes.map((v) => ({ variante: v.tipo, nivel: v.nivel, preco: v.preco })) : [{ variante: undefined, nivel: r.nivel, preco: r.preco }];
            return versoes.map((v) => (
              <option key={`${r.id}-${v.variante}`} value={chave({ runaId: r.id, variante: v.variante })} disabled={Boolean(motivo)}>
                {v.variante ? v.variante : r.nome} · nível {v.nivel} · {v.preco !== null ? formatarPreco(v.preco) : '—'}
                {r.raridade !== 'comum' ? ` · ${r.raridade}` : ''}
                {motivo ? ` (${motivo})` : ''}
              </option>
            ));
          })}
        </select>
      </label>
      {runa && (
        <div>
          <button type="button" onClick={() => setAberta((a) => !a)} aria-expanded={aberta} className="flex items-center gap-1 text-xs text-destaque hover:underline">
            <ChevronDown aria-hidden className={`size-3.5 transition-transform ${aberta ? 'rotate-180' : ''}`} /> O que a runa {runa.nome.toLocaleLowerCase('pt-BR')} faz
          </button>
          {aberta && (
            <div className="mt-2 space-y-2 text-sm">
              <p className="text-xs text-suave">Uso: {runa.uso.replace(/\*/g, '')}</p>
              <TextoRegra texto={runa.descricao} />
              {runa.variantes
                ?.filter((v) => v.texto && v.tipo === atual.variante)
                .map((v) => (
                  <TextoRegra key={v.tipo} texto={`**${v.tipo}** ${v.texto}`} />
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Bancada({ p, selecao, aoForjar }: { p: Personagem; selecao: Exclude<Selecao, null>; aoForjar: (msg: string) => void }) {
  const atualizar = usePersonagens((s) => s.atualizar);
  const arma = selecao.tipo === 'arma' ? p.armas?.find((a) => a.id === selecao.id) : undefined;
  const armadura = selecao.tipo === 'armadura' ? (p.armadura ?? undefined) : undefined;
  const alvo: Runa['alvo'] = arma ? 'arma' : 'armadura';
  const originais = arma ? runasDaArma(arma) : armadura ? runasDaArmadura(armadura) : null;
  const [runas, setRunas] = useState<RunasDoItem>(originais ?? { potencia: 0, segunda: 0, propriedades: [] });
  const [descontarMoedas, setDescontarMoedas] = useState(true);
  if (!originais || (!arma && !armadura)) return null;
  const base = (arma ?? armadura)!;
  const item = { arma, armadura };

  const novo = custoDasRunas(alvo, runas);
  const antigo = custoDasRunas(alvo, originais);
  const custoForja = Math.max(0, novo.preco - antigo.preco);
  const precoDoItem = precoBase(base.itemId);
  const nome = nomeForjado(base.nome, alvo, runas);
  const problemas = validarRunas(alvo, runas, item);
  const moedasDepois = descontar(p.moedas, custoForja);
  if (descontarMoedas && custoForja > 0 && !moedasDepois) problemas.push(`Moedas insuficientes para ${formatarPreco(custoForja)}`);
  const igual = JSON.stringify(runas) === JSON.stringify(originais);

  const mudar = (alt: Partial<RunasDoItem>) =>
    setRunas((r) => {
      const prox = { ...r, ...alt };
      // Reduzir a potência descarta as runas de propriedade que não cabem mais
      return { ...prox, propriedades: prox.propriedades.slice(0, prox.potencia) };
    });
  const mudarPropriedade = (i: number, g: RunaGravada | null) =>
    setRunas((r) => {
      const lista = [...r.propriedades];
      if (g) lista[i] = g;
      else lista.splice(i, 1);
      return { ...r, propriedades: lista.filter(Boolean) };
    });

  const moedas = descontarMoedas && custoForja > 0 && moedasDepois ? { moedas: moedasDepois } : {};
  const forjar = (comoNovo: boolean) => {
    if (arma) {
      const forjada: ArmaPersonagem = { ...arma, nome, potencia: runas.potencia, golpe: runas.segunda, propriedades: runas.propriedades };
      const armas = comoNovo ? [...(p.armas ?? []), { ...forjada, id: gerarId() }] : (p.armas ?? []).map((a) => (a.id === arma.id ? forjada : a));
      atualizar(p.id, { armas, ...moedas });
    } else if (armadura) {
      const forjada: ArmaduraVestida = { ...armadura, nome, potencia: runas.potencia, resiliente: runas.segunda, propriedades: runas.propriedades };
      // Armadura nova vai para o corpo; a antiga vai para o inventário
      const inventario = comoNovo
        ? [...p.inventario, { nome: armadura.nome, quantidade: 1, ...(armadura.volume != null ? { volume: armadura.volume } : {}) }]
        : p.inventario;
      atualizar(p.id, { armadura: forjada, inventario, ...moedas });
    }
    aoForjar(`${nome} forjada${comoNovo ? ' e adicionada à ficha' : ''}${moedas.moedas ? ` · ${formatarPreco(custoForja)} descontados` : ''}.`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem] lg:items-start">
      <Cartao titulo={<><Hammer aria-hidden className="size-4 text-destaque" /> {base.nome}</>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <SeletorFundamental
            runaId={alvo === 'arma' ? 'potencia-de-arma' : 'potencia-de-armadura'}
            rotulo={`Potência (bônus de ${alvo === 'arma' ? 'ataque' : 'CA'} e espaços de propriedade)`}
            valor={runas.potencia}
            aoMudar={(v) => mudar({ potencia: v })}
          />
          <SeletorFundamental
            runaId={alvo === 'arma' ? 'impactante' : 'resiliente'}
            rotulo={alvo === 'arma' ? 'Impactante (dados de dano extras)' : 'Resiliente (bônus nos salvamentos)'}
            valor={runas.segunda}
            aoMudar={(v) => mudar({ segunda: v })}
          />
        </div>
        {runas.potencia === 0 ? (
          <p className="text-sm text-suave">Grave uma runa de potência para abrir espaços de runas de propriedade (um por ponto de potência).</p>
        ) : (
          <div className="space-y-2">
            {Array.from({ length: runas.potencia }, (_, i) => (
              <EspacoPropriedade key={i} indice={i} alvo={alvo} item={item} runas={runas} aoMudar={(g) => mudarPropriedade(i, g)} />
            ))}
          </div>
        )}
      </Cartao>

      <Cartao titulo="Item forjado">
        <p className="font-titulo text-lg font-bold capitalize leading-tight">{nome}</p>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between gap-2"><dt className="text-suave">Nível do item</dt><dd className="font-semibold">{Math.max(novo.nivel, 0) || '—'}</dd></div>
          {arma && (
            <div className="flex justify-between gap-2">
              <dt className="text-suave">Dano</dt>
              <dd className="text-right">
                {(() => {
                  const m = arma.dano.match(/^(\d+)d(\d+)$/);
                  return [m ? `${Number(m[1]) + runas.segunda}d${m[2]}` : arma.dano, ...danoExtraDasRunas(runas.propriedades)].join(' mais ');
                })()}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-2"><dt className="text-suave">Runas</dt><dd>{formatarPreco(novo.preco)}</dd></div>
          {precoDoItem !== null && (
            <div className="flex justify-between gap-2"><dt className="text-suave">Preço total do item</dt><dd>{formatarPreco(precoDoItem + novo.preco)}</dd></div>
          )}
          <div className="flex justify-between gap-2 border-t border-borda pt-1">
            <dt className="font-medium">Custo da forja</dt>
            <dd className="font-bold">{formatarPreco(custoForja)}</dd>
          </div>
        </dl>
        {novo.nivel > p.nivel && (
          <p className="text-xs text-destaque">Item de nível {novo.nivel}: acima do seu {p.nivel}º nível. Para Manufaturar, o item não pode passar do seu nível.</p>
        )}
        <Pendencias itens={problemas} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={descontarMoedas} onChange={(e) => setDescontarMoedas(e.target.checked)} className="accent-destaque" />
          Descontar o custo das moedas ({p.moedas.po} po, {p.moedas.pl} pl)
        </label>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={problemas.length > 0 || igual}
            onClick={() => forjar(true)}
            className="rounded-md bg-destaque px-4 py-2 text-sm font-semibold text-destaque-texto hover:bg-destaque-escuro disabled:opacity-40"
          >
            {arma ? 'Forjar como item novo' : 'Forjar e vestir (a antiga vai para o inventário)'}
          </button>
          <button
            type="button"
            disabled={problemas.length > 0 || igual}
            onClick={() => forjar(false)}
            className="rounded-md border border-borda px-4 py-2 text-sm hover:border-destaque disabled:opacity-40"
          >
            Gravar no item atual
          </button>
        </div>
      </Cartao>
    </div>
  );
}

function CatalogoRunas() {
  const [abertas, setAbertas] = useState<Set<string>>(new Set());
  const grupos = useMemo(
    () => [
      { titulo: 'Fundamentais', lista: RUNAS.filter((r) => r.fundamental) },
      { titulo: 'Propriedade de arma', lista: RUNAS.filter((r) => !r.fundamental && r.alvo === 'arma') },
      { titulo: 'Propriedade de armadura', lista: RUNAS.filter((r) => !r.fundamental && r.alvo === 'armadura') },
    ],
    [],
  );
  const alternar = (id: string) =>
    setAbertas((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  return (
    <div className="space-y-6">
      {grupos.map((g) => (
        <section key={g.titulo} className="space-y-2">
          <h2 className="font-titulo text-lg font-bold">{g.titulo}</h2>
          <ul className="space-y-2">
            {g.lista.map((r) => (
              <li key={r.id} className="rounded-xl border border-borda bg-superficie shadow-cartao">
                <button type="button" onClick={() => alternar(r.id)} aria-expanded={abertas.has(r.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="font-titulo font-bold">{r.nome}</span>
                    <span className="block truncate text-xs text-suave">{r.uso.replace(/\*/g, '')}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold uppercase text-suave">Runa {r.nivel}{r.variantes && r.variantes.length > 1 ? '+' : ''}</span>
                  <ChevronDown aria-hidden className={`size-4 text-suave transition-transform ${abertas.has(r.id) ? 'rotate-180' : ''}`} />
                </button>
                {abertas.has(r.id) && (
                  <div className="space-y-2 border-t border-borda px-4 py-3 text-sm">
                    {r.preco !== null && !r.variantes && <p><strong>Preço</strong> {formatarPreco(r.preco)}</p>}
                    <TextoRegra texto={r.descricao} />
                    {r.variantes?.map((v) => (
                      <p key={v.tipo} className="rounded-lg bg-superficie-alta p-2">
                        <strong className="capitalize">{v.tipo}</strong> · nível {v.nivel} · {v.preco !== null ? formatarPreco(v.preco) : '—'}
                        {v.texto && <span className="block"><TextoRegra texto={v.texto} /></span>}
                      </p>
                    ))}
                    <p className="text-xs text-suave">Livro Básico, p. {r.fonte.pagina}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function PainelForja({ p }: { p: Personagem }) {
  const [selecao, setSelecao] = useState<Selecao>(p.armas?.[0] ? { tipo: 'arma', id: p.armas[0].id } : p.armadura ? { tipo: 'armadura' } : null);
  const [aba, setAba] = useState<'bancada' | 'runas'>('bancada');
  const [mensagem, setMensagem] = useState('');
  const chaveSelecao = selecao ? (selecao.tipo === 'arma' ? selecao.id : 'armadura') : '';

  return (
    <div className="space-y-6">
      <header>
        <Link href={rotaPersonagem(p.id)} className="mb-1 inline-flex items-center gap-1 text-sm text-suave hover:text-destaque">
          <ArrowLeft aria-hidden className="size-4" /> Ficha
        </Link>
        <h1 className="font-titulo text-3xl font-bold">{p.nome} · Forja</h1>
        <p className="text-sm text-suave">Grave runas nas armas e na armadura. O item forjado entra na ficha com os bônus calculados.</p>
      </header>

      <div role="tablist" className="flex gap-1.5">
        {(['bancada', 'runas'] as const).map((a) => (
          <button
            key={a}
            type="button"
            role="tab"
            aria-selected={aba === a}
            onClick={() => setAba(a)}
            className="rounded-md border border-borda px-3 py-1 text-sm aria-selected:border-destaque aria-selected:bg-destaque aria-selected:text-destaque-texto"
          >
            {a === 'bancada' ? 'Bancada' : 'Catálogo de runas'}
          </button>
        ))}
      </div>

      {mensagem && (
        <p role="status" className="rounded-lg border border-destaque/40 bg-superficie-alta p-3 text-sm">
          {mensagem}
        </p>
      )}

      {aba === 'runas' ? (
        <CatalogoRunas />
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Item para forjar">
            {(p.armas ?? []).map((a) => (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={selecao?.tipo === 'arma' && selecao.id === a.id}
                onClick={() => setSelecao({ tipo: 'arma', id: a.id })}
                className="flex items-center gap-1.5 rounded-md border border-borda bg-superficie px-3 py-2 text-sm capitalize hover:border-destaque aria-checked:border-destaque aria-checked:ring-2 aria-checked:ring-destaque/40"
              >
                <Swords aria-hidden className="size-4 text-destaque" /> {a.nome}
              </button>
            ))}
            {p.armadura && (
              <button
                type="button"
                role="radio"
                aria-checked={selecao?.tipo === 'armadura'}
                onClick={() => setSelecao({ tipo: 'armadura' })}
                className="flex items-center gap-1.5 rounded-md border border-borda bg-superficie px-3 py-2 text-sm capitalize hover:border-destaque aria-checked:border-destaque aria-checked:ring-2 aria-checked:ring-destaque/40"
              >
                <Shield aria-hidden className="size-4 text-destaque" /> {p.armadura.nome}
              </button>
            )}
          </div>
          {selecao ? (
            <Bancada key={`${chaveSelecao}-${mensagem}`} p={p} selecao={selecao} aoForjar={setMensagem} />
          ) : (
            <p className="rounded-lg border border-dashed border-borda p-8 text-center text-sm text-suave">
              Adicione uma arma ou armadura na ficha para poder forjar.
            </p>
          )}
        </>
      )}
    </div>
  );
}
