// Ferramenta de inspeção: imprime os trechos de texto de uma página com
// fonte, tamanho e posição, para calibrar os importadores.
// Uso: npx tsx scripts/importacao/explorar.ts <pdf> <pagina> [pagina-final]
import { lerPaginas } from './pdf.mts';

const [arquivo, inicio, fim] = process.argv.slice(2);

const paginas = await lerPaginas(arquivo, Number(inicio), Number(fim ?? inicio));
for (const pagina of paginas) {
  console.log(`===== página ${pagina.numero} (largura ${pagina.largura})`);
  for (const t of pagina.trechos) {
    console.log(
      `${t.x.toFixed(0).padStart(4)} ${t.y.toFixed(0).padStart(4)} ${t.tamanho.toFixed(1).padStart(5)} ${t.fonte.padEnd(28)} ${t.texto}`,
    );
  }
}
