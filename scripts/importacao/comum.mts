// Utilidades compartilhadas pelos importadores.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { CustoAcao, Livro, Raridade } from '../../src/tipos/comum.ts';

export const RAIZ = path.resolve(import.meta.dirname, '../..');
export const PASTA_MATERIAL = path.resolve(RAIZ, '../Material');
export const PASTA_DADOS = path.join(RAIZ, 'src/dados');
export const PASTA_CORRECOES = path.join(import.meta.dirname, 'correcoes');

export interface LivroFonte {
  sigla: Livro;
  arquivo: string;
  /** página impressa = página do PDF − deslocamento */
  deslocamento: number;
}

export const LIVROS: Record<'LB' | 'B1' | 'B2', LivroFonte> = {
  LB: { sigla: 'LB', arquivo: 'Outros/PF2-2a-versao-484lqi_317018_1753641161.pdf', deslocamento: 1 },
  B1: { sigla: 'B1', arquivo: 'Outros/Bestiario-1-compressed-epybol_317046_1753711007.pdf', deslocamento: 1 },
  B2: { sigla: 'B2', arquivo: 'Outros/Bestiario-2-Web_317046_1753711013.pdf', deslocamento: 1 },
};

export function caminhoLivro(livro: LivroFonte): string {
  return path.join(PASTA_MATERIAL, livro.arquivo);
}

export function slug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Erros de digitação dos livros e variações de grafia
const TRACOS_CORRIGIDOS: Record<string, string> = {
  conjuraçåo: 'conjuração',
  incapacitaçao: 'incapacitação',
  concetração: 'concentração',
  ofaltivo: 'olfativo',
  arcano: 'arcana',
};
const TRACOS_COMPOSTOS = ['truque mágico'];

/**
 * "MENTAL" → ["mental"]. Às vezes o PDF junta vários traços num só trecho
 * ("AUDITIVO ENCANTAMENTO"), então separa por espaço preservando os compostos.
 */
export function normalizarTracos(brutos: string[]): string[] {
  const resultado: string[] = [];
  for (const bruto of brutos) {
    let texto = bruto.trim().toLocaleLowerCase('pt-BR');
    for (const composto of TRACOS_COMPOSTOS) {
      if (texto.includes(composto)) {
        resultado.push(composto);
        texto = texto.replace(composto, ' ');
      }
    }
    for (const parte of texto.split(/\s+/).filter(Boolean)) resultado.push(TRACOS_CORRIGIDOS[parte] ?? parte);
  }
  return [...new Set(resultado)];
}

const RARIDADES: Record<string, Raridade> = { incomum: 'incomum', raro: 'raro', único: 'unico' };

/** Separa a raridade dos demais traços. */
export function separarRaridade(tracos: string[]): { raridade: Raridade; tracos: string[] } {
  const raridade = tracos.map((t) => RARIDADES[t]).find(Boolean) ?? 'comum';
  return { raridade, tracos: tracos.filter((t) => !RARIDADES[t]) };
}

/** Interpreta "[2]", "[1] a [3]", "[R]", "10 minutos" no início do texto. */
export function lerCusto(texto: string): { custo: CustoAcao | undefined; resto: string } {
  const faixa = texto.match(/^\[([123])\]\s*(?:a|ou)\s*\[([123])\]\s*/);
  if (faixa) {
    return {
      custo: { tipo: 'acoes', min: Number(faixa[1]) as 1 | 2 | 3, max: Number(faixa[2]) as 1 | 2 | 3 },
      resto: texto.slice(faixa[0].length),
    };
  }
  const icone = texto.match(/^\[([123LR])\]\s*/);
  if (icone) {
    const c = icone[1];
    const custo: CustoAcao =
      c === 'L' ? { tipo: 'livre' } : c === 'R' ? { tipo: 'reacao' } : { tipo: 'acoes', min: Number(c) as 1 | 2 | 3 };
    return { custo, resto: texto.slice(icone[0].length) };
  }
  const tempo = texto.match(/^(\d+\s+(?:minutos?|horas?|dias?|rodadas?))\s*/i);
  if (tempo) return { custo: { tipo: 'tempo', texto: tempo[1] }, resto: texto.slice(tempo[0].length) };
  return { custo: undefined, resto: texto };
}

/**
 * Correções manuais: correcoes/<arquivo>.json no formato { "<id>": { ...campos } }.
 * Aplicadas por cima do resultado do parser, campo a campo.
 */
export async function aplicarCorrecoes<T extends { id: string }>(arquivo: string, itens: T[]): Promise<T[]> {
  const caminho = path.join(PASTA_CORRECOES, arquivo);
  if (!existsSync(caminho)) return itens;
  const correcoes = JSON.parse(await readFile(caminho, 'utf8')) as Record<string, Partial<T> | null>;
  return itens
    .filter((i) => correcoes[i.id] !== null) // null remove a entrada
    .map((i) => (correcoes[i.id] ? { ...i, ...correcoes[i.id] } : i));
}

export async function salvarJson(nome: string, dados: unknown): Promise<void> {
  await mkdir(PASTA_DADOS, { recursive: true });
  await writeFile(path.join(PASTA_DADOS, nome), JSON.stringify(dados, null, 1) + '\n', 'utf8');
}

/** Garante ids únicos: segunda "luz" vira "luz-2". */
export function idsUnicos<T extends { id: string }>(itens: T[]): T[] {
  const vistos = new Map<string, number>();
  return itens.map((i) => {
    const n = (vistos.get(i.id) ?? 0) + 1;
    vistos.set(i.id, n);
    return n === 1 ? i : { ...i, id: `${i.id}-${n}` };
  });
}

/** "BOLA DE FOGO" → "Bola de Fogo" */
export function titulo(nome: string): string {
  const menores = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'em', 'com', 'para', 'por', 'ao', 'à', 'na', 'no']);
  return nome
    .toLocaleLowerCase('pt-BR')
    .split(' ')
    .map((p, i) => (i > 0 && menores.has(p) ? p : p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1)))
    .join(' ');
}
