'use client';
import { Check, ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MAGIAS } from '@/compendio/magias';
import { NOMES_ESCOLAS, NOMES_TRADICOES, normalizarBusca } from '@/compendio/rotulos';
import { CampoBusca } from '@/componentes/compendio/Filtros';
import { CustoAcaoVisual } from '@/componentes/ui/IconeAcao';
import { TextoRegra } from '@/componentes/ui/TextoRegra';
import { conjuracaoInicial } from '@/regras/conjuracao';
import { concessoesDoPersonagem } from '@/regras/subclasse';
import type { Magia } from '@/tipos/magia';
import type { ConjuracaoPersonagem } from '@/tipos/personagem';
import { Secao, type PropsPasso } from './ui';

const porNome = (nome: string) =>
  MAGIAS.find((m) => normalizarBusca(m.nome) === normalizarBusca(nome.replace(/\*/g, '')));

/** Magias que entram no repertório sem gastar escolhas (linhagem do feiticeiro). */
export function magiasConcedidasIniciais(p: PropsPasso['p']): Magia[] {
  const concedidas = concessoesDoPersonagem(p).magiasConcedidas ?? {};
  return [concedidas.truque, concedidas['1º']].flatMap((n) => (n ? [porNome(n)].filter((m): m is Magia => !!m) : []));
}

