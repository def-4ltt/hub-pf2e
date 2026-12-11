// Transforma as páginas do livro numa sequência de blocos (magias, talentos...).
// Um bloco começa num cabeçalho em CondBold grande ("NOME ... MAGIA 3") e
// termina no próximo cabeçalho ou em qualquer título maior que o corpo.
import type { Pagina, Trecho } from './pdf.mts';

export interface Linha {
  trechos: Trecho[];
  pagina: number;
  /** 0 = esquerda, 1 = direita */
  coluna: number;
  /** Recuo em relação à margem da coluna (indica início de parágrafo) */
  recuo: number;
}

export interface Bloco {
  /** "MAGIA", "TRUQUE MÁGICO", "FOCO", "RITUAL", "TALENTO"... */
  tipo: string;
  nivel: number;
  nome: string;
  /** Ícone de ação ao lado do nome, já convertido ("[1]", "[R]"...) */
  icone?: string;
  pagina: number;
  tracos: string[];
  linhas: Linha[];
}

const FONTES_DE_MARGEM = /^(Taroca|Gin|Times)/;
// Biografias não têm nível no cabeçalho
// Casado no texto da linha inteira: às vezes "TALENTO" e "9" vêm em trechos separados.
// Grupos: 1 nome, 2 tipo, 3 nível | 4 "BIOGRAFIA" (sem nível)
const CABECALHO =
  /^(.*?)\s*(?:\b(MAGIA|TRUQUE MÁGICO|FOCO|RITUAL|TALENTO|CRIATURA|ITEM|RUNA|MATERIAL) (-?\d+)\+?|\b(BIOGRAFIA))$/;

const ehCondBold = (t: Trecho) => t.fonte.includes('CondBold');
const ehCabecalho = (t: Trecho) => ehCondBold(t) && t.tamanho >= 10 && t.tamanho < 13;
const ehTraco = (t: Trecho) => ehCondBold(t) && t.tamanho < 8;

/**
 * Agrupa os trechos de uma página em linhas, coluna da esquerda primeiro.
 * Por padrão descarta as fontes de título/margem; com `manterTitulos`,
 * mantém os títulos e descarta só cabeçalho, rodapé e abas pela posição.
 */
export function linhasDaPagina(pagina: Pagina, { manterTitulos = false } = {}): Linha[] {
  const uteis = manterTitulos
    ? pagina.trechos.filter(
        (t) => t.y > 45 && t.y < 755 && t.x < pagina.largura - 65 && !t.fonte.startsWith('Times'),
      )
    : pagina.trechos.filter((t) => !FONTES_DE_MARGEM.test(t.fonte));
  const corte = acharCorteDeColunas(uteis, pagina.largura);
  const colunas = corte === null ? [uteis, []] : [uteis.filter((t) => t.x < corte), uteis.filter((t) => t.x >= corte)];
  // Barra lateral estreita à esquerda: lê a coluna principal antes, para que
  // um bloco vindo da página anterior continue sem ser interrompido
  if (corte !== null && corte < pagina.largura * 0.4) colunas.reverse();
  const linhas: Linha[] = [];

  for (const [indice, coluna] of colunas.entries()) {
    if (coluna.length === 0) continue;
    const margem = Math.min(...coluna.map((t) => t.x));
    const ordenados = [...coluna].sort((a, b) => a.y - b.y || a.x - b.x);
    let atual: Trecho[] = [];
    for (const t of ordenados) {
      if (atual.length && Math.abs(t.y - atual[0].y) > 2) {
        linhas.push(fecharLinha(atual, margem, pagina.numero, indice));
        atual = [];
      }
      atual.push(t);
    }
    if (atual.length) linhas.push(fecharLinha(atual, margem, pagina.numero, indice));
  }
  return linhas;
}

/**
 * Encontra a posição x que separa as colunas: o corredor vertical menos
 * atravessado por trechos (um texto introdutório de largura total pode
 * cruzar alguns). A maioria das páginas tem duas colunas iguais, mas
 * algumas têm coluna larga + barra lateral, ou coluna única (null).
 */
