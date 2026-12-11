// Mostra o corte de colunas escolhido para cada página de um intervalo.
// Uso: npx tsx scripts/importacao/cortes.mts <inicio> <fim>
import { acharCorteDeColunas } from './blocos.mts';
import { LIVROS, caminhoLivro } from './comum.mts';
import { lerPaginas } from './pdf.mts';

const [inicio, fim] = process.argv.slice(2).map(Number);
for (const p of await lerPaginas(caminhoLivro(LIVROS.LB), inicio, fim)) {
  const uteis = p.trechos.filter((t) => !/^(Taroca|Gin|Times)/.test(t.fonte));
  const linhas: string[] = [];
  for (let x = Math.round(p.largura * 0.3); x <= p.largura * 0.8; x += 10) {
    const n = uteis.filter((t) => t.x < x - 3 && t.x + t.largura > x + 3).length;
    linhas.push(`${x}:${n}`);
  }
  console.log(`p${p.numero} corte=${acharCorteDeColunas(uteis, p.largura)} | ${linhas.join(' ')}`);
}
