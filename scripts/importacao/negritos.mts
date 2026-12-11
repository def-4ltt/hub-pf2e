// Lista os negritos de início de linha dentro dos blocos, com contagem.
// Ajuda a descobrir rótulos que o parser ainda não conhece.
// Uso: npx tsx scripts/importacao/negritos.mts MAGIA,FOCO,RITUAL,"TRUQUE MÁGICO"
import { extrairBlocos } from './blocos.mts';
import { LIVROS, caminhoLivro } from './comum.mts';
import { lerPaginas } from './pdf.mts';

const tipos = process.argv[2].split(',');
const paginas = await lerPaginas(caminhoLivro(LIVROS.LB), 1, 9999);
const contagem = new Map<string, number>();
for (const b of extrairBlocos(paginas, tipos)) {
  for (const l of b.linhas) {
    for (const t of l.trechos) {
      if (!t.fonte.includes('Bold') || t.fonte.includes('CondBold')) continue;
      const chave = t.texto.trim();
      contagem.set(chave, (contagem.get(chave) ?? 0) + 1);
    }
  }
}
console.log([...contagem].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}\t${k}`).join('\n'));
