// Mostra as linhas de um bloco com página, coluna e recuo.
// Uso: npx tsx scripts/importacao/depurar-bloco.mts <pagina-inicial> <pagina-final> "<NOME>"
import { extrairBlocos } from './blocos.mts';
import { LIVROS, caminhoLivro } from './comum.mts';
import { lerPaginas } from './pdf.mts';

const [inicio, fim, nome] = process.argv.slice(2);
const paginas = await lerPaginas(caminhoLivro(LIVROS.LB), Number(inicio), Number(fim));
const bloco = extrairBlocos(paginas, ['MAGIA', 'TRUQUE MÁGICO', 'FOCO', 'RITUAL', 'TALENTO']).find((b) => b.nome === nome);
if (!bloco) throw new Error('bloco não encontrado');
console.log(bloco.tipo, bloco.nivel, bloco.nome, bloco.tracos);
for (const l of bloco.linhas) {
  console.log(
    `p${l.pagina} c${l.coluna} r${l.recuo.toFixed(0).padStart(3)} |`,
    l.trechos.map((t) => (t.fonte.includes('Bold') ? `**${t.texto}**` : t.texto)).join('·'),
  );
}
