'use client';
// Repertório (bardo, feiticeiro) ou grimório (mago) no nível atual.
import { MAGIAS } from '@/compendio/magias';
import { NOMES_TRADICOES } from '@/compendio/rotulos';
import { ListaEscolha, magiasConcedidasIniciais } from '@/componentes/criador/PassoMagias';
import { Pendencias, Secao } from '@/componentes/criador/ui';
import { conjuracaoInicial } from '@/regras/conjuracao';
import { metaDeMagias, pendenciasDeMagias } from '@/regras/progressao';
import type { Magia } from '@/tipos/magia';
import type { ConjuracaoPersonagem, Personagem } from '@/tipos/personagem';

export function EditorMagias({ p, alterar }: { p: Personagem; alterar: (a: Partial<Personagem>) => void }) {
  const regra = conjuracaoInicial(p);
  const meta = metaDeMagias(p);
  if (!regra || !meta || !regra.tradicao) return <p className="text-sm text-suave">Este personagem não tem repertório para gerenciar.</p>;
  const tradicao = regra.tradicao;

  if (meta.modelo === 'lista') {
    return (
      <Secao titulo="Magias preparadas">
        <p className="text-sm text-suave">
          Conjuradores como clérigo e druida preparam magias diariamente da lista {NOMES_TRADICOES[tradicao].toLowerCase()} inteira, até o{' '}
          {meta.maiorNivel}º nível. A preparação é feita no painel de sessão.
        </p>
      </Secao>
    );
  }

  const entrada: ConjuracaoPersonagem = p.conjuracao.find((c) => c.id === p.classeId) ?? {
    id: p.classeId!,
    tradicao,
    tipo: meta.modelo === 'repertorio' ? 'espontanea' : 'preparada',
    repertorio: [],
  };
  const concedidas = magiasConcedidasIniciais(p);
  const comuns = (f: (m: Magia) => boolean) =>
    MAGIAS.filter((m) => m.raridade === 'comum' && m.tradicoes.includes(tradicao) && !concedidas.includes(m) && f(m)).sort(
      (a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, 'pt-BR'),
    );

  const alternar = (id: string, limite: number, grupo: Magia[]) => {
    const doGrupo = entrada.repertorio.filter((x) => grupo.some((m) => m.id === x));
    let novo = entrada.repertorio;
    if (novo.includes(id)) novo = novo.filter((x) => x !== id);
    else if (doGrupo.length < limite) novo = [...novo, id];
    alterar({ conjuracao: [...p.conjuracao.filter((c) => c.id !== entrada.id), { ...entrada, tradicao, repertorio: novo }] });
  };

  const truques = comuns((m) => m.categoria === 'truque');
  return (
    <div className="space-y-8">
      <Pendencias itens={pendenciasDeMagias(p)} />
      <ListaEscolha
        titulo="Truques"
        descricao={`${meta.truques} truques ${NOMES_TRADICOES[tradicao].toLowerCase()}s.`}
        opcoes={truques}
        escolhidas={entrada.repertorio}
        limite={meta.truques}
        aoAlternar={(id) => alternar(id, meta.truques, truques)}
      />
      {meta.modelo === 'grimorio' ? (
        (() => {
          const magias = comuns((m) => m.categoria === 'magia' && m.nivel <= meta.maiorNivel);
          return (
            <ListaEscolha
              titulo="Grimório"
              descricao={`${meta.totalGrimorio} magias de até ${meta.maiorNivel}º nível (5 no 1º nível + 2 por nível${regra.escolaExtra ? ' + 1 da escola por nível de magia' : ''}).`}
              opcoes={magias}
              escolhidas={entrada.repertorio}
              limite={meta.totalGrimorio!}
              aoAlternar={(id) => alternar(id, meta.totalGrimorio!, magias)}
            />
          );
        })()
      ) : (
        Object.entries(meta.porNivel).map(([nivel, quantidade]) => {
          const magias = comuns((m) => m.categoria === 'magia' && m.nivel === Number(nivel));
          return (
            <ListaEscolha
              key={nivel}
              titulo={`Repertório de ${nivel}º nível`}
              descricao={
                nivel === '10'
                  ? 'Duas magias comuns de 10º nível para o único espaço de 10º nível.'
                  : `Uma magia por espaço: ${quantidade} de ${nivel}º nível${concedidas.some((m) => m.nivel === Number(nivel) && m.categoria === 'magia') ? ' (fora a da linhagem)' : ''}.`
              }
              opcoes={magias}
              escolhidas={entrada.repertorio}
              limite={quantidade}
              aoAlternar={(id) => alternar(id, quantidade, magias)}
            />
          );
        })
      )}
      {meta.modelo === 'repertorio' && p.nivel >= 3 && <Emblematicas p={p} entrada={entrada} alterar={alterar} />}
    </div>
  );
}

/** Magias Emblemáticas (3º nível): uma por nível de magia, elevada livremente. */
function Emblematicas({ p, entrada, alterar }: { p: Personagem; entrada: ConjuracaoPersonagem; alterar: (a: Partial<Personagem>) => void }) {
  const meta = metaDeMagias(p)!;
  const conhecidas = [...magiasConcedidasIniciais(p), ...entrada.repertorio.flatMap((id) => MAGIAS.filter((m) => m.id === id))];
  const emblematicas = entrada.emblematicas ?? [];
  const escolher = (nivel: number, id: string) => {
    const resto = emblematicas.filter((x) => MAGIAS.find((m) => m.id === x)?.nivel !== nivel);
    const novo = id ? [...resto, id] : resto;
    alterar({ conjuracao: [...p.conjuracao.filter((c) => c.id !== entrada.id), { ...entrada, emblematicas: novo }] });
  };
  const niveis = Object.keys(meta.porNivel).map(Number).filter((n) => n <= 9);
  return (
    <Secao titulo="Magias emblemáticas" descricao="Uma por nível de magia: você pode elevá-la livremente sem aprender as versões mais altas.">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {niveis.map((n) => {
          const opcoes = conhecidas.filter((m) => m.categoria === 'magia' && m.nivel === n);
          const atual = emblematicas.find((id) => opcoes.some((m) => m.id === id)) ?? '';
          return (
            <label key={n} className="block space-y-1">
              <span className="text-sm font-medium">{n}º nível</span>
              <select
                value={atual}
                onChange={(e) => escolher(n, e.target.value)}
                className="w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none"
              >
                <option value="">{opcoes.length ? 'Escolha…' : 'Nenhuma magia conhecida'}</option>
                {opcoes.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
      </div>
    </Secao>
  );
}