function LinhaMagia({ m, marcada, bloqueada, alternar }: { m: Magia; marcada: boolean; bloqueada: boolean; alternar: () => void }) {
  const [aberta, setAberta] = useState(false);
  return (
    <li className={`rounded-lg border bg-superficie ${marcada ? 'border-destaque' : 'border-borda'}`}>
      <div className="flex items-center gap-2 px-3 py-2">
        <button
          type="button"
          role="checkbox"
          aria-checked={marcada}
          disabled={bloqueada && !marcada}
          onClick={alternar}
          className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span
            aria-hidden
            className={`flex size-5 shrink-0 items-center justify-center rounded border-2 ${
              marcada ? 'border-destaque bg-destaque text-destaque-texto' : 'border-borda'
            }`}
          >
            {marcada && <Check className="size-3" strokeWidth={3} />}
          </span>
          <span className="min-w-0">
            <span className="font-semibold">{m.nome}</span>{' '}
            <span className="text-sm">
              <CustoAcaoVisual custo={m.execucao.custo} />
            </span>
            <span className="block truncate text-xs text-suave">
              {NOMES_ESCOLAS[m.escola]} · {m.tracos.filter((t) => t !== 'truque mágico').join(', ')}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setAberta((a) => !a)}
          aria-expanded={aberta}
          aria-label={`Detalhes de ${m.nome}`}
          className="rounded p-1 text-suave hover:bg-superficie-alta"
        >
          <ChevronDown className={`size-4 transition-transform ${aberta ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {aberta && (
        <div className="border-t border-borda px-3 py-2 text-sm">
          <TextoRegra texto={m.descricao} />
        </div>
      )}
    </li>
  );
}

export function ListaEscolha({
  titulo,
  descricao,
  opcoes,
  escolhidas,
  limite,
  aoAlternar,
}: {
  titulo: string;
  descricao: string;
  opcoes: Magia[];
  escolhidas: string[];
  limite: number;
  aoAlternar: (id: string) => void;
}) {
  const [busca, setBusca] = useState('');
  const filtradas = useMemo(() => {
    const termos = normalizarBusca(busca).split(/\s+/).filter(Boolean);
    return opcoes.filter((m) => termos.every((t) => normalizarBusca(`${m.nome} ${m.tracos.join(' ')}`).includes(t)));
  }, [busca, opcoes]);
  const marcadas = escolhidas.filter((id) => opcoes.some((m) => m.id === id));
  return (
    <Secao titulo={titulo} descricao={descricao}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium" aria-live="polite">
          {marcadas.length}/{limite} escolhidas
        </p>
        <div className="w-full sm:w-72">
          <CampoBusca valor={busca} aoMudar={setBusca} rotulo="Buscar magia" />
        </div>
      </div>
      <ul className="grid gap-2 md:grid-cols-2">
        {filtradas.map((m) => (
          <LinhaMagia
            key={m.id}
            m={m}
            marcada={escolhidas.includes(m.id)}
            bloqueada={marcadas.length >= limite}
            alternar={() => aoAlternar(m.id)}
          />
        ))}
      </ul>
    </Secao>
  );
}

export function PassoMagias({ p, alterar }: PropsPasso) {
  const regra = conjuracaoInicial(p);
  const concessoes = concessoesDoPersonagem(p);
  const concedidas = magiasConcedidasIniciais(p);

  if (!regra) return <Secao titulo="Magias">{<p className="text-sm text-suave">Esta classe não conjura magias.</p>}</Secao>;
  if (!regra.tradicao) {
    return (
      <Secao titulo="Magias">
        <p className="text-sm text-suave">Escolha a linhagem no passo de Classe: ela define a tradição das suas magias.</p>
      </Secao>
    );
  }
  const tradicao = regra.tradicao;

  const entrada: ConjuracaoPersonagem = p.conjuracao.find((c) => c.id === p.classeId) ?? {
    id: p.classeId!,
    tradicao,
    tipo: regra.modelo === 'repertorio' ? 'espontanea' : 'preparada',
    repertorio: [],
  };

  const opcoesTruques = MAGIAS.filter(
    (m) => m.categoria === 'truque' && m.raridade === 'comum' && m.tradicoes.includes(tradicao) && !concedidas.includes(m),
  );
  const opcoesPrimeiro = MAGIAS.filter(
    (m) =>
      m.categoria === 'magia' && m.nivel === 1 && m.raridade === 'comum' && m.tradicoes.includes(tradicao) && !concedidas.includes(m),
  );

  const alternar = (id: string, limite: number, grupo: Magia[]) => {
    const atual = entrada.repertorio;
    const doGrupo = atual.filter((x) => grupo.some((m) => m.id === x));
    let novo = atual;
    if (atual.includes(id)) novo = atual.filter((x) => x !== id);
    else if (doGrupo.length < limite) novo = [...atual, id];
    alterar({
      conjuracao: [...p.conjuracao.filter((c) => c.id !== entrada.id), { ...entrada, tradicao, repertorio: novo }],
    });
  };

  const nomeLista = regra.modelo === 'grimorio' ? 'grimório' : 'repertório';

  return (
    <div className="space-y-8">
      <Secao titulo={`Conjuração ${NOMES_TRADICOES[tradicao].toLowerCase()}`}>
        <div className="space-y-2 rounded-xl border border-borda bg-superficie p-4 text-sm shadow-cartao">
          {regra.modelo === 'lista' ? (
            <p>
              Você prepara diariamente <strong>{regra.preparaTruques} truques</strong> e{' '}
              <strong>{regra.preparaPrimeiro} magias de 1º nível</strong> dentre as magias comuns da lista{' '}
              {NOMES_TRADICOES[tradicao].toLowerCase()}. Não há escolha permanente na criação: a preparação é feita no
              painel de sessão.
            </p>
          ) : (
            <p>
              Seu {nomeLista} começa com <strong>{regra.truques} truques</strong> e{' '}
              <strong>{regra.primeiroNivel} magias de 1º nível</strong>
              {regra.escolaExtra && ' (ao menos uma da sua escola)'}.
              {regra.modelo === 'grimorio' &&
                ` A cada dia você prepara ${regra.preparaTruques} truques e ${regra.preparaPrimeiro} magias de 1º nível dele.`}
            </p>
          )}
          {concedidas.length > 0 && (
            <p>
              Concedidas pela linhagem (não contam no limite): <strong>{concedidas.map((m) => m.nome).join(', ')}</strong>.
            </p>
          )}
          {concessoes.magiaDeFocoInicial && (
            <p>
              Magia de foco inicial: <strong className="capitalize">{concessoes.magiaDeFocoInicial}</strong> (1 Ponto de Foco).
            </p>
          )}
        </div>
      </Secao>

      {regra.modelo !== 'lista' && (
        <>
          <ListaEscolha
            titulo="Truques"
            descricao={`Escolha ${regra.truques} truques ${NOMES_TRADICOES[tradicao].toLowerCase()}s comuns.`}
            opcoes={opcoesTruques}
            escolhidas={entrada.repertorio}
            limite={regra.truques}
            aoAlternar={(id) => alternar(id, regra.truques, opcoesTruques)}
          />
          <ListaEscolha
            titulo="Magias de 1º nível"
            descricao={`Escolha ${regra.primeiroNivel} magias de 1º nível comuns.`}
            opcoes={opcoesPrimeiro}
            escolhidas={entrada.repertorio}
            limite={regra.primeiroNivel}
            aoAlternar={(id) => alternar(id, regra.primeiroNivel, opcoesPrimeiro)}
          />
        </>
      )}
    </div>
  );
}
