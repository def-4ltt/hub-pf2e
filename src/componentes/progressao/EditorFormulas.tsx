'use client';
// Livro de fórmulas do alquimista: itens alquímicos comuns até o nível do personagem.
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Pendencias, Secao } from '@/componentes/criador/ui';
import { OPCOES_TESOURO, SeletorTesouro, type OpcaoTesouro } from '@/componentes/equipamento/SeletorTesouro';
import { formulasEsperadas, pendenciasDeFormulas, reagentesInfundidos } from '@/regras/alquimia';
import type { Personagem } from '@/tipos/personagem';

export function EditorFormulas({ p, alterar }: { p: Personagem; alterar: (a: Partial<Personagem>) => void }) {
  const [aberto, setAberto] = useState(false);
  const formulas = p.formulas ?? [];
  const conhecidas = formulas.map((c) => OPCOES_TESOURO.find((o) => o.chave === c)).filter((o): o is OpcaoTesouro => Boolean(o));
  const elegivel = (o: OpcaoTesouro) =>
    o.item.categoria === 'alquimico' && o.item.raridade === 'comum' && o.nivel <= p.nivel && !formulas.includes(o.chave);

  return (
    <div className="space-y-6">
      <Pendencias itens={pendenciasDeFormulas(p)} />
      <Secao
        titulo="Livro de fórmulas"
        descricao={`${formulasEsperadas(p)} fórmulas no ${p.nivel}º nível: no 1º, 4 de Manufatura Alquímica, 2 do livro e 2 do campo de pesquisa (todas comuns de 1º nível); depois, 2 por nível, de qualquer nível que você consiga criar.`}
      >
        <p className="text-sm">
          <strong>Reagentes infundidos por dia:</strong> {reagentesInfundidos(p)} (nível + INT) · itens de alquimia avançada de até {p.nivel}º nível.
        </p>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {conhecidas
            .sort((a, b) => a.nivel - b.nivel || a.nome.localeCompare(b.nome, 'pt-BR'))
            .map((o) => (
              <li key={o.chave} className="flex items-center gap-2 rounded-lg border border-borda bg-superficie px-3 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">{o.nome}</span> <span className="text-xs text-suave">nível {o.nivel}</span>
                </span>
                <button
                  type="button"
                  onClick={() => alterar({ formulas: formulas.filter((c) => c !== o.chave) })}
                  aria-label={`Remover fórmula ${o.nome}`}
                  className="text-suave hover:text-destaque"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          {conhecidas.length === 0 && <li className="text-sm text-suave">Nenhuma fórmula ainda.</li>}
        </ul>
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="flex items-center gap-1 rounded-md bg-destaque px-3 py-1.5 text-sm font-semibold text-destaque-texto hover:bg-destaque-escuro"
        >
          <Plus aria-hidden className="size-4" /> Adicionar fórmula
        </button>
      </Secao>
      <SeletorTesouro
        titulo="Fórmulas alquímicas"
        aberto={aberto}
        aoFechar={() => setAberto(false)}
        filtro={elegivel}
        aoEscolher={(o) => alterar({ formulas: [...formulas, o.chave] })}
      />
    </div>
  );
}
