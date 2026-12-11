'use client';
import { useMemo, useState } from 'react';
import { TALENTOS } from '@/compendio/talentos';
import { normalizarBusca } from '@/compendio/rotulos';
import { CampoBusca } from '@/componentes/compendio/Filtros';
import { CustoAcaoVisual } from '@/componentes/ui/IconeAcao';
import { TextoInline, TextoRegra } from '@/componentes/ui/TextoRegra';
import {
  espacosDoPrimeiroNivel,
  talentosConcedidos,
  verificarPreRequisitos,
  type EspacoTalento,
} from '@/regras/talentos';
import { opcoesDoTalento } from '@/regras/foco';
import type { Talento } from '@/tipos/talento';
import { CartaoEscolha, Secao, type PropsPasso } from './ui';

function DetalhesTalento({ t }: { t: Talento }) {
  return (
    <div className="space-y-2">
      {t.preRequisitos.length > 0 && (
        <p>
          <strong>Pré-requisitos</strong> <TextoInline texto={t.preRequisitos.join('; ')} />
        </p>
      )}
      {t.frequencia && (
        <p>
          <strong>Frequência</strong> {t.frequencia}
        </p>
      )}
      {t.acionamento && (
        <p>
          <strong>Acionamento</strong> <TextoInline texto={t.acionamento} />
        </p>
      )}
      {t.requisitos && (
        <p>
          <strong>Requerimentos</strong> <TextoInline texto={t.requisitos} />
        </p>
      )}
      <TextoRegra texto={t.descricao} />
      {t.especial && (
        <p>
          <strong>Especial</strong> <TextoInline texto={t.especial} />
        </p>
      )}
    </div>
  );
}

export function EscolhaDeEspaco({ espaco, p, alterar }: { espaco: EspacoTalento } & PropsPasso) {
  const [busca, setBusca] = useState('');
  const escolhido = p.talentos.find((x) => x.espaco === espaco.id)?.talentoId;
  const opcoes = useMemo(() => {
    const termos = normalizarBusca(busca).split(/\s+/).filter(Boolean);
    return TALENTOS.filter(espaco.aceita)
      .filter((t) => termos.every((termo) => normalizarBusca(`${t.nome} ${t.tracos.join(' ')}`).includes(termo)))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [busca, espaco]);

  const escolher = (id: string) =>
    alterar({ talentos: [...p.talentos.filter((x) => x.espaco !== espaco.id), { espaco: espaco.id, talentoId: id }] });

  return (
    <Secao titulo={espaco.rotulo} descricao={espaco.descricao}>
      {opcoes.length > 8 && <CampoBusca valor={busca} aoMudar={setBusca} rotulo="Buscar talento" />}
      <div role="radiogroup" aria-label={espaco.rotulo} className="grid gap-2 md:grid-cols-2">
        {opcoes.map((t) => {
          const pre = verificarPreRequisitos(t, p, espaco.id);
          // Um talento não pode ocupar dois espaços
          const emOutroEspaco = p.talentos.some((x) => x.talentoId === t.id && x.espaco !== espaco.id);
          return (
            <CartaoEscolha
              key={t.id}
              titulo={t.nome}
              subtitulo={
                <>
                  {t.custo && (
                    <>
                      <CustoAcaoVisual custo={t.custo} />{' '}
                    </>
                  )}
                  {t.tracos.join(', ')}
                </>
              }
              aviso={
                emOutroEspaco
                  ? 'Já escolhido em outro espaço'
                  : !pre.atende
                    ? `Requer: ${pre.faltando.join(', ')}`
                    : pre.conferir.length
                      ? `Confira: ${pre.conferir.join('; ').replace(/\*/g, '')}`
                      : undefined
              }
              desabilitado={!pre.atende || emOutroEspaco}
              selecionado={escolhido === t.id}
              aoSelecionar={() => escolher(t.id)}
              detalhes={<DetalhesTalento t={t} />}
            />
          );
        })}
      </div>
      {opcoes.length === 0 && <p className="text-sm text-suave">Nenhum talento disponível.</p>}
      <EscolhaDoTalento espaco={espaco.id} p={p} alterar={alterar} />
    </Secao>
  );
}

/** Talentos de domínio ou que citam várias magias de foco: qual magia o personagem recebe. */
function EscolhaDoTalento({ espaco, p, alterar }: { espaco: string } & PropsPasso) {
  const escolhido = p.talentos.find((x) => x.espaco === espaco);
  const talento = escolhido && TALENTOS.find((t) => t.id === escolhido.talentoId);
  const opcoes = talento && opcoesDoTalento(p, talento);
  if (!escolhido || !talento || !opcoes) return null;
  const mudar = (escolha: string) =>
    alterar({ talentos: p.talentos.map((x) => (x.espaco === espaco ? { ...x, escolha: escolha || undefined } : x)) });
  return (
    <label className="block space-y-1.5 rounded-lg border border-destaque/40 bg-superficie p-3">
      <span className="text-sm font-medium">{talento.nome}: escolha {/omínio/.test(talento.nome) ? 'o domínio' : 'a magia'}</span>
      <select
        value={escolhido.escolha ?? ''}
        onChange={(e) => mudar(e.target.value)}
        className="w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm capitalize focus:border-destaque focus:outline-none sm:w-80"
      >
        <option value="">{opcoes.length ? 'Escolha…' : 'Escolha a divindade (ou o domínio inicial) antes'}</option>
        {opcoes.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nome}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PassoTalentos({ p, alterar }: PropsPasso) {
  const espacos = espacosDoPrimeiroNivel(p);
  const concedidos = talentosConcedidos(p);

  return (
    <div className="space-y-8">
      {concedidos.length > 0 && (
        <Secao titulo="Talentos concedidos" descricao="Vêm automaticamente da biografia e da subclasse.">
          <ul className="flex flex-wrap gap-2">
            {concedidos.map((c) => (
              <li key={`${c.nome}-${c.origem}`} className="rounded-full border border-borda bg-superficie px-3 py-1 text-sm shadow-cartao">
                <strong>{c.nome}</strong> <span className="text-xs text-suave">· {c.origem}</span>
              </li>
            ))}
          </ul>
        </Secao>
      )}
      {espacos.length === 0 && (
        <p className="text-sm text-suave">Escolha ancestralidade e classe para ver os espaços de talento.</p>
      )}
      {espacos.map((e) => (
        <EscolhaDeEspaco key={e.id} espaco={e} p={p} alterar={alterar} />
      ))}
    </div>
  );
}