export function acharCorteDeColunas(trechos: Trecho[], largura: number): number | null {
  const meio = largura / 2;
  // Só o texto do corpo conta: introduções e títulos grandes ocupam a largura toda
  const corpo = trechos.filter((t) => t.tamanho < 10);
  const amostras: { x: number; atravessam: number }[] = [];
  for (let x = largura * 0.3; x <= largura * 0.8; x += 2) {
    const esquerda = corpo.filter((t) => t.x < x).length;
    if (esquerda < 3 || corpo.length - esquerda < 3) continue;
    amostras.push({ x, atravessam: corpo.filter((t) => t.x < x - 3 && t.x + t.largura > x + 3).length });
  }
  if (amostras.length === 0) return null;

  const minimo = Math.min(...amostras.map((a) => a.atravessam));
  if (minimo > 4) return null;

  // Corredores = sequências contíguas com o mínimo de cruzamentos; usa o
  // centro do corredor mais próximo do meio, longe das bordas do texto
  let melhor: { centro: number; distancia: number } | null = null;
  let inicio: number | null = null;
  amostras.forEach((a, i) => {
    const noCorredor = a.atravessam === minimo;
    if (noCorredor && inicio === null) inicio = a.x;
    const fimDoCorredor = noCorredor && (i === amostras.length - 1 || amostras[i + 1].atravessam !== minimo);
    if (fimDoCorredor && inicio !== null) {
      const centro = (inicio + a.x) / 2;
      const distancia = Math.abs(centro - meio);
      if (!melhor || distancia < melhor.distancia) melhor = { centro, distancia };
      inicio = null;
    }
  });
  return melhor!.centro;
}

function fecharLinha(trechos: Trecho[], margem: number, pagina: number, coluna: number): Linha {
  const ordenados = [...trechos].sort((a, b) => a.x - b.x);
  return { trechos: ordenados, pagina, coluna, recuo: ordenados[0].x - margem };
}

/** Percorre as linhas de várias páginas e separa os blocos. */
export function extrairBlocos(paginas: Pagina[], tipos: string[]): Bloco[] {
  const blocos: Bloco[] = [];
  const fechar = (b: Bloco | null) => {
    if (b && !blocos.includes(b)) blocos.push(b);
  };
  let atual: Bloco | null = null;
  /** Linha só com texto de cabeçalho, sem marcador: início de nome quebrado em duas linhas */
  let inicioDeNome: { texto: string; coluna: string } | null = null;
  /**
   * Bloco interrompido por um título (ex.: barra lateral na coluna seguinte)
   * antes de terminar. É retomado no início da próxima coluna de texto comum.
   */
  let suspenso: Bloco | null = null;
  let colunaAnterior = '';

  for (const pagina of paginas) {
    for (const linha of linhasDaPagina(pagina)) {
      const colunaDaLinha = `${linha.pagina}:${linha.coluna}`;
      const iniciaColuna = colunaDaLinha !== colunaAnterior;
      colunaAnterior = colunaDaLinha;
      if (suspenso && iniciaColuna && !atual) {
        const comum = !linha.trechos.some((t) => t.tamanho >= 9.5) && !linha.trechos.every(ehTraco);
        if (comum) {
          atual = suspenso;
          suspenso = null;
        }
      }
      const grandes = linha.trechos.filter(ehCabecalho);
      const correspondencia = grandes.length
        ? grandes.map((t) => t.texto.trim()).join(' ').match(CABECALHO)
        : null;
      const marcador = correspondencia && {
        nome: correspondencia[1].trim(),
        tipo: correspondencia[2] ?? correspondencia[4],
        nivel: Number(correspondencia[3] ?? 0),
      };
      const coluna = `${linha.pagina}:${linha.coluna}`;

      if (marcador) {
        fechar(atual);
        suspenso = null;
        const prefixo = inicioDeNome?.coluna === coluna ? `${inicioDeNome.texto} ` : '';
        inicioDeNome = null;
        const nome = prefixo + marcador.nome;
        const icone = linha.trechos
          .filter((t) => t.fonte.includes('Icons'))
          .map((t) => t.texto.match(/(one-action|two-actions|three-actions|free-action|reaction)/)?.[1])
          .find(Boolean);
        atual = tipos.includes(marcador.tipo)
          ? {
              tipo: marcador.tipo,
              nivel: marcador.nivel,
              nome,
              icone: icone ? ICONES[`[${icone}]`] : undefined,
              pagina: pagina.numero,
              tracos: [],
              linhas: [],
            }
          : null;
        continue;
      }

      inicioDeNome = linha.trechos.length > 0 && linha.trechos.every(ehCabecalho)
        ? { texto: linha.trechos.map((t) => t.texto.trim()).join(' '), coluna }
        : null;

      if (!atual) continue;

      // Título maior que o corpo (seção, quadro lateral) encerra o bloco
      if (linha.trechos.some((t) => t.tamanho >= 9.5)) {
        // Nome quebrado em duas linhas: continuação logo após o cabeçalho
        if (atual.linhas.length === 0 && atual.tracos.length === 0 && linha.trechos.every(ehCabecalho)) {
          atual.nome += ' ' + linha.trechos.map((t) => t.texto.trim()).join(' ');
          continue;
        }
        fechar(atual);
        if (blocoIncompleto(atual)) suspenso = atual;
        atual = null;
        continue;
      }

      if (atual.linhas.length === 0 && linha.trechos.every(ehTraco)) {
        atual.tracos.push(...linha.trechos.map((t) => t.texto.trim()));
        continue;
      }

      atual.linhas.push(linha);
    }
  }
  fechar(atual);
  return blocos;
}

