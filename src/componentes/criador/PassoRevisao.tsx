'use client';
import { MAGIAS } from '@/compendio/magias';
import { buscarAncestralidade, buscarBiografia, buscarClasse, buscarHeranca, escolhasDeClasse } from '@/compendio/opcoes';
import { TALENTOS } from '@/compendio/talentos';
import { PERICIAS_POR_ID, nomePericia } from '@/regras/pericias';
import { talentosConcedidos } from '@/regras/talentos';
import { grausDePericia } from '@/regras/treinamento';
import type { Personagem } from '@/tipos/personagem';
import { magiasConcedidasIniciais } from './PassoMagias';
import { Dado, Pendencias, Secao } from './ui';

export function PassoRevisao({ p, pendencias }: { p: Personagem; pendencias: string[] }) {
  const ancestralidade = buscarAncestralidade(p.ancestralidadeId);
  const heranca = buscarHeranca(p.herancaId);
  const biografia = buscarBiografia(p.biografiaId);
  const classe = buscarClasse(p.classeId);

  const subclasses = classe
    ? escolhasDeClasse(classe).map((c) => ({
        nome: c.nome,
        escolha: c.opcoes!.find((o) => o.id === p.escolhasClasse[c.id])?.nome ?? '—',
      }))
    : [];

  const periciaBiografia = p.escolhasBiografia.pericia ? PERICIAS_POR_ID[p.escolhasBiografia.pericia]?.nome : null;
  const pericias = [...grausDePericia(p).keys()].map(nomePericia).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const talentos = [
    ...p.talentos.map((t) => TALENTOS.find((x) => x.id === t.talentoId)?.nome ?? t.talentoId),
    ...talentosConcedidos(p).map((c) => c.nome),
  ];
  const magias = [
    ...(p.conjuracao.find((c) => c.id === p.classeId)?.repertorio ?? []).map((id) => MAGIAS.find((m) => m.id === id)?.nome ?? id),
    ...magiasConcedidasIniciais(p).map((m) => m.nome),
  ];

  return (
    <Secao titulo="Revisão" descricao="Confira as escolhas antes de salvar. Você pode voltar a qualquer passo pelo menu acima.">
      <Pendencias itens={pendencias} />
      <div className="rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <Dado rotulo="Nome">{p.nome || '—'}</Dado>
          <Dado rotulo="Jogador">{p.jogador || '—'}</Dado>
          <Dado rotulo="Ancestralidade">
            {ancestralidade ? `${ancestralidade.nome}${heranca ? ` (${heranca.nome})` : ''}` : '—'}
          </Dado>
          <Dado rotulo="Biografia">
            {biografia?.nome ?? '—'}
            {(periciaBiografia || p.escolhasBiografia.saber) && (
              <span className="block text-xs text-suave">
                {[periciaBiografia, p.escolhasBiografia.saber].filter(Boolean).join(' · ')}
              </span>
            )}
          </Dado>
          <Dado rotulo="Classe">{classe?.nome ?? '—'}</Dado>
          {subclasses.map((s) => (
            <Dado key={s.nome} rotulo={s.nome}>
              {s.escolha}
            </Dado>
          ))}
          <div className="sm:col-span-2">
            <Dado rotulo="Perícias treinadas">{pericias.join(', ') || '—'}</Dado>
          </div>
          <div className="sm:col-span-2">
            <Dado rotulo="Talentos">{talentos.join(', ') || '—'}</Dado>
          </div>
          {magias.length > 0 && (
            <div className="sm:col-span-2">
              <Dado rotulo="Magias">{magias.join(', ')}</Dado>
            </div>
          )}
          <div className="sm:col-span-2">
            <Dado rotulo="Equipamento">
              {[
                ...(p.armas ?? []).map((a) => a.nome),
                p.armadura?.nome,
                p.escudo?.nome,
                ...p.inventario.map((i) => `${i.quantidade > 1 ? `${i.quantidade}× ` : ''}${i.nome}`),
              ]
                .filter(Boolean)
                .join(', ') || '—'}
            </Dado>
          </div>
        </dl>
      </div>
    </Secao>
  );
}
