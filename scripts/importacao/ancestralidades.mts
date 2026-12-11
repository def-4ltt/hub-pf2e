// Importa ancestralidades e heranças do Livro Básico.
// - Estatísticas: barra lateral com rótulos em negrito 9,5pt (Pontos de Vida, Tamanho...)
// - Heranças: entre os títulos "Heranças de X" e "Talentos de Ancestralidade",
//   cada uma com cabeçalho em Gin-Regular 12pt.
// Uso: npx tsx scripts/importacao/ancestralidades.mts
import type { Atributo, Tamanho } from '../../src/tipos/comum.ts';
import type { Ancestralidade, Aumento, Heranca } from '../../src/tipos/opcoes.ts';
import { ICONES, linhasDaPagina, type Linha } from './blocos.mts';
import { LIVROS, aplicarCorrecoes, caminhoLivro, salvarJson, slug, titulo } from './comum.mts';
import { lerPaginas, type Pagina, type Trecho } from './pdf.mts';

const NOMES = ['Anão', 'Elfo', 'Gnomo', 'Goblin', 'Halfling', 'Humano'];
const ROTULOS = ['Pontos de Vida', 'Tamanho', 'Velocidade', 'Melhorias de Atributo', 'Defeito de Atributo', 'Idiomas', 'Traços'];

const ATRIBUTOS: Record<string, Atributo> = {
  força: 'for', destreza: 'des', constituição: 'con', inteligência: 'int', sabedoria: 'sab', carisma: 'car',
};
const TAMANHOS: Record<string, Tamanho> = {
  minúsculo: 'minusculo', pequeno: 'pequeno', médio: 'medio', grande: 'grande', enorme: 'enorme', imenso: 'imenso',
};

const ehTituloAncestralidade = (t: Trecho) => t.fonte === 'Taroca' && t.tamanho > 20 && NOMES.includes(t.texto.trim());
const ehRotuloLateral = (t: Trecho) => t.fonte === 'GoodOT-Bold' && t.tamanho > 9 && t.tamanho < 10;
const ehTituloSecao = (t: Trecho) => t.fonte === 'Taroca' && t.tamanho > 14;
const ehCabecalhoHeranca = (t: Trecho) => t.fonte.startsWith('Gin-Regular') && t.tamanho >= 11.8 && t.tamanho < 13;

/** Barra lateral: cada rótulo em negrito seguido de linhas de valor na mesma coluna. */
function lerBarraLateral(paginas: Pagina[]): { rotulo: string; linhas: string[] }[] {
  for (const pagina of paginas) {
    const inicio = pagina.trechos.find((t) => ehRotuloLateral(t) && t.texto.trim() === 'Pontos de Vida');
    if (!inicio) continue;
    const coluna = pagina.trechos
      .filter((t) => Math.abs(t.x - inicio.x) < 3 && t.y >= inicio.y && t.y < 755 && !t.fonte.startsWith('Times'))
      .sort((a, b) => a.y - b.y);
    const campos: { rotulo: string; linhas: string[] }[] = [];
    for (const t of coluna) {
      // Título de quadro ("OUTROS MESTIÇOS") encerra a barra de estatísticas
      if (t.fonte.includes('Bold') && t.tamanho >= 10) break;
      if (ehRotuloLateral(t)) campos.push({ rotulo: t.texto.trim(), linhas: [] });
      else campos.at(-1)?.linhas.push(t.texto.trim());
    }
    return campos;
  }
  return [];
}

