// Importa as 12 classes do Livro Básico.
// Página de abertura: atributo-chave, PV e proficiências iniciais (barra lateral).
// Depois: tabela de progressão e "Características de Classe" (títulos Gin;
// opções de subclasse em versalete Gin-Regular-SC700).
// Uso: npx tsx scripts/importacao/classes.mts
import type { Atributo, GrauProficiencia, Tradicao } from '../../src/tipos/comum.ts';
import type {
  CaracteristicaClasse,
  Classe,
  Concessao,
  OpcaoCaracteristica,
  ProficienciaInicial,
} from '../../src/tipos/opcoes.ts';
import { PERICIAS } from '../../src/regras/pericias.ts';
import { ICONES, linhasDaPagina, type Linha } from './blocos.mts';
import { LIVROS, aplicarCorrecoes, caminhoLivro, salvarJson, slug, titulo } from './comum.mts';
import { lerPaginas, type Pagina, type Trecho } from './pdf.mts';

const ATRIBUTOS: Record<string, Atributo> = {
  força: 'for', destreza: 'des', constituição: 'con', inteligência: 'int', sabedoria: 'sab', carisma: 'car',
};
const GRAUS: Record<string, GrauProficiencia> = { treinado: 1, especialista: 2, mestre: 3, lendário: 4 };

// Tradição e tipo de conjuração não aparecem num campo fixo do livro; vêm da
// característica de magias de cada classe (ex.: "Magia Ocultista" do bardo).
const CONJURACAO: Record<string, Classe['conjuracao']> = {
  bardo: { tradicao: 'ocultista', tipo: 'espontanea' },
  clerigo: { tradicao: 'divina', tipo: 'preparada' },
  druida: { tradicao: 'primal', tipo: 'preparada' },
  feiticeiro: { tradicao: 'escolha', tipo: 'espontanea' },
  mago: { tradicao: 'arcana' satisfies Tradicao, tipo: 'preparada' },
};

const NOMES_CLASSES = [
  'Alquimista', 'Bárbaro', 'Bardo', 'Campeão', 'Clérigo', 'Druida',
  'Feiticeiro', 'Guerreiro', 'Ladino', 'Mago', 'Monge', 'Patrulheiro',
];

const ehTituloClasse = (t: Trecho) => t.fonte === 'Taroca' && t.tamanho >= 28 && NOMES_CLASSES.includes(t.texto.trim());
const ehTaroca = (t: Trecho) => t.fonte === 'Taroca' && t.tamanho > 14;
const ehGin12 = (t: Trecho) => t.fonte === 'Gin-Regular' && t.tamanho >= 11.8 && t.tamanho < 13;
const ehVersalete = (t: Trecho) => t.fonte.includes('SC700');

