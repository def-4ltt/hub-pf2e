// Importa o "Apêndice de Condições" do Livro Básico.
// Cada condição tem título Gin 12pt e corpo em Sabon; quadros laterais (GoodOT) ficam de fora.
// Uso: npx tsx scripts/importacao/condicoes.mts
import { linhasDaPagina, type Linha } from './blocos.mts';
import { LIVROS, aplicarCorrecoes, caminhoLivro, salvarJson, slug, titulo } from './comum.mts';
import { lerPaginas, type Trecho } from './pdf.mts';

export interface CondicaoDados {
  id: string;
  nome: string;
  descricao: string;
  /** Condições com valor numérico ("assustado 2") */
  temValor: boolean;
  pagina: number;
}

// Condições com valor numérico no Livro Básico ("assustado 2", "morrendo 1"...)
const COM_VALOR = new Set([
  'assustado', 'atordoado', 'condenado', 'desajeitado', 'drenado', 'enfraquecido',
  'enjoado', 'estupefato', 'ferido', 'lento', 'morrendo',
]);

const ehTitulo = (t: Trecho) => t.fonte === 'Gin-Regular' && t.tamanho >= 11.8 && t.tamanho < 13;
const ehCorpo = (t: Trecho) => t.fonte.startsWith('Sabon');

function texto(l: Linha): string {
  return l.trechos
    .filter(ehCorpo)
    .map((t) => (t.fonte.includes('Italic') ? `*${t.texto.trim()}*` : t.texto))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function principal() {
  const livro = LIVROS.LB;
  const paginas = await lerPaginas(caminhoLivro(livro), 619, 626);
  const condicoes: { nome: string; pagina: number; paragrafos: string[] }[] = [];
  let dentro = false;

  for (const pagina of paginas) {
    for (const linha of linhasDaPagina(pagina, { manterTitulos: true })) {
      const primeiro = linha.trechos[0];
      if (primeiro.fonte === 'Taroca' && primeiro.tamanho > 13) {
        const t = linha.trechos.map((x) => x.texto).join(' ');
        if (/Lista de Condições/.test(t)) dentro = true;
        else if (dentro && condicoes.length > 0) dentro = false;
        continue;
      }
      if (!dentro) continue;
      if (ehTitulo(primeiro)) {
        condicoes.push({ nome: linha.trechos.map((t) => t.texto.trim()).join(' '), pagina: pagina.numero, paragrafos: [] });
        continue;
      }
      const atual = condicoes.at(-1);
      const conteudo = texto(linha);
      if (!atual || !conteudo) continue;
      const anterior = atual.paragrafos.at(-1);
      if (anterior === undefined || (linha.recuo >= 6 && /[.!?:]$/.test(anterior))) atual.paragrafos.push(conteudo);
      else atual.paragrafos[atual.paragrafos.length - 1] = `${anterior} ${conteudo}`.replace(/([a-zà-ú])- ([a-zà-ú])/g, '$1$2');
    }
  }

  let lista: CondicaoDados[] = condicoes.map((c) => {
    const descricao = c.paragrafos.join('\n\n');
    return {
      id: slug(c.nome),
      nome: titulo(c.nome.toLocaleLowerCase('pt-BR')),
      descricao,
      temValor: COM_VALOR.has(slug(c.nome)),
      pagina: c.pagina - livro.deslocamento,
    };
  });
  lista = await aplicarCorrecoes('condicoes.json', lista);
  await salvarJson('condicoes.json', lista);
  console.log(`${lista.length} condições`);
  console.log(lista.map((c) => `${c.nome}${c.temValor ? ' [valor]' : ''} (${c.descricao.length})`).join(', '));
}

await principal();
