'use client';
import { Heart, Shield } from 'lucide-react';
import {
  NOMES_TENDENCIAS,
  buscarAncestralidade,
  buscarBiografia,
  buscarClasse,
  buscarHeranca,
} from '@/compendio/opcoes';
import { calcularFicha } from '@/regras/ficha';
import { formatarBonus } from '@/regras/proficiencia';
import { ATRIBUTOS, NOMES_GRAUS } from '@/tipos/comum';
import type { Personagem } from '@/tipos/personagem';
import { Dado, SIGLAS } from './ui';

const SIGLAS_GRAU = ['D', 'T', 'E', 'M', 'L'];

/** Resumo calculado ao vivo a partir das escolhas. */
export function ResumoPersonagem({ p }: { p: Personagem }) {
  const ficha = calcularFicha(p);
  const ancestralidade = buscarAncestralidade(p.ancestralidadeId);
  const heranca = buscarHeranca(p.herancaId);
  const biografia = buscarBiografia(p.biografiaId);
  const classe = buscarClasse(p.classeId);

  return (
    <aside aria-label="Resumo do personagem" className="space-y-4 rounded-xl border border-borda bg-superficie p-4 shadow-cartao">
      <div>
        <p className="font-titulo text-xl font-bold">{p.nome || 'Sem nome'}</p>
        <p className="text-sm text-suave">
          {[heranca?.nome ?? ancestralidade?.nome, biografia?.nome, classe?.nome].filter(Boolean).join(' · ') ||
            'Escolhas em andamento'}
          {' · '}Nível {p.nivel}
        </p>
        {p.tendencia && <p className="text-xs text-suave">{NOMES_TENDENCIAS[p.tendencia]}</p>}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {ATRIBUTOS.map((a) => (
          <div key={a} className="rounded-lg border border-borda bg-superficie-alta px-2 py-1.5 text-center">
            <p className="text-[0.65rem] font-bold tracking-widest text-suave">{SIGLAS[a]}</p>
            <p className="font-titulo text-lg font-bold leading-tight">{formatarBonus(ficha.modificadores[a])}</p>
            <p className="text-[0.7rem] text-suave">{ficha.valores[a]}</p>
          </div>
        ))}
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <Dado rotulo="Pontos de Vida">
          <span className="inline-flex items-center gap-1">
            <Heart aria-hidden className="size-3.5 text-destaque" />
            {ficha.pvMaximo ?? '—'}
          </span>
        </Dado>
        <Dado rotulo="CD de Classe">
          <span className="inline-flex items-center gap-1">
            <Shield aria-hidden className="size-3.5 text-destaque" />
            {ficha.cdClasse ?? '—'}
          </span>
        </Dado>
        {ficha.percepcao && (
          <Dado rotulo="Percepção">
            {formatarBonus(ficha.percepcao.total)}{' '}
            <abbr title={NOMES_GRAUS[ficha.percepcao.grau]} className="text-xs text-suave no-underline">
              {SIGLAS_GRAU[ficha.percepcao.grau]}
            </abbr>
          </Dado>
        )}
        {ancestralidade && (
          <Dado rotulo="Deslocamento">{String(ancestralidade.deslocamento).replace('.', ',')} m</Dado>
        )}
      </dl>

      {ficha.salvamentos && (
        <dl className="grid grid-cols-3 gap-2 border-t border-borda pt-3 text-sm">
          {(
            [
              ['Fortitude', ficha.salvamentos.fortitude],
              ['Reflexos', ficha.salvamentos.reflexos],
              ['Vontade', ficha.salvamentos.vontade],
            ] as const
          ).map(([nome, t]) => (
            <Dado key={nome} rotulo={nome}>
              {formatarBonus(t.total)}{' '}
              <abbr title={NOMES_GRAUS[t.grau]} className="text-xs text-suave no-underline">
                {SIGLAS_GRAU[t.grau]}
              </abbr>
            </Dado>
          ))}
        </dl>
      )}
    </aside>
  );
}