function juntar(textos: string[]): string {
  return textos
    .join('\n')
    .replace(/([a-zà-ú])-\n([a-zà-ú])/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Versalete vem picado ("b"+"omb"+"A"+"rdeiro"): junta os pedaços colados. */
function textoVersalete(trechos: Trecho[]): string {
  let texto = '';
  let anterior: Trecho | null = null;
  for (const t of trechos.filter(ehVersalete).sort((a, b) => a.x - b.x)) {
    const colado = anterior && t.x - (anterior.x + anterior.largura) < 1.5;
    texto += (anterior && !colado ? ' ' : '') + t.texto.trim();
    anterior = t;
  }
  return titulo(texto.toLocaleLowerCase('pt-BR'));
}

// ---------------------------------------------------------------------------
// Página de abertura

function lerAbertura(pagina: Pagina) {
  const ordenados = [...pagina.trechos].sort((a, b) => a.y - b.y || a.x - b.x);
  const depoisDe = (rotulo: RegExp) => {
    const r = ordenados.find((t) => ehGin12(t) && rotulo.test(t.texto));
    return r ? ordenados.find((t) => t.fonte === 'GoodOT-Bold' && t.y > r.y && Math.abs(t.x - r.x) < 5) : undefined;
  };

  const chaveTexto = depoisDe(/ATRIBUTO CHAVE/)?.texto.trim() ?? '';
  const atributoChave = chaveTexto
    .toLowerCase()
    .split(/\s+ou\s+/)
    .map((a) => ATRIBUTOS[a.trim()])
    .filter(Boolean);
  const pv = Number(depoisDe(/pontos de vida/i)?.texto.match(/\d+/)?.[0]);

  // Barra de proficiências: seções em Gin 12 e linhas "Treinado em ..." (continuações recuadas)
  const inicio = ordenados.find((t) => ehGin12(t) && /PROFICIÊNCIAS INICIAIS/.test(t.texto));
  if (!inicio) throw new Error(`p${pagina.numero}: sem PROFICIÊNCIAS INICIAIS (Gin: ${ordenados.filter(ehGin12).map((t) => t.texto.trim()).join(" | ")})`);
  const coluna = ordenados.filter((t) => t.x >= inicio.x - 3 && t.x < inicio.x + 140 && t.y > inicio.y && t.y < 755);
  const secoes: Record<string, string[]> = {};
  let secao = '';
  for (const t of coluna) {
    if (ehGin12(t)) {
      secao = t.texto.trim().toUpperCase();
      secoes[secao] = [];
    } else if (secao) {
      const linhas = secoes[secao];
      if (/^(Treinado|Especialista|Mestre|Lendário) (?:em|na|no|nas|nos) /.test(t.texto.trim()) || linhas.length === 0) linhas.push(t.texto.trim());
      else linhas[linhas.length - 1] = juntar([linhas[linhas.length - 1], t.texto.trim()]);
    }
  }
  const entradas = (nome: string): ProficienciaInicial[] =>
    (secoes[nome] ?? []).flatMap((l) => {
      const m = l.match(/^(Treinado|Especialista|Mestre|Lendário) (?:em|na|no|nas|nos) (.+)$/);
      return m ? [{ grau: GRAUS[m[1].toLowerCase()], alvo: m[2].trim() }] : [];
    });
  const grauDe = (lista: ProficienciaInicial[], alvo: RegExp): GrauProficiencia =>
    lista.find((e) => alvo.test(e.alvo))?.grau ?? 0;

  const salvamentos = entradas('JOGADAS DE SALVAMENTO');
  const pericias = entradas('PERÍCIAS');
  const adicionais = pericias.find((p) => /perícias adicionais igual a (\d+)/.test(p.alvo));
  const fixas: string[] = [];
  const outras: string[] = [];
  for (const p of pericias) {
    if (p === adicionais) continue;
    // "Ocultismo e Performance" → duas fixas; linhas com "ou"/"determinad" são escolhas
    const nomes = p.alvo.split(/\s+e\s+|,\s*/);
    const ids = nomes.map((n) => PERICIAS.find((d) => d.nome === n.trim())?.id);
    if (ids.every(Boolean) && !/ ou |determinad/.test(p.alvo)) fixas.push(...(ids as string[]));
    else outras.push(p.alvo);
  }

  return {
    atributoChave,
    atributoChaveTexto: titulo(chaveTexto.toLocaleLowerCase('pt-BR')),
    pvPorNivel: pv,
    proficienciasIniciais: {
      percepcao: grauDe(entradas('PERCEPÇÃO'), /Percepção/),
      fortitude: grauDe(salvamentos, /Fortitude/),
      reflexos: grauDe(salvamentos, /Reflexos/),
      vontade: grauDe(salvamentos, /Vontade/),
      periciasFixas: fixas,
      periciasOutras: outras,
      periciasAdicionais: Number(adicionais?.alvo.match(/igual a (\d+)/)?.[1] ?? 0),
      ataques: entradas('ATAQUES'),
      defesas: entradas('DEFESAS'),
      cdClasse: grauDe(entradas('CD DE CLASSE'), /CD de classe/i),
      magias: entradas('MAGIAS'),
    },
  };
}

// ---------------------------------------------------------------------------
// Tabela de progressão

function lerProgressao(paginas: Pagina[], idClasse: string): Classe['progressao'] {
  for (const pagina of paginas) {
    const tituloTabela = pagina.trechos.find((t) => /^TABELA [\d–-]+: PROGRESSÃO DE/.test(t.texto.trim()));
    if (!tituloTabela) continue;
    const fimY =
      pagina.trechos.filter((t) => ehTaroca(t) && t.y > tituloTabela.y && Math.abs(t.x - tituloTabela.x) < 20)[0]?.y ??
      755;
    const celulas = pagina.trechos
      .filter(
        (t) =>
          t.y > tituloTabela.y + 15 &&
          t.y < fimY &&
          t.x >= tituloTabela.x - 3 &&
          t.x < tituloTabela.x + 230 &&
          t.fonte === 'GoodOT',
      )
      .sort((a, b) => a.y - b.y || a.x - b.x);

    // Linhas começam no número do nível; cada célula vai para a última linha
    // que começa até 2pt abaixo dela (o texto pode estar um pouco acima do número)
    const ehNumero = (c: Trecho) => /^\d{1,2}$/.test(c.texto.trim()) && c.x < tituloTabela.x + 15;
    const linhas = celulas
      .filter(ehNumero)
      .map((c) => ({ nivel: Number(c.texto.trim()), y: c.y, partes: [] as string[] }));
    for (const c of celulas) {
      if (ehNumero(c)) continue;
      const linha = linhas.filter((l) => l.y <= c.y + 2).at(-1);
      linha?.partes.push(c.texto);
    }

    return linhas.map(({ nivel, partes }) => {
      const caracteristicas = juntar(partes)
        .split(/,\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      const concessoes: Concessao[] = [];
      for (const c of caracteristicas.map((s) => s.toLowerCase())) {
        if (c === 'talento de perícia') concessoes.push({ tipo: 'espaco-talento', categoria: 'pericia' });
        else if (c === 'talento geral') concessoes.push({ tipo: 'espaco-talento', categoria: 'geral' });
        else if (c === 'talento de ancestralidade') concessoes.push({ tipo: 'espaco-talento', categoria: 'ancestralidade' });
        else if (/^talento de /.test(c)) concessoes.push({ tipo: 'espaco-talento', categoria: 'classe' });
        else if (c === 'incremento de perícia') concessoes.push({ tipo: 'incremento-pericia' });
        else if (c === 'melhorias de atributo') concessoes.push({ tipo: 'melhorias-atributo', quantidade: 4 });
      }
      // No 1º nível, "ancestralidade e biografia" inclui o talento de ancestralidade
      if (nivel === 1 && caracteristicas.some((c) => /ancestralidade e biografia/i.test(c))) {
        concessoes.push({ tipo: 'espaco-talento', categoria: 'ancestralidade' });
      }
      return { nivel, caracteristicas, concessoes };
    });
  }
  console.warn(`${idClasse}: tabela de progressão não encontrada`);
  return [];
}

// ---------------------------------------------------------------------------
// Tabela "Magias de X por Dia"

function lerMagiasPorDia(paginas: Pagina[]): Classe['magiasPorDia'] | undefined {
  for (const pagina of paginas) {
    const titulo = pagina.trechos.find((t) => /^TABELA [\d–-]+: MAGIAS DE .+ POR DIA/.test(t.texto.trim()));
    if (!titulo) continue;
    // Cabeçalho: "Truques Mágicos", "1º" ... "10º" em negrito logo abaixo do título
    const cabecalho = pagina.trechos.filter(
      (t) => t.fonte === 'GoodOT-Bold' && t.y > titulo.y && t.y < titulo.y + 30 && /^(Truques|\d+º)/.test(t.texto.trim()),
    );
    const colunas = cabecalho
      .map((t) => ({ chave: t.texto.trim().startsWith('Truques') ? 0 : parseInt(t.texto), centro: t.x + t.largura / 2 }))
      .sort((a, b) => a.centro - b.centro);
    const celulas = pagina.trechos.filter(
      (t) => t.fonte === 'GoodOT' && t.y > titulo.y + 20 && t.x >= titulo.x - 3 && t.y < titulo.y + 280,
    );
    const ehNivel = (t: Trecho) => /^\d{1,2}$/.test(t.texto.trim()) && t.x < titulo.x + 15;
    const linhas = celulas
      .filter(ehNivel)
      .map((t) => ({ nivel: Number(t.texto.trim()), y: t.y, valores: new Map<number, number>() }))
      .filter((l) => l.nivel >= 1 && l.nivel <= 20);
    for (const c of celulas) {
      if (ehNivel(c)) continue;
      const linha = linhas.find((l) => Math.abs(l.y - c.y) < 3);
      if (!linha) continue;
      const centro = c.x + c.largura / 2;
      const coluna = colunas.reduce((a, b) => (Math.abs(b.centro - centro) < Math.abs(a.centro - centro) ? b : a));
      const valor = c.texto.trim();
      // Marcas de nota ("†") não são valores
      if (!/^[\d—–-]/.test(valor)) continue;
      linha.valores.set(coluna.chave, /^\d/.test(valor) ? parseInt(valor) : 0);
    }
    return linhas.map((l) => ({
      nivel: l.nivel,
      truques: l.valores.get(0) ?? 0,
      espacos: Array.from({ length: 10 }, (_, i) => l.valores.get(i + 1) ?? 0),
    }));
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Características de classe

function textoDaLinha(l: Linha): string {
  return l.trechos
    .map((t) => {
      if (t.fonte.includes('Icons')) return ICONES[t.texto.match(/\[[a-z-]+\]/)?.[0] ?? ''] ?? '';
      if (t.fonte.includes('Italic')) return `*${t.texto.trim()}*`;
      if (t.fonte.includes('Bold')) return `**${t.texto.trim()}**`;
      return t.texto;
    })
    .join(' ')
    .replace(/\*\* \*\*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface Secao {
  nome: string;
  nivel: number | null;
  paragrafos: string[];
  subsecoes: { nome: string; paragrafos: string[] }[];
}

function adicionarLinha(paragrafos: string[], linha: Linha) {
  const texto = textoDaLinha(linha);
  if (!texto) return;
  const anterior = paragrafos.at(-1);
  const novo =
    anterior === undefined ||
    /^\*\*\p{Lu}{3,}/u.test(texto) ||
    (linha.recuo >= 6 && /[.!?:]\*?$/.test(anterior));
  if (novo) paragrafos.push(texto);
  else paragrafos[paragrafos.length - 1] = juntar([anterior, texto]);
}

// Seções próprias do capítulo que listam as opções de uma característica.
// `opcaoInicial`: a seção inteira é uma única opção sem título Gin próprio.
const SECOES_DE_OPCOES: Record<string, { destino: string; opcaoInicial?: string }> = {
  Instintos: { destino: 'instinto' },
  Linhagens: { destino: 'linhagem' },
  'Escolas Arcanas': { destino: 'escola-arcana' },
  'Magos Universalistas': { destino: 'escola-arcana', opcaoInicial: 'Universalista' },
};

/** Características que são a escolha de subclasse da classe. */
const ESCOLHAS_DE_SUBCLASSE = new Set([
  'campo-de-pesquisa', 'instinto', 'musas', 'divindade-e-causa', 'doutrina', 'ordem-druidica',
  'linhagem', 'esquema-de-ladino', 'escola-arcana', 'tese-arcana', 'excelencia-de-cacador',
]);

/** Subseções explicativas que não são opções ("Como Ler Uma Seção de Linhagem"). */
const NAO_SAO_OPCOES = /^(Como Ler|Magias de Linhagem)/;

/** Taroca ~16pt: seção do capítulo. Taroca ~19pt: quadro de exemplo de personagem. */
const ehSecaoCapitulo = (t: Trecho) => t.fonte === 'Taroca' && t.tamanho > 14 && t.tamanho < 17.5;
const ehQuadroExemplo = (t: Trecho) => t.fonte === 'Taroca' && t.tamanho >= 17.5 && t.tamanho < 25;

interface Leitura {
  caracteristicas: Secao[];
  /** id da característica → opções vindas de seções próprias */
  opcoesExtras: Record<string, Secao['subsecoes']>;
}

function lerCaracteristicas(paginas: Pagina[]): Leitura {
  const secoes: Secao[] = [];
  const opcoesExtras: Leitura['opcoesExtras'] = {};
  let dentro = false;
  /** Lendo uma seção como "Instintos": títulos Gin viram opções */
  let destinoOpcoes: string | null = null;
  let emQuadro = false;
  let emTabela = false;
  let colunaAnterior = '';

  for (const pagina of paginas) {
    for (const linha of linhasDaPagina(pagina, { manterTitulos: true })) {
      const primeiro = linha.trechos[0];
      const coluna = `${linha.pagina}:${linha.coluna}`;
      if (coluna !== colunaAnterior) emQuadro = false;
      colunaAnterior = coluna;

      // Tabelas (magias por dia etc.) ficam fora do texto; são lidas à parte
      const textoLinha = linha.trechos.map((t) => t.texto.trim()).join(' ');
      if (linha.trechos.some((t) => t.fonte.includes('CondBold') && /^TABELA /.test(t.texto.trim()))) {
        emTabela = true;
        continue;
      }
      if (emTabela) {
        const daTabela =
          linha.trechos.every((t) => t.fonte.includes('Bold')) ||
          /^[\d\s—–*º-]+$/.test(textoLinha) ||
          textoLinha.startsWith('*') ||
          linha.trechos.every((t) => t.tamanho < 8);
        if (daTabela) continue;
        emTabela = false;
      }

      if (ehQuadroExemplo(primeiro)) {
        emQuadro = true;
        continue;
      }
      if (ehSecaoCapitulo(primeiro)) {
        const texto = linha.trechos.map((t) => t.texto.trim()).join(' ');
        emQuadro = false;
        if (/Características de Classe/.test(texto)) dentro = true;
        else if (/^Talentos de/.test(texto) && destinoOpcoes === null && dentro) dentro = false;
        else if (SECOES_DE_OPCOES[texto]) {
          const { destino, opcaoInicial } = SECOES_DE_OPCOES[texto];
          dentro = true;
          destinoOpcoes = destino;
          opcoesExtras[destino] ??= [];
          if (opcaoInicial) opcoesExtras[destino].push({ nome: opcaoInicial, paragrafos: [] });
        } else if (/^Talentos de/.test(texto)) {
          dentro = false;
          destinoOpcoes = null;
        }
        continue;
      }
      if (!dentro || emQuadro) continue;

      if (ehGin12(primeiro)) {
        emQuadro = false;
        const nome = titulo(
          linha.trechos
            .filter((t) => !/^\d+º$/.test(t.texto.trim()))
            .map((t) => t.texto.trim())
            .join(' ')
            .toLocaleLowerCase('pt-BR'),
        );
        if (destinoOpcoes) {
          opcoesExtras[destinoOpcoes].push({ nome, paragrafos: [] });
        } else {
          const nivel = linha.trechos.map((t) => t.texto.trim().match(/^(\d+)º$/)?.[1]).find(Boolean);
          secoes.push({ nome, nivel: nivel ? Number(nivel) : null, paragrafos: [], subsecoes: [] });
        }
        continue;
      }

      if (destinoOpcoes) {
        const opcao = opcoesExtras[destinoOpcoes].at(-1);
        if (!opcao) continue;
        if (linha.trechos.some(ehVersalete)) opcao.paragrafos.push(`**${textoVersalete(linha.trechos)}**`);
        else if (!linha.trechos.some((t) => t.fonte.startsWith('Gin') || t.fonte === 'Taroca')) {
          adicionarLinha(opcao.paragrafos, linha);
        }
        continue;
      }

      const atual = secoes.at(-1);
      if (!atual) continue;
      if (linha.trechos.some(ehVersalete)) {
        atual.subsecoes.push({ nome: textoVersalete(linha.trechos), paragrafos: [] });
        continue;
      }
      // Rótulos de tabela/quadro em fontes de título ficam de fora
      if (linha.trechos.some((t) => t.fonte.startsWith('Gin') || t.fonte === 'Taroca')) continue;
      adicionarLinha(atual.subsecoes.at(-1)?.paragrafos ?? atual.paragrafos, linha);
    }
  }
  return { caracteristicas: secoes, opcoesExtras };
}

const opcao = (nome: string, paragrafos: string[]): OpcaoCaracteristica => ({
  id: slug(nome),
  nome,
  texto: paragrafos.join('\n\n'),
});

/**
 * Opções escritas no corpo do texto, em dois formatos:
 * - parágrafo que é só um título em negrito ("**Capelão da Guerra**"), seguido do texto;
 * - parágrafo iniciado por rótulo ("**Despiste:** texto...").
 */
function opcoesNoTexto(paragrafos: string[]): { intro: string[]; opcoes: OpcaoCaracteristica[] } | null {
  const ehTitulo = (p: string) => /^\*\*[^*]+\*\*$/.test(p) && !/TABELA|EXEMPLO/i.test(p);
  if (paragrafos.filter(ehTitulo).length >= 2) {
    const primeiro = paragrafos.findIndex(ehTitulo);
    const opcoes: { nome: string; paragrafos: string[] }[] = [];
    for (const p of paragrafos.slice(primeiro)) {
      if (ehTitulo(p)) opcoes.push({ nome: p.replace(/\*\*/g, '').trim(), paragrafos: [] });
      else opcoes.at(-1)!.paragrafos.push(p);
    }
    return { intro: paragrafos.slice(0, primeiro), opcoes: opcoes.map((o) => opcao(o.nome, o.paragrafos)) };
  }
  const rotuladas = paragrafos.map((p) => p.match(/^\*\*([^*]+?):\*\*\s*(.*)$/));
  if (rotuladas.filter(Boolean).length >= 2) {
    return {
      intro: paragrafos.filter((_, i) => !rotuladas[i]),
      opcoes: rotuladas.flatMap((m) => (m ? [opcao(m[1].trim(), [m[2]])] : [])),
    };
  }
  return null;
}

function secaoParaCaracteristica(secao: Secao, progressao: Classe['progressao']): CaracteristicaClasse {
  const id = slug(secao.nome);
  const ehSubclasse = ESCOLHAS_DE_SUBCLASSE.has(id);
  const nomeMinusculo = secao.nome.toLowerCase();
  const nivelTabela = progressao.find((p) => p.caracteristicas.some((c) => c.toLowerCase() === nomeMinusculo))?.nivel;
  const caracteristica: CaracteristicaClasse = {
    id,
    nome: secao.nome,
    // Escolhas de subclasse são sempre do 1º nível (a tabela às vezes usa outro nome: "musa")
    nivel: secao.nivel ?? nivelTabela ?? (ehSubclasse ? 1 : null),
    texto: secao.paragrafos.join('\n\n'),
  };
  const noTexto = ehSubclasse && secao.subsecoes.length < 2 ? opcoesNoTexto(secao.paragrafos) : null;
  if (noTexto) {
    caracteristica.texto = noTexto.intro.join('\n\n');
    caracteristica.opcoes = noTexto.opcoes;
  } else if (ehSubclasse && secao.subsecoes.length >= 2) {
    caracteristica.opcoes = secao.subsecoes.map((s) => opcao(s.nome, s.paragrafos));
  } else if (secao.subsecoes.length) {
    caracteristica.texto = [
      caracteristica.texto,
      ...secao.subsecoes.map((s) => [`**${s.nome}**`, ...s.paragrafos].join('\n\n')),
    ]
      .filter(Boolean)
      .join('\n\n');
  }
  return caracteristica;
}

// ---------------------------------------------------------------------------

async function principal() {
  const livro = LIVROS.LB;
  const paginas = await lerPaginas(caminhoLivro(livro), 70, 220);
  const inicios = paginas.filter((p) => p.trechos.some(ehTituloClasse));
  const avisos: string[] = [];

  let classes: Classe[] = inicios.map((inicio, i) => {
    const fim = inicios[i + 1]?.numero ?? inicio.numero + 14;
    const trecho = paginas.filter((p) => p.numero >= inicio.numero && p.numero < fim);
    const nome = inicio.trechos.find(ehTituloClasse)!.texto.trim();
    const id = slug(nome);

    // Atributo-chave, PV e proficiências ficam na página seguinte à do título
    const paginaEstatisticas =
      trecho.slice(0, 3).find((p) => p.trechos.some((t) => ehGin12(t) && /ATRIBUTO CHAVE/.test(t.texto))) ?? inicio;
    const abertura = lerAbertura(paginaEstatisticas);
    if (!abertura.pvPorNivel) avisos.push(`${nome}: PV não encontrado`);
    if (abertura.atributoChave.length === 0) avisos.push(`${nome}: atributo-chave "${abertura.atributoChaveTexto}"`);

    const progressao = lerProgressao(trecho, id);
    if (progressao.length !== 20) avisos.push(`${nome}: progressão com ${progressao.length} níveis`);

    const leitura = lerCaracteristicas(trecho);
    const caracteristicas = leitura.caracteristicas.map((s) => secaoParaCaracteristica(s, progressao));
    for (const [destino, opcoes] of Object.entries(leitura.opcoesExtras)) {
      const alvo = caracteristicas.find((c) => c.id === destino);
      if (!alvo) {
        avisos.push(`${nome}: característica "${destino}" não encontrada para receber opções`);
        continue;
      }
      // Subseções explicativas ("Como Ler...") vão para o texto da característica
      for (const o of opcoes.filter((o) => NAO_SAO_OPCOES.test(o.nome))) {
        alvo.texto = [alvo.texto, `**${o.nome}**`, ...o.paragrafos].filter(Boolean).join('\n\n');
      }
      // A seção própria tem as opções completas; substitui listas-resumo da característica
      alvo.opcoes = [
        ...opcoes.filter((o) => !NAO_SAO_OPCOES.test(o.nome)).map((o) => opcao(o.nome, o.paragrafos)),
      ];
    }
    const magiasPorDia = lerMagiasPorDia(trecho);
    if (CONJURACAO[id] && !magiasPorDia) avisos.push(`${nome}: tabela de magias por dia não encontrada`);
    if (caracteristicas.length < 5) avisos.push(`${nome}: só ${caracteristicas.length} características`);

    const descricao = juntar(inicio.trechos.filter((t) => t.fonte.includes('Italic') && t.tamanho > 11).map((t) => t.texto));

    return {
      id,
      nome,
      tracos: [],
      raridade: 'comum',
      fonte: { livro: livro.sigla, pagina: inicio.numero - livro.deslocamento },
      descricao,
      ...abertura,
      ...(CONJURACAO[id] ? { conjuracao: CONJURACAO[id] } : {}),
      progressao,
      caracteristicas,
      ...(magiasPorDia ? { magiasPorDia } : {}),
    } satisfies Classe;
  });

  classes = await aplicarCorrecoes('classes.json', classes);
  await salvarJson('classes.json', classes);
  console.log(`${classes.length} classes`);
  if (avisos.length) console.log(`\n${avisos.length} avisos:\n- ${avisos.join('\n- ')}`);
}

await principal();
