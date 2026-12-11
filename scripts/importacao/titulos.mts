// Lista títulos grandes (Taroca) por página, para mapear capítulos.
// Uso: npx tsx scripts/importacao/titulos.mts <inicio> <fim> [tamanho-minimo]
import { LIVROS, caminhoLivro } from './comum.mts';
import { lerPaginas } from './pdf.mts';

const [inicio, fim, minimo = '14'] = process.argv.slice(2);
for (const p of await lerPaginas(caminhoLivro(LIVROS.LB), Number(inicio), Number(fim))) {
  for (const t of p.trechos) {
    if (t.fonte === 'Taroca' && t.tamanho >= Number(minimo) && t.y > 45) console.log(`p${p.numero} ${t.tamanho.toFixed(0)} ${t.texto}`);
  }
}
