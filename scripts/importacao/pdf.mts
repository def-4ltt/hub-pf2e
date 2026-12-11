// Leitura de PDF com pdf.js: devolve os trechos de texto com fonte e posição.
import { readFile } from 'node:fs/promises';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface Trecho {
  texto: string;
  x: number;
  /** Distância a partir do topo da página */
  y: number;
  largura: number;
  tamanho: number;
  /** Nome real da fonte (ex.: "GoodOT-CondBold") */
  fonte: string;
}

export interface Pagina {
  numero: number;
  largura: number;
  altura: number;
  trechos: Trecho[];
}

export async function lerPaginas(arquivo: string, inicio: number, fim: number): Promise<Pagina[]> {
  const dados = new Uint8Array(await readFile(arquivo));
  const doc = await getDocument({ data: dados, verbosity: 0 }).promise;
  const paginas: Pagina[] = [];

  for (let n = inicio; n <= Math.min(fim, doc.numPages); n++) {
    const pagina = await doc.getPage(n);
    const { width, height } = pagina.getViewport({ scale: 1 });
    const conteudo = await pagina.getTextContent();
    // Garante que os objetos de fonte estejam carregados para ler o nome real
    await pagina.getOperatorList();

    const trechos: Trecho[] = [];
    for (const item of conteudo.items) {
      if (!('str' in item) || item.str.trim() === '') continue;
      const [a, b, , , e, f] = item.transform as number[];
      let fonte = item.fontName;
      try {
        const obj = pagina.commonObjs.get(item.fontName) as { name?: string } | undefined;
        if (obj?.name) fonte = obj.name.replace(/^[A-Z]{6}\+/, '');
      } catch {
        // fonte sem objeto carregado: mantém o identificador interno
      }
      trechos.push({
        texto: item.str,
        x: e,
        y: height - f,
        largura: item.width,
        tamanho: Math.hypot(a, b),
        fonte,
      });
    }
    paginas.push({ numero: n, largura: width, altura: height, trechos });
  }

  await doc.destroy();
  return paginas;
}
