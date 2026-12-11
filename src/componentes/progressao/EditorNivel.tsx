'use client';
// Escolhas de um nível (2º ao 20º): talentos, incrementos de perícia e
// melhorias de atributo, além do resumo do que o nível concede.
import { ChevronDown, Heart, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { buscarClasse } from '@/compendio/opcoes';
import { EscolhaDeEspaco } from '@/componentes/criador/PassoTalentos';
import { CartaoEscolha, Pendencias, Secao, SIGLAS } from '@/componentes/criador/ui';
import { TextoRegra } from '@/componentes/ui/TextoRegra';
import { calcularModificadores, calcularValores } from '@/regras/atributos';
import { PERICIAS, nomePericia } from '@/regras/pericias';
import { formatarBonus } from '@/regras/proficiencia';
import { escolhasDoNivel } from '@/regras/escolhasNivel';
import { aumentosDeProficiencia } from '@/regras/proficiencias';
import {
  concessoesDoNivel,
  grauMaximoNoNivel,
  grausAntesDoNivel,
  origemIncremento,
  pendenciasDoNivel,
} from '@/regras/progressao';
import { espacosDoNivel } from '@/regras/talentos';
import { ATRIBUTOS, NOMES_GRAUS, type Atributo, type GrauProficiencia } from '@/tipos/comum';
import type { Personagem } from '@/tipos/personagem';

interface Props {
  p: Personagem;
  nivel: number;
  alterar: (a: Partial<Personagem>) => void;
}

function Caracteristica({ nome, texto }: { nome: string; texto: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <li className="rounded-lg border border-borda bg-superficie">
      <button type="button" onClick={() => setAberta((a) => !a)} aria-expanded={aberta} className="flex w-full items-center gap-2 px-3 py-2 text-left font-semibold">
        <ChevronDown aria-hidden className={`size-4 text-suave transition-transform ${aberta ? 'rotate-180' : ''}`} />
        {nome}
      </button>
      {aberta && (
        <div className="border-t border-borda px-3 py-2 text-sm">
          <TextoRegra texto={texto} />
        </div>
      )}
    </li>
  );
}

function IncrementoPericia({ p, nivel, indice, alterar }: Props & { indice: number }) {
  const origem = origemIncremento(nivel, indice);
  const atual = p.proficiencias.find((x) => x.origem === origem);
  // Graus antes deste nível, mais os outros incrementos já feitos neste nível
  const antes = grausAntesDoNivel(p, nivel);
  for (const x of p.proficiencias) {
    if (x.origem.startsWith(`incremento-${nivel}-`) && x.origem !== origem) antes.set(x.chave, x.grau);
  }
  const maximo = grauMaximoNoNivel(nivel);
  // Só perícias já treinadas podem subir de grau; saberes treinados entram na lista
  const chaves = [...PERICIAS.map((d) => d.id), ...[...antes.keys()].filter((k) => k.startsWith('saber:'))];
  const elegiveis = chaves.filter((c) => {
    const g = antes.get(c) ?? 0;
    return g < maximo;
  });

  const escolher = (chave: string) => {
    const resto = p.proficiencias.filter((x) => x.origem !== origem);
    if (!chave) return alterar({ proficiencias: resto });
    const grau = Math.min(maximo, (antes.get(chave) ?? 0) + 1) as GrauProficiencia;
    alterar({ proficiencias: [...resto, { chave, grau, origem }] });
  };

  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">Incremento de perícia{indice > 0 ? ` ${indice + 1}` : ''}</span>
      <select
        value={atual?.chave ?? ''}
        onChange={(e) => escolher(e.target.value)}
        className="w-full rounded-md border border-borda bg-superficie px-3 py-2 text-sm focus:border-destaque focus:outline-none sm:w-80"
      >
        <option value="">Escolha uma perícia…</option>
        {elegiveis.map((c) => {
          const g = (antes.get(c) ?? 0) as GrauProficiencia;
          return (
            <option key={c} value={c}>
              {nomePericia(c)}: {NOMES_GRAUS[g]} → {NOMES_GRAUS[(g + 1) as GrauProficiencia]}
            </option>
          );
        })}
      </select>
      <span className="block text-xs text-suave">
        Neste nível o grau máximo é {NOMES_GRAUS[maximo].toLowerCase()}. Perícias destreinadas sobem para treinado.
      </span>
    </label>
  );
}

