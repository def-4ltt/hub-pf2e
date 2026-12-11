'use client';
import { rotaPersonagem } from '@/compendio/rotas';
import { FilePlus2, Upload } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { buscarAncestralidade, buscarClasse, buscarHeranca } from '@/compendio/opcoes';
import { Cabecalho } from '@/componentes/ui/Cabecalho';
import { useAssistente } from '@/estado/assistente';
import { lerArquivoPersonagem } from '@/estado/arquivos';
import { useHidratacao } from '@/estado/hidratacao';
import { listarPersonagens, usePersonagens } from '@/estado/personagens';

export default function PaginaInicial() {
  const pronto = useHidratacao((s) => s.pronto);
  const personagens = usePersonagens((s) => s.personagens);
  const importar = usePersonagens((s) => s.importar);
  const rascunho = useAssistente((s) => s.rascunho);
  const entrada = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const lista = listarPersonagens(personagens);

  const aoEscolherArquivo = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    try {
      importar(await lerArquivoPersonagem(arquivo));
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível ler o arquivo.');
    } finally {
      if (entrada.current) entrada.current.value = '';
    }
  };

  return (
    <>
      <Cabecalho
        titulo="Personagens"
        subtitulo="Fichas salvas neste navegador"
        acoes={
          <>
            <input ref={entrada} type="file" accept="application/json,.json" className="hidden" onChange={(e) => aoEscolherArquivo(e.target.files?.[0])} />
            <button
              type="button"
              onClick={() => entrada.current?.click()}
              className="flex items-center gap-1.5 rounded-md border border-borda bg-superficie px-3 py-2 text-sm hover:border-destaque"
            >
              <Upload aria-hidden className="size-4" /> Importar
            </button>
            <Link
              href="/personagens/novo"
              className="flex items-center gap-1.5 rounded-md bg-destaque px-4 py-2 text-sm font-semibold text-destaque-texto hover:bg-destaque-escuro"
            >
              <FilePlus2 aria-hidden className="size-4" />
              {rascunho ? 'Continuar rascunho' : 'Novo personagem'}
            </Link>
          </>
        }
      />

      {erro && <p role="alert" className="mb-4 rounded-lg border border-destaque/40 bg-destaque/5 p-3 text-sm">{erro}</p>}

      {!pronto ? null : lista.length === 0 ? (
        <div className="rounded-xl border border-dashed border-borda p-10 text-center">
          <p className="text-suave">Nenhuma ficha ainda.</p>
          <Link href="/personagens/novo" className="mt-3 inline-block text-sm text-destaque hover:underline">
            Criar o primeiro personagem
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((p) => {
            const origem = buscarHeranca(p.herancaId)?.nome ?? buscarAncestralidade(p.ancestralidadeId)?.nome;
            const classe = buscarClasse(p.classeId)?.nome;
            return (
              <li key={p.id}>
                <Link
                  href={rotaPersonagem(p.id)}
                  className="block rounded-xl border border-borda bg-superficie p-4 shadow-cartao transition-shadow hover:shadow-cartao-destaque"
                >
                  <p className="font-titulo text-lg font-bold">{p.nome || 'Sem nome'}</p>
                  <p className="mt-1 text-sm text-suave">
                    {[origem, classe].filter(Boolean).join(' · ')} · Nível {p.nivel}
                  </p>
                  {p.jogador && <p className="text-xs text-suave">Jogador: {p.jogador}</p>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