function juntarTexto(linhas: string[]): string {
  return linhas
    .join('\n')
    .replace(/([a-zà-ú])-\n([a-zà-ú])/g, '$1$2')
    .replace(/\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function lerAumentos(linhas: string[]): Aumento[] {
  const texto = linhas.join(' ').toLowerCase();
  // "Dois livres" (Humano) ou "Duas melhorias de atributo livres"
  const livres = /\b(dois|duas)\b.*\blivres\b/.test(texto) ? 2 : 0;
  const fixos = linhas
    .map((l) => l.trim().toLowerCase())
    .flatMap((l): Aumento[] => (ATRIBUTOS[l] ? [ATRIBUTOS[l]] : l === 'livre' ? ['livre'] : []));
  return [...fixos, ...Array<Aumento>(livres).fill('livre')];
}

/** Lê as heranças: texto entre "Heranças de X" e o próximo título de seção. */
function lerHerancas(paginas: Pagina[], ancestralidadeId: string, deslocamento: number): Heranca[] {
  const herancas: Heranca[] = [];
  let dentro = false;
  let atual: { nome: string; pagina: number; linhas: Linha[] } | null = null;

  const fechar = () => {
    if (!atual) return;
    const paragrafos: string[] = [];
    for (const l of atual.linhas) {
      const texto = l.trechos
        .map((t) => {
          if (t.fonte.includes('Icons')) return ICONES[t.texto.match(/\[[a-z-]+\]/)?.[0] ?? ''] ?? '';
          if (t.fonte.includes('Bold')) return `**${t.texto.trim()}**`;
          return t.texto;
        })
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      // Recuo após fim de frase (ou cabeçalho de ação) marca parágrafo novo
      const anterior = paragrafos.at(-1);
      const novo =
        anterior === undefined ||
        /^\*\*\p{Lu}{3,}/u.test(texto) ||
        (l.recuo >= 6 && /[.!?:]$/.test(anterior));
      if (novo) paragrafos.push(texto);
      else paragrafos[paragrafos.length - 1] = juntarTexto([anterior, texto]);
    }
    herancas.push({
      id: slug(atual.nome),
      nome: titulo(atual.nome),
      ancestralidadeId,
      tracos: [],
      raridade: 'comum',
      fonte: { livro: 'LB', pagina: atual.pagina - deslocamento },
      descricao: paragrafos.join('\n\n'),
    });
    atual = null;
  };

  for (const pagina of paginas) {
    // Remove a barra de estatísticas (coluna iniciada por "Pontos de Vida")
    const barra = pagina.trechos.find((t) => ehRotuloLateral(t) && t.texto.trim() === 'Pontos de Vida');
    const semBarra = barra ? { ...pagina, trechos: pagina.trechos.filter((t) => t.x < barra.x - 3) } : pagina;
    for (const linha of linhasDaPagina(semBarra, { manterTitulos: true })) {
      const primeiro = linha.trechos[0];
      if (ehTituloSecao(primeiro)) {
        const texto = linha.trechos.map((t) => t.texto).join(' ');
        if (/^Heranças d/.test(texto)) dentro = true;
        else if (dentro) {
          fechar();
          return herancas;
        }
        continue;
      }
      if (!dentro) continue;
      if (ehCabecalhoHeranca(primeiro)) {
        fechar();
        atual = { nome: linha.trechos.map((t) => t.texto.trim()).join(' '), pagina: pagina.numero, linhas: [] };
        continue;
      }
      // Rótulos de nível e títulos menores fora de herança são ignorados
      if (atual && !linha.trechos.some((t) => t.fonte.startsWith('Gin'))) atual.linhas.push(linha);
    }
  }
  fechar();
  return herancas;
}

async function principal() {
  const livro = LIVROS.LB;
  const paginas = await lerPaginas(caminhoLivro(livro), 30, 70);
  const inicios = paginas.filter((p) => p.trechos.some(ehTituloAncestralidade));
  const avisos: string[] = [];
  const ancestralidades: Ancestralidade[] = [];
  let herancas: Heranca[] = [];

  inicios.forEach((inicio, i) => {
    const fim = inicios[i + 1]?.numero ?? inicio.numero + 6;
    const trecho = paginas.filter((p) => p.numero >= inicio.numero && p.numero < fim);
    const nome = inicio.trechos.find(ehTituloAncestralidade)!.texto.trim();
    const id = slug(nome);

    const campos = lerBarraLateral(trecho);
    const valor = (r: string) => campos.find((c) => c.rotulo === r)?.linhas ?? [];
    // Humano não tem Defeito de Atributo
    for (const r of ROTULOS) {
      if (!campos.some((c) => c.rotulo === r) && !(r === 'Defeito de Atributo' && id === 'humano')) {
        avisos.push(`${nome}: sem "${r}"`);
      }
    }

    // Idiomas: linhas curtas antes de "Idiomas adicionais..." são os idiomas iniciais
    const linhasIdiomas = valor('Idiomas');
    const corte = linhasIdiomas.findIndex((l) => /^Idiomas adicionais/.test(l));
    const idiomas = (corte >= 0 ? linhasIdiomas.slice(0, corte) : linhasIdiomas).flatMap((l) => l.split(/,\s*/));
    const idiomasAdicionais = corte >= 0 ? juntarTexto(linhasIdiomas.slice(corte)) : '';

    const indiceTracos = campos.findIndex((c) => c.rotulo === 'Traços');
    const habilidades = campos.slice(indiceTracos + 1).map((c) => ({ nome: c.rotulo, texto: juntarTexto(c.linhas) }));

    // Introdução em itálico grande no topo da página de abertura
    const descricao = juntarTexto(
      inicio.trechos.filter((t) => t.fonte.includes('Italic') && t.tamanho > 11).map((t) => t.texto),
    );

    const herancasDaAncestralidade = lerHerancas(trecho, id, livro.deslocamento);
    if (herancasDaAncestralidade.length === 0) avisos.push(`${nome}: nenhuma herança encontrada`);
    herancas = herancas.concat(herancasDaAncestralidade);

    ancestralidades.push({
      id,
      nome,
      tracos: valor('Traços').map((t) => t.toLocaleLowerCase('pt-BR')),
      raridade: 'comum',
      fonte: { livro: livro.sigla, pagina: inicio.numero - livro.deslocamento },
      descricao,
      pv: Number(valor('Pontos de Vida')[0]),
      tamanho: TAMANHOS[valor('Tamanho')[0]?.toLowerCase()] ?? 'medio',
      deslocamento: Number(valor('Velocidade')[0]?.match(/[\d,]+/)?.[0].replace(',', '.')),
      aumentos: lerAumentos(valor('Melhorias de Atributo')),
      falhas: valor('Defeito de Atributo').flatMap((l) => (ATRIBUTOS[l.toLowerCase()] ? [ATRIBUTOS[l.toLowerCase()]] : [])),
      idiomas,
      idiomasAdicionais,
      habilidades,
      herancas: herancasDaAncestralidade.map((h) => h.id),
    });
  });

  await salvarJson('ancestralidades.json', await aplicarCorrecoes('ancestralidades.json', ancestralidades));
  await salvarJson('herancas.json', await aplicarCorrecoes('herancas.json', herancas));
  console.log(`${ancestralidades.length} ancestralidades, ${herancas.length} heranças`);
  if (avisos.length) console.log(`\n${avisos.length} avisos:\n- ${avisos.join('\n- ')}`);
}

await principal();