function MelhoriasAtributo({ p, nivel, alterar }: Props) {
  const marco = nivel as 5 | 10 | 15 | 20;
  const escolhidos = p.aumentos.porNivel[marco] ?? [];
  const valores = calcularValores(p.aumentos, nivel);
  const alternar = (a: Atributo) => {
    const lista = escolhidos.includes(a) ? escolhidos.filter((x) => x !== a) : escolhidos.length < 4 ? [...escolhidos, a] : escolhidos;
    alterar({ aumentos: { ...p.aumentos, porNivel: { ...p.aumentos.porNivel, [marco]: lista } } });
  };
  return (
    <Secao titulo="Melhorias de atributo" descricao="Quatro aumentos em atributos diferentes: +2, ou +1 se o valor já for 18 ou mais.">
      <div className="flex flex-wrap gap-2">
        {ATRIBUTOS.map((a) => {
          const ativo = escolhidos.includes(a);
          return (
            <button
              key={a}
              type="button"
              aria-pressed={ativo}
              disabled={!ativo && escolhidos.length >= 4}
              onClick={() => alternar(a)}
              className="min-w-20 rounded-md border border-borda px-3 py-2 text-sm font-bold text-suave hover:border-destaque disabled:opacity-40 aria-pressed:border-destaque aria-pressed:bg-destaque aria-pressed:text-destaque-texto"
            >
              {SIGLAS[a]} <span className="font-normal">{valores[a]}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-suave">{escolhidos.length}/4 escolhidos · valores já incluem este nível.</p>
    </Secao>
  );
}

export function EditorNivel({ p, nivel, alterar }: Props) {
  const classe = buscarClasse(p.classeId);
  const { incrementosPericia, melhoriasAtributo, caracteristicas } = concessoesDoNivel(p, nivel);
  const espacos = espacosDoNivel(p, nivel);
  const aumentos = aumentosDeProficiencia(p).filter((a) => a.nivel === nivel);
  const mods = calcularModificadores(calcularValores(p.aumentos, nivel));
  const pv = (classe?.pvPorNivel ?? 0) + mods.con;
  const pendencias = pendenciasDoNivel(p, nivel);

  return (
    <div className="space-y-8">
      <Pendencias itens={pendencias} />

      <div className="flex flex-wrap gap-3 text-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-borda bg-superficie px-3 py-1 shadow-cartao">
          <Heart aria-hidden className="size-4 text-destaque" /> +{pv} PV ({classe?.pvPorNivel} + CON {formatarBonus(mods.con)})
        </span>
        {aumentos.map((a, i) => (
          <span key={i} className="inline-flex items-center gap-1.5 rounded-full border border-borda bg-superficie px-3 py-1 shadow-cartao">
            <TrendingUp aria-hidden className="size-4 text-destaque" /> {a.alvo.replace(/^sua /, '')}: {NOMES_GRAUS[a.grau]}
          </span>
        ))}
      </div>

      {caracteristicas.length > 0 && (
        <Secao titulo="Características de classe">
          <ul className="space-y-2">
            {caracteristicas.map((c) => (
              <Caracteristica key={c.id} nome={c.nome} texto={c.texto} />
            ))}
          </ul>
        </Secao>
      )}

      {escolhasDoNivel(p, nivel).map((e) => (
        <Secao key={e.id} titulo={e.titulo} descricao={e.descricao}>
          <div role="radiogroup" aria-label={e.titulo} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {e.opcoes.map((o) => (
              <CartaoEscolha
                key={o.id}
                titulo={o.nome}
                subtitulo={o.descricao}
                selecionado={p.escolhasNivel?.[e.id] === o.id}
                aoSelecionar={() => alterar({ escolhasNivel: { ...p.escolhasNivel, [e.id]: o.id } })}
              />
            ))}
          </div>
        </Secao>
      ))}

      {espacos.map((e) => (
        <EscolhaDeEspaco key={e.id} espaco={e} p={p} alterar={alterar} />
      ))}

      {incrementosPericia > 0 && (
        <Secao titulo="Incrementos de perícia">
          <div className="space-y-4">
            {Array.from({ length: incrementosPericia }, (_, i) => (
              <IncrementoPericia key={i} p={p} nivel={nivel} indice={i} alterar={alterar} />
            ))}
          </div>
        </Secao>
      )}

      {melhoriasAtributo && <MelhoriasAtributo p={p} nivel={nivel} alterar={alterar} />}
    </div>
  );
}
