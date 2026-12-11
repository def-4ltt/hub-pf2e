'use client';
// Progressão do personagem: uma aba por nível, todas editáveis a qualquer
// momento. O 1º nível reaproveita os passos do criador de ficha.
import { rotaPersonagem } from '@/compendio/rotas';
import { ArrowLeft, ArrowDown, ArrowUp, Check } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { buscarClasse } from '@/compendio/opcoes';
import { PassoAncestralidade } from '@/componentes/criador/PassoAncestralidade';
import { PassoAtributos } from '@/componentes/criador/PassoAtributos';
import { PassoBiografia } from '@/componentes/criador/PassoBiografia';
import { PassoClasse } from '@/componentes/criador/PassoClasse';
import { PassoPericias } from '@/componentes/criador/PassoPericias';
import { PassoTalentos } from '@/componentes/criador/PassoTalentos';
import { PASSOS } from '@/componentes/criador/passos';
import { usePersonagens } from '@/estado/personagens';
import { NIVEL_MAXIMO, pendenciasDeMagias, pendenciasDoNivel, reduzirPara } from '@/regras/progressao';
import type { Personagem } from '@/tipos/personagem';
import { pendenciasDeFormulas } from '@/regras/alquimia';
import { EditorFormulas } from './EditorFormulas';
import { EditorMagias } from './EditorMagias';
import { EditorNivel } from './EditorNivel';

const SUB_PASSOS_1 = [
  { id: 'ancestralidade', titulo: 'Ancestralidade', Componente: PassoAncestralidade },
  { id: 'biografia', titulo: 'Biografia', Componente: PassoBiografia },
  { id: 'classe', titulo: 'Classe', Componente: PassoClasse },
  { id: 'atributos', titulo: 'Atributos', Componente: PassoAtributos },
  { id: 'pericias', titulo: 'Perícias', Componente: PassoPericias },
  { id: 'talentos', titulo: 'Talentos', Componente: PassoTalentos },
] as const;

const pendencias1 = (p: Personagem) =>
  PASSOS.filter((d) => ['ancestralidade', 'biografia', 'classe', 'atributos', 'pericias', 'talentos'].includes(d.id)).flatMap((d) => d.validar(p));

function Aba({ ativa, ok, children, onClick }: { ativa: boolean; ok: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={ativa}
      onClick={onClick}
      className={`relative flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${
        ativa ? 'border-destaque bg-destaque text-destaque-texto' : 'border-borda bg-superficie text-suave hover:border-destaque hover:text-texto'
      }`}
    >
      {children}
      {ok ? (
        <Check aria-label="completo" className="size-3.5" />
      ) : (
        <span aria-label="com pendências" className={`size-2 rounded-full ${ativa ? 'bg-white' : 'bg-destaque'}`} />
      )}
    </button>
  );
}

export function PaginaProgressao({ p }: { p: Personagem }) {
  const atualizar = usePersonagens((s) => s.atualizar);
  const alterar = (alt: Partial<Personagem>) => atualizar(p.id, alt);
  const [aba, setAba] = useState<number | 'magias' | 'formulas'>(p.nivel);
  const [sub, setSub] = useState<(typeof SUB_PASSOS_1)[number]['id']>('ancestralidade');
  const conjurador = Boolean(buscarClasse(p.classeId)?.conjuracao);

  const subir = () => {
    if (p.nivel >= NIVEL_MAXIMO) return;
    alterar({ nivel: p.nivel + 1 });
    setAba(p.nivel + 1);
  };
  const descer = () => {
    if (p.nivel <= 1) return;
    if (!confirm(`Voltar para o ${p.nivel - 1}º nível? As escolhas do ${p.nivel}º nível serão descartadas.`)) return;
    alterar(reduzirPara(p, p.nivel - 1));
    setAba(p.nivel - 1);
  };

  const SubPasso = SUB_PASSOS_1.find((s) => s.id === sub)!.Componente;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={rotaPersonagem(p.id)} className="mb-1 inline-flex items-center gap-1 text-sm text-suave hover:text-destaque">
            <ArrowLeft aria-hidden className="size-4" /> Ficha
          </Link>
          <h1 className="font-titulo text-3xl font-bold">{p.nome} · Progressão</h1>
          <p className="text-sm text-suave">Nível atual: {p.nivel}. Todas as escolhas podem ser revistas a qualquer momento.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={descer}
            disabled={p.nivel <= 1}
            className="flex items-center gap-1.5 rounded-md border border-borda bg-superficie px-3 py-2 text-sm hover:border-destaque disabled:opacity-40"
          >
            <ArrowDown aria-hidden className="size-4" /> Reduzir nível
          </button>
          <button
            type="button"
            onClick={subir}
            disabled={p.nivel >= NIVEL_MAXIMO}
            className="flex items-center gap-1.5 rounded-md bg-destaque px-4 py-2 text-sm font-semibold text-destaque-texto hover:bg-destaque-escuro disabled:opacity-40"
          >
            <ArrowUp aria-hidden className="size-4" /> Subir para o {Math.min(NIVEL_MAXIMO, p.nivel + 1)}º nível
          </button>
        </div>
      </header>

      <nav aria-label="Níveis" className="-mx-4 overflow-x-auto px-4">
        <div role="tablist" className="flex min-w-max gap-1.5">
          {Array.from({ length: p.nivel }, (_, i) => i + 1).map((n) => (
            <Aba key={n} ativa={aba === n} ok={(n === 1 ? pendencias1(p) : pendenciasDoNivel(p, n)).length === 0} onClick={() => setAba(n)}>
              {n}º
            </Aba>
          ))}
          {p.classeId === 'alquimista' && (
            <Aba ativa={aba === 'formulas'} ok={pendenciasDeFormulas(p).length === 0} onClick={() => setAba('formulas')}>
              Fórmulas
            </Aba>
          )}
          {conjurador && (
            <Aba ativa={aba === 'magias'} ok={pendenciasDeMagias(p).length === 0} onClick={() => setAba('magias')}>
              Magias
            </Aba>
          )}
        </div>
      </nav>

      {aba === 1 && (
        <div className="space-y-6">
          <p className="rounded-lg border border-borda bg-superficie-alta p-3 text-sm">
            Escolhas do 1º nível. Trocar ancestralidade, classe ou biografia pode desfazer escolhas que dependiam delas.
          </p>
          <div role="tablist" className="flex flex-wrap gap-1.5">
            {SUB_PASSOS_1.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={sub === s.id}
                onClick={() => setSub(s.id)}
                className="rounded-md border border-borda px-3 py-1 text-sm aria-selected:border-destaque aria-selected:bg-destaque aria-selected:text-destaque-texto"
              >
                {s.titulo}
              </button>
            ))}
          </div>
          <SubPasso p={p} alterar={alterar} />
        </div>
      )}
      {typeof aba === 'number' && aba > 1 && aba <= p.nivel && <EditorNivel p={p} nivel={aba} alterar={alterar} />}
      {aba === 'magias' && <EditorMagias p={p} alterar={alterar} />}
      {aba === 'formulas' && <EditorFormulas p={p} alterar={alterar} />}
    </div>
  );
}