/**
 * Sem nenhuma linha de texto corrido (só rótulos como "Requerimentos") ou
 * terminando no meio de uma frase: o restante está em outra coluna.
 */
function blocoIncompleto(bloco: Bloco): boolean {
  if (bloco.linhas.length === 0) return true;
  const ultima = bloco.linhas.at(-1)!.trechos.map((t) => t.texto).join(' ').trim();
  const soRotulos = bloco.linhas.every((l) => l.trechos[0].fonte.includes('Bold'));
  return soRotulos || !/[.!?)]$/.test(ultima);
}

// ---------------------------------------------------------------------------
// Conversão das linhas de um bloco em campos rotulados + parágrafos

export interface Campo {
  /** Rótulo em negrito ("Distância", "Sucesso Crítico"...) ou null para texto corrido */
  rotulo: string | null;
  texto: string;
}

export const ICONES: Record<string, string> = {
  '[one-action]': '[1]',
  '[two-actions]': '[2]',
  '[three-actions]': '[3]',
  '[free-action]': '[L]',
  '[reaction]': '[R]',
};

type TipoCampo = 'cabecalho' | 'corpo' | 'marcador' | 'paragrafo';

interface CampoAberto extends Campo {
  tipo: TipoCampo;
  /** Recuo da primeira linha */
  recuoInicio: number;
  /** Recuo das linhas seguintes (parágrafos), quando já conhecido */
  recuoSeguinte: number | null;
}

const TOLERANCIA = 2;
const FIM_DE_FRASE = /[.!?:]\*?$/;

const ehNegrito = (t: Trecho) => t.fonte.includes('Bold') && !ehCondBold(t);
const rotuloDe = (t: Trecho) => t.texto.trim().replace(/[;:]$/, '');

/** O PDF às vezes parte um rótulo em dois trechos ("Falha" + "Crítica"). */
function juntarNegritos(linha: Linha): Linha {
  const trechos: Trecho[] = [];
  for (const t of linha.trechos) {
    const ultimo = trechos.at(-1);
    if (ultimo && ehNegrito(ultimo) && ehNegrito(t) && t.x - (ultimo.x + ultimo.largura) < 4) {
      trechos[trechos.length - 1] = {
        ...ultimo,
        texto: `${ultimo.texto.trimEnd()} ${t.texto.trimStart()}`,
        largura: t.x + t.largura - ultimo.x,
      };
    } else trechos.push(t);
  }
  return { ...linha, trechos };
}

const mesmaColuna = (a: Linha, b: Linha) => a.pagina === b.pagina && a.coluna === b.coluna;
const textoDaLinha = (l: Linha) => l.trechos.map((t) => t.texto).join(' ').trim();

/**
 * Sucesso/Falha/Elevada aparecem em dois estilos de diagramação:
 * com recuo pendente (continuação recuada) ou sem (continuação na margem
 * e parágrafo novo recuado). Decide pelo que o próprio bloco mostra.
 */
function corpoUsaRecuoPendente(linhas: Linha[], rotulosCorpo: (t: Trecho) => boolean): boolean {
  let pendente = 0;
  let plano = 0;
  for (let i = 0; i < linhas.length - 1; i++) {
    const [a, b] = [linhas[i], linhas[i + 1]];
    if (!rotulosCorpo(a.trechos[0]) || !mesmaColuna(a, b) || FIM_DE_FRASE.test(textoDaLinha(a))) continue;
    if (b.recuo > a.recuo + TOLERANCIA) pendente++;
    else plano++;
  }
  return pendente >= plano;
}

/**
 * Lê o bloco em sequência. Um trecho em negrito que esteja na lista de
 * rótulos inicia um campo novo; as demais linhas continuam o campo atual
 * ou abrem um parágrafo, conforme recuo, pontuação e viradas de coluna.
 */
