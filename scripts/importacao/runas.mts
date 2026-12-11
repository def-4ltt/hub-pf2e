// Importa as runas do Livro Básico (p. 590–595): fundamentais (potência, impactante,
// resiliente) e de propriedade, para a Forja. Reaproveita o conversor de itens.
// Uso: npx tsx scripts/importacao/runas.mts
import type { Runa } from '../../src/tipos/item.ts';
import { extrairBlocos } from './blocos.mts';
import { LIVROS, aplicarCorrecoes, caminhoLivro, idsUnicos, salvarJson } from './comum.mts';
import { converter } from './itens.mts';
import { lerPaginas } from './pdf.mts';

const FUNDAMENTAIS = new Set(['potencia-de-arma', 'impactante', 'potencia-de-armadura', 'resiliente']);

async function principal() {
  const livro = LIVROS.LB;
  const paginas = await lerPaginas(caminhoLivro(livro), 590 + livro.deslocamento, 596 + livro.deslocamento);
  const blocos = extrairBlocos(paginas, ['RUNA']).filter((b) => b.tipo === 'RUNA');
  let runas: Runa[] = idsUnicos(
    blocos.map((b) => {
      const item = converter(b);
      const uso = item.uso ?? '';
      return {
        id: item.id,
        nome: item.nome,
        nivel: item.nivel,
        alvo: /armadura/.test(uso) ? 'armadura' : 'arma',
        fundamental: FUNDAMENTAIS.has(item.id),
        tracos: item.tracos,
        raridade: item.raridade,
        fonte: item.fonte,
        descricao: item.descricao,
        uso,
        preco: item.preco,
        ...(item.ativacao ? { ativacao: item.ativacao } : {}),
        ...(item.variantes ? { variantes: item.variantes } : {}),
      } satisfies Runa;
    }),
  );
  runas = await aplicarCorrecoes('runas.json', runas);
  runas.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  await salvarJson('runas.json', runas);
  const porAlvo = Object.groupBy(runas, (r) => r.alvo);
  console.log(`${runas.length} runas: arma=${porAlvo.arma?.length ?? 0} armadura=${porAlvo.armadura?.length ?? 0}`);
  const suspeitas = runas.filter((r) => !r.descricao || !r.uso || (r.preco === null && !r.variantes?.every((v) => v.preco !== null)));
  if (suspeitas.length) console.log(`\n${suspeitas.length} para revisar:\n- ${suspeitas.map((r) => `${r.nome} (p. ${r.fonte.pagina})`).join('\n- ')}`);
}

await principal();
