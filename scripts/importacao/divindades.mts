// Importa as divindades do capítulo "Era dos Presságios Perdidos" do Livro Básico (p. 437–440).
// Cada divindade: "Nome (TT)", descrição, Éditos, Anátema, Tendências dos Seguidores e
// os Benefícios dos Devotos (fonte, perícia, arma, domínios e magias de clérigo).
// Uso: npx tsx scripts/importacao/divindades.mts
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { linhasDaPagina } from './blocos.mts';
import { LIVROS, PASTA_DADOS, aplicarCorrecoes, caminhoLivro, salvarJson, slug } from './comum.mts';
import { lerPaginas } from './pdf.mts';

export interface DivindadeDados {
  id: string;
  nome: string;
  tendencia: string;
  descricao: string;
  editos: string;
  anatema: string;
  tendenciasSeguidores: string[];
  fonteDivina: ('curar' | 'ferir')[];
  /** Ids das perícias; mais de uma = o devoto escolhe (Shelyn) */
  periciasDivinas: string[];
  armaFavorecida: string;
  dominios: string[];
  magiasClerigo: { nivel: number; nome: string; id?: string }[];
  pagina: number;
}

const CABECALHO = /^([\p{L}][\p{L}\s'-]+?) \((OB|NB|CB|ON|N|CN|OM|NM|CM)\)$/u;
const ROTULOS = ['Éditos', 'Anátema', 'Tendências dos Seguidores', 'Fonte Divina', 'Perícia Divina', 'Arma Favorecida', 'Domínios', 'Magias de Clérigo'];
const PERICIAS: Record<string, string> = {
  acrobatismo: 'acrobatismo', arcanismo: 'arcanismo', atletismo: 'atletismo', diplomacia: 'diplomacia',
  dissimulacao: 'dissimulacao', furtividade: 'furtividade', intimidacao: 'intimidacao', ladroagem: 'ladroagem',
  manufatura: 'manufatura', medicina: 'medicina', natureza: 'natureza', ocultismo: 'ocultismo',
  performance: 'performance', religiao: 'religiao', sobrevivencia: 'sobrevivencia', sociedade: 'sociedade',
};

// Nomes em caixa alta no PDF ("CALÍSTRIA") voltam ao formato de título
const tituloNome = (t: string) =>
  t === t.toUpperCase() ? t.toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : t;

async function principal() {
  const livro = LIVROS.LB;
  const magias = JSON.parse(await readFile(path.join(PASTA_DADOS, 'magias.json'), 'utf8')) as { id: string; nome: string }[];
  const idMagia = new Map(magias.map((m) => [slug(m.nome), m.id]));
  const paginas = await lerPaginas(caminhoLivro(livro), 437 + livro.deslocamento, 440 + livro.deslocamento);

  const brutas: { nome: string; tendencia: string; pagina: number; partes: string[] }[] = [];
  for (const pagina of paginas) {
    for (const linha of linhasDaPagina(pagina, { manterTitulos: true })) {
      const texto = linha.trechos
        .map((t) => (/Bold/.test(t.fonte) ? `§${t.texto.trim()}§` : t.texto))
        .join(' ')
        .replace(/§\s*§/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!texto) continue;
      const cab = texto.replace(/§/g, '').match(CABECALHO);
      if (cab) {
        brutas.push({ nome: tituloNome(cab[1].trim()), tendencia: cab[2], pagina: pagina.numero - livro.deslocamento, partes: [] });
        continue;
      }
      brutas.at(-1)?.partes.push(texto);
    }
  }

  const divindades: DivindadeDados[] = brutas.map((b) => {
    const corrido = b.partes.join(' ').replace(/§?Fés e Filosofias§?.*$/, '').replace(/(\p{L})- (\p{L})/gu, '$1$2');
    const campos: Record<string, string> = {};
    const re = new RegExp(`§(${ROTULOS.join('|')})§`, 'g');
    const cortes = [...corrido.matchAll(re)];
    const descricao = corrido.slice(0, cortes[0]?.index ?? corrido.length);
    cortes.forEach((m, i) => {
      const fim = cortes[i + 1]?.index ?? corrido.length;
      campos[m[1]] = corrido.slice(m.index! + m[0].length, fim);
    });
    const limpar = (t = '') =>
      t.replace(/§/g, '').replace(/b enefícios dos devotos/gi, '').replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim();
    if (process.env.DEPURAR === b.nome) console.log(JSON.stringify(campos, null, 1));
    // "1º: cativar , 4º: sugestão , 6º: despistar" (a vírgula às vezes some na quebra de linha)
    const listaMagias = limpar(campos['Magias de Clérigo']).split(/(\d+)º:/).slice(1);
    const magiasClerigo = [];
    for (let i = 0; i < listaMagias.length; i += 2) {
      const nome = listaMagias[i + 1].replace(/,\s*$/, '').trim();
      const id = idMagia.get(slug(nome));
      magiasClerigo.push({ nivel: Number(listaMagias[i]), nome, ...(id ? { id } : {}) });
    }
    return {
      id: slug(b.nome),
      nome: b.nome,
      tendencia: b.tendencia,
      descricao: limpar(descricao),
      editos: limpar(campos['Éditos']),
      anatema: limpar(campos['Anátema']),
      tendenciasSeguidores: limpar(campos['Tendências dos Seguidores']).split(/\s*,\s*/).filter(Boolean),
      fonteDivina: (['curar', 'ferir'] as const).filter((f) => limpar(campos['Fonte Divina']).includes(f)),
      periciasDivinas: Object.values(PERICIAS).filter((id) => slug(limpar(campos['Perícia Divina'])).split('-').includes(id)),
      armaFavorecida: limpar(campos['Arma Favorecida']),
      dominios: limpar(campos['Domínios']).split(/\s*,\s*/).filter(Boolean),
      magiasClerigo,
      pagina: b.pagina,
    };
  });

  const finais = await aplicarCorrecoes('divindades.json', divindades);
  await salvarJson('divindades.json', finais);
  console.log(`${finais.length} divindades`);
  for (const d of finais) {
    const faltas = [!d.editos && 'éditos', !d.fonteDivina.length && 'fonte', !d.periciasDivinas.length && 'perícia', !d.armaFavorecida && 'arma', d.dominios.length !== 4 && 'domínios', (d.magiasClerigo.length < 3 || d.magiasClerigo.some((m) => !m.id)) && 'magias'].filter(Boolean);
    if (faltas.length) console.log(`  - ${d.nome} (p. ${d.pagina}): revisar ${faltas.join(', ')}`);
  }
}

await principal();