export function camposDoBloco(bloco: Bloco, ehRotulo: (texto: string) => boolean, rotulosCabecalho: Set<string>): Campo[] {
  const linhas = bloco.linhas.map(juntarNegritos);
  const ehRotuloCorpo = (t: Trecho) => ehNegrito(t) && ehRotulo(rotuloDe(t)) && !rotulosCabecalho.has(rotuloDe(t));
  const pendenteNoCorpo = corpoUsaRecuoPendente(linhas, ehRotuloCorpo);

  const campos: CampoAberto[] = [];
  let atual: CampoAberto | null = null;
  let fimAnterior: Trecho | null = null;

  const abrir = (rotulo: string | null, tipo: TipoCampo, recuo: number) => {
    atual = { rotulo, texto: '', tipo, recuoInicio: recuo, recuoSeguinte: null };
    campos.push(atual);
    fimAnterior = null;
  };

  /** A linha (que não começa com rótulo nem "•") continua o campo? */
  const continua = (campo: CampoAberto, linha: Linha, virou: boolean): boolean => {
    const inicio = linha.trechos[0].texto.trim();
    if (/^\*?[a-zà-ú]/.test(inicio) && !linha.trechos[0].fonte.includes('Italic')) return true;
    const fraseAberta = !FIM_DE_FRASE.test(campo.texto.trim());
    const recuada = linha.recuo > campo.recuoInicio + TOLERANCIA;

    switch (campo.tipo) {
      case 'cabecalho':
        // Recuo pendente real é ~9pt; diferenças pequenas são ruído de diagramação
        return !virou && linha.recuo > campo.recuoInicio + 5;
      case 'marcador':
        return virou ? fraseAberta : recuada;
      case 'corpo':
        if (virou) return fraseAberta;
        return pendenteNoCorpo ? recuada : !recuada;
      case 'paragrafo':
        if (virou) return fraseAberta;
        if (campo.recuoSeguinte === null) {
          // Segunda linha: só não continua se estiver mais recuada que a primeira
          if (recuada) return false;
          campo.recuoSeguinte = linha.recuo;
          return true;
        }
        return linha.recuo <= campo.recuoSeguinte + TOLERANCIA;
    }
  };

  let linhaAnterior: Linha | null = null;

  for (const linha of linhas) {
    const virou = linhaAnterior !== null && !mesmaColuna(linhaAnterior, linha);
    linhaAnterior = linha;

    linha.trechos.forEach((t, i) => {
      const texto = t.texto.replace(/\s+/g, ' ');
      const limpo = texto.trim();

      // Rótulo logo após um "•" faz parte do item (ex.: "• Debilitação ...")
      const dentroDeItem = i > 0 && linha.trechos[0].texto.trim() === '•';
      if (ehNegrito(t) && ehRotulo(rotuloDe(t)) && !dentroDeItem) {
        const rotulo = rotuloDe(t);
        const recuo = i === 0 ? linha.recuo : ((atual as CampoAberto | null)?.recuoInicio ?? 0);
        abrir(rotulo, rotulosCabecalho.has(rotulo) ? 'cabecalho' : 'corpo', recuo);
        return;
      }
      if (i === 0) {
        const anterior = atual as CampoAberto | null;
        if (limpo.startsWith('•')) abrir(null, 'marcador', linha.recuo);
        else if (anterior === null || !continua(anterior, linha, virou)) abrir(null, 'paragrafo', linha.recuo);
      }

      const icone = t.fonte.includes('Icons') ? ICONES[limpo] ?? limpo : null;
      // Markdown leve: *itálico* (nomes de magias/itens) e **negrito** (rótulos internos)
      const pedaco =
        icone ??
        (t.fonte.includes('Italic')
          ? `*${limpo}*`
          : ehNegrito(t) && limpo !== '•'
            ? `**${limpo}**`
            : texto);
      const campo = atual as unknown as CampoAberto;
      campo.texto = juntar(campo.texto, pedaco, i === 0, fimAnterior, t);
      fimAnterior = t;
    });
  }

  return campos
    .map((c) => ({
      rotulo: c.rotulo,
      // Junta marcações vizinhas: "*bola* *de fogo*" → "*bola de fogo*"
      texto: c.texto
        .replace(/\s+/g, ' ')
        .replace(/\*\* \*\*/g, ' ')
        .replace(/(?<!\*)\* \*(?!\*)/g, ' ')
        .replace(/\*\*\*\*/g, '')
        .trim(),
    }))
    .filter((c) => c.rotulo !== null || c.texto !== '');
}

function juntar(acumulado: string, pedaco: string, inicioDeLinha: boolean, anterior: Trecho | null, t: Trecho): string {
  if (!acumulado) return pedaco.trimStart();
  if (inicioDeLinha) {
    // Hifenização de fim de linha: "intera-" + "gir" → "interagir",
    // mas mantém ênclise: "desacreditá-" + "la" → "desacreditá-la"
    const seguinte = pedaco.trimStart();
    const enclise = /^(o|a|os|as|lo|la|los|las|no|na|nos|nas|se|me|te|lhe|lhes|vos)\b/.test(seguinte);
    if (/[a-zà-ú]-$/i.test(acumulado) && /^[a-zà-ú]/.test(seguinte) && !enclise) {
      return acumulado.slice(0, -1) + pedaco.trimStart();
    }
    return acumulado.trimEnd() + ' ' + pedaco.trimStart();
  }
  const colado = anterior && t.x - (anterior.x + anterior.largura) < 0.8;
  if (colado || /\s$/.test(acumulado) || /^\s/.test(pedaco) || /^[,.;:)]/.test(pedaco)) {
    return acumulado + pedaco;
  }
  return acumulado + ' ' + pedaco;
}
