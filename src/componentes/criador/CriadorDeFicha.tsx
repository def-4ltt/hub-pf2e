'use client';
import { rotaPersonagem } from '@/compendio/rotas';
import { Check, ChevronLeft, ChevronRight, RotateCcw, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useAssistente, type IdPasso } from '@/estado/assistente';
import { useHidratacao } from '@/estado/hidratacao';
import { usePersonagens } from '@/estado/personagens';
import type { Personagem } from '@/tipos/personagem';
import { PassoAncestralidade } from './PassoAncestralidade';
import { PassoAtributos } from './PassoAtributos';
import { PassoBiografia } from './PassoBiografia';
import { PassoClasse } from './PassoClasse';
import { PassoConceito } from './PassoConceito';
import { PassoEquipamento } from './PassoEquipamento';
import { PassoMagias } from './PassoMagias';
import { PassoPericias } from './PassoPericias';
import { PassoTalentos } from './PassoTalentos';
import { PassoRevisao } from './PassoRevisao';
import { ResumoPersonagem } from './ResumoPersonagem';
import { passosAplicaveis } from './passos';
import { Pendencias } from './ui';

export function CriadorDeFicha() {
  const router = useRouter();
  const pronto = useHidratacao((s) => s.pronto);
  const { rascunho, passoAtual, iniciar, alterar, irPara, descartar } = useAssistente();
  const adicionar = usePersonagens((s) => s.adicionar);
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pronto && !rascunho) iniciar();
  }, [pronto, rascunho, iniciar]);

  if (!pronto || !rascunho) return <p className="text-sm text-suave">Carregando…</p>;

  const passos = passosAplicaveis(rascunho);
  const indice = Math.max(0, passos.findIndex((d) => d.id === passoAtual));
  const passo = passos[indice];
  const pendencias = passo.validar(rascunho);

  const ir = (id: IdPasso) => {
    irPara(id);
    topo.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const salvar = () => {
    const agora = new Date().toISOString();
    const ficha: Personagem = { ...rascunho, criadoEm: agora, atualizadoEm: agora };
    adicionar(ficha);
    descartar();
    router.push(rotaPersonagem(ficha.id));
  };

  const recomecar = () => {
    if (confirm('Descartar este rascunho e começar de novo?')) {
      descartar();
      iniciar();
    }
  };

  const props = { p: rascunho, alterar };

  return (
    <div ref={topo} className="scroll-mt-20 space-y-6">
      <nav aria-label="Passos do criador" className="-mx-4 overflow-x-auto px-4">
        <ol className="flex min-w-max gap-1">
          {passos.map((d, i) => {
            const completo = !d.emBreve && d.validar(rascunho).length === 0;
            const atual = i === indice;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => ir(d.id)}
                  aria-current={atual ? 'step' : undefined}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                    atual
                      ? 'border-destaque bg-destaque text-destaque-texto'
                      : 'border-borda bg-superficie text-suave hover:border-destaque hover:text-texto'
                  }`}
                >
                  <span
                    aria-hidden
                    className={`flex size-5 items-center justify-center rounded-full text-xs font-bold ${
                      atual ? 'bg-white/25' : completo ? 'bg-destaque text-destaque-texto' : 'bg-superficie-alta'
                    }`}
                  >
                    {completo && !atual ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                  </span>
                  {d.titulo}
                  {d.emBreve && <span className="sr-only">(em construção)</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-6">
          {passo.id === 'conceito' && <PassoConceito {...props} />}
          {passo.id === 'ancestralidade' && <PassoAncestralidade {...props} />}
          {passo.id === 'biografia' && <PassoBiografia {...props} />}
          {passo.id === 'classe' && <PassoClasse {...props} />}
          {passo.id === 'atributos' && <PassoAtributos {...props} />}
          {passo.id === 'pericias' && <PassoPericias {...props} />}
          {passo.id === 'talentos' && <PassoTalentos {...props} />}
          {passo.id === 'magias' && <PassoMagias {...props} />}
          {passo.id === 'equipamento' && <PassoEquipamento {...props} />}
          {passo.id === 'revisao' && <PassoRevisao p={rascunho} pendencias={pendencias} />}

          {passo.id !== 'revisao' && <Pendencias itens={pendencias} />}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borda pt-4">
            <button
              type="button"
              onClick={recomecar}
              className="flex items-center gap-1.5 text-sm text-suave hover:text-destaque"
            >
              <RotateCcw aria-hidden className="size-4" /> Recomeçar
            </button>
            <div className="flex gap-2">
              {indice > 0 && (
                <button
                  type="button"
                  onClick={() => ir(passos[indice - 1].id)}
                  className="flex items-center gap-1 rounded-md border border-borda bg-superficie px-4 py-2 text-sm font-medium hover:border-destaque"
                >
                  <ChevronLeft aria-hidden className="size-4" /> Voltar
                </button>
              )}
              {passo.id === 'revisao' ? (
                <button
                  type="button"
                  onClick={salvar}
                  disabled={pendencias.length > 0}
                  className="flex items-center gap-1.5 rounded-md bg-destaque px-4 py-2 text-sm font-semibold text-destaque-texto hover:bg-destaque-escuro disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save aria-hidden className="size-4" /> Salvar personagem
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => ir(passos[indice + 1].id)}
                  className="flex items-center gap-1 rounded-md bg-destaque px-4 py-2 text-sm font-semibold text-destaque-texto hover:bg-destaque-escuro"
                >
                  Avançar <ChevronRight aria-hidden className="size-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <ResumoPersonagem p={rascunho} />
        </div>
      </div>
    </div>
  );
}
