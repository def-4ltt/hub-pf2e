// Importa os itens do capítulo de Tesouros do Livro Básico (p. 531–617):
// itens alquímicos, consumíveis, runas, itens permanentes, cajados, varinhas...
// Itens com graus ("Tipo menor; Nível 1; Preço 3 po") viram variantes.
// Uso: npx tsx scripts/importacao/itens.mts
import type { ItemCompendio, VarianteItem } from '../../src/tipos/item.ts';
import { camposDoBloco, extrairBlocos, type Bloco } from './blocos.mts';
import { LIVROS, aplicarCorrecoes, caminhoLivro, idsUnicos, normalizarTracos, salvarJson, separarRaridade, slug, titulo } from './comum.mts';
import { lerPaginas } from './pdf.mts';

const CABECALHO = new Set(['Preço', 'Uso', 'Volume', 'Ativação', 'Acesso', 'Ingredientes', 'Requerimentos', 'Frequência', 'Acionamento']);
/** Rótulos guardados em campos próprios; os demais (Acionamento, Requerimentos...) ficam no texto */
const SEPARADOS = new Set(['Preço', 'Uso', 'Volume', 'Ativação', 'Acesso']);
const CORPO = new Set(['Tipo', 'Efeito', 'Benefício', 'Desvantagem', 'Fabricação', 'Salvamento', 'Duração Máxima']);
const ehRotulo = (t: string) => CABECALHO.has(t) || CORPO.has(t) || /^Estágio \d/.test(t) || /^(Sucesso|Falha)/.test(t);

/** "3 po", "1.600 po", "5 pp" → peças de ouro */
function preco(texto?: string): number | null {
  const m = texto?.match(/([\d.]+)\s*(po|pp|pc|pl)/);
  if (!m) return null;
  const valor = Number(m[1].replace(/\./g, ''));
  return { pc: valor / 100, pp: valor / 10, po: valor, pl: valor * 10 }[m[2] as 'po'];
}

function categoria(tracos: string[]): ItemCompendio['categoria'] {
  if (tracos.includes('alquímico')) return 'alquimico';
  if (tracos.includes('consumível')) return 'consumivel';
  return 'permanente';
}

export function converter(bloco: Bloco): ItemCompendio {
  const campos = camposDoBloco(bloco, ehRotulo, CABECALHO);
  const { raridade, tracos } = separarRaridade(normalizarTracos(bloco.tracos));
  const valor = (r: string) => campos.find((c) => c.rotulo === r)?.texto.replace(/;$/, '').trim();

  const descricao: string[] = [];
  const variantes: VarianteItem[] = [];
  for (const c of campos) {
    // Preço de uma variante: "160 po" seguido do texto da variante
    if (c.rotulo === 'Preço' && variantes.length) {
      const v = variantes.at(-1)!;
      v.preco ??= preco(c.texto);
      const resto = c.texto.replace(/^[^;]*?(po|pp|pc|pl)\b;?\s*/, '').trim();
      v.texto = [v.texto, resto].filter(Boolean).join('\n\n');
      continue;
    }
    if (SEPARADOS.has(c.rotulo ?? '')) continue;
    if (c.rotulo === 'Tipo') {
      // "menor; Nível 1; Preço 3 po" (os outros rótulos vêm grudados no texto)
      const t = c.texto.replace(/\*+/g, '');
      variantes.push({
        tipo: t.split(';')[0].trim(),
        nivel: Number(t.match(/Nível (\d+)/)?.[1] ?? bloco.nivel),
        preco: preco(t.match(/Preço ([^;]+)/)?.[1]),
        texto: t.replace(/^[^;]*;?\s*(Nível \d+;?\s*)?(Preço [^;]*?(po|pp|pc|pl)\b;?\s*)?/, '').trim(),
      });
      continue;
    }
    const texto = c.rotulo ? `**${c.rotulo}** ${c.texto}` : c.texto;
    const ultima = variantes.at(-1);
    if (ultima) ultima.texto = [ultima.texto, texto].filter(Boolean).join('\n\n');
    else descricao.push(texto);
  }

  const item: ItemCompendio = {
    id: slug(bloco.nome),
    nome: titulo(bloco.nome),
    nivel: bloco.nivel,
    categoria: categoria(tracos),
    tracos,
    raridade,
    fonte: { livro: 'LB', pagina: bloco.pagina - LIVROS.LB.deslocamento },
    descricao: descricao.join('\n\n'),
    preco: preco(valor('Preço')),
  };
  if (valor('Uso')) item.uso = valor('Uso');
  if (valor('Volume')) item.volume = valor('Volume');
  if (valor('Ativação')) item.ativacao = valor('Ativação');
  if (valor('Acesso')) item.acesso = valor('Acesso');
  if (variantes.length) item.variantes = variantes;
  return item;
}

async function principal() {
  const livro = LIVROS.LB;
  const paginas = await lerPaginas(caminhoLivro(livro), 531 + livro.deslocamento, 617 + livro.deslocamento);
  const blocos = extrairBlocos(paginas, ['ITEM']);
  let itens = idsUnicos(blocos.map(converter));
  itens = await aplicarCorrecoes('itens.json', itens);
  itens.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  await salvarJson('itens.json', itens);
  const porCategoria = Object.groupBy(itens, (i) => i.categoria);
  console.log(`${itens.length} itens:`, Object.entries(porCategoria).map(([c, l]) => `${c}=${l!.length}`).join(' '));
  const suspeitos = itens.filter((i) => !i.descricao || (i.preco === null && !i.variantes));
  if (suspeitos.length) console.log(`\n${suspeitos.length} para revisar:\n- ${suspeitos.map((i) => `${i.nome} (p. ${i.fonte.pagina})`).join('\n- ')}`);
}

// Só importa quando executado diretamente (o importador de runas reaproveita o conversor)
if (process.argv[1]?.endsWith('itens.mts')) await principal();
