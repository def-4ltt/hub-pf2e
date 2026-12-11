// Importa as biografias do Livro Básico.
// O texto de regras é padronizado, então atributos, perícias e talento saem
// de expressões regulares sobre a descrição.
// Uso: npx tsx scripts/importacao/biografias.mts
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Atributo } from '../../src/tipos/comum.ts';
import type { Biografia } from '../../src/tipos/opcoes.ts';
import type { Talento } from '../../src/tipos/talento.ts';
import { PERICIAS } from '../../src/regras/pericias.ts';
import { camposDoBloco, extrairBlocos } from './blocos.mts';
import {
  LIVROS,
  PASTA_DADOS,
  aplicarCorrecoes,
  caminhoLivro,
  idsUnicos,
  salvarJson,
  slug,
  titulo,
} from './comum.mts';
import { lerPaginas } from './pdf.mts';

const ATRIBUTOS: Record<string, Atributo> = {
  força: 'for', destreza: 'des', constituição: 'con', inteligência: 'int', sabedoria: 'sab', carisma: 'car',
};

async function principal() {
  const livro = LIVROS.LB;
  const talentos = JSON.parse(await readFile(path.join(PASTA_DADOS, 'talentos.json'), 'utf8')) as Talento[];
  const talentoPorNome = new Map(talentos.map((t) => [t.nome.toLocaleLowerCase('pt-BR'), t.id]));

  const paginas = await lerPaginas(caminhoLivro(livro), 1, 9999);
  // Tabelas de progressão de classe também têm "BIOGRAFIA" no cabeçalho: exige nome com letras
  const blocos = extrairBlocos(paginas, ['BIOGRAFIA']).filter((b) => /\p{L}{3}/u.test(b.nome) && !/\d/.test(b.nome));
  const avisos: string[] = [];

  let biografias: Biografia[] = blocos.map((bloco) => {
    const texto = camposDoBloco(bloco, () => false, new Set())
      .map((c) => c.texto)
      .join('\n\n');
    const nome = titulo(bloco.nome);
    const plano = texto.replace(/\*/g, '');

    const atributos = plano.match(/aplicada em (\p{L}+) ou (\p{L}+)/u);
    const aumentosOpcoes = atributos
      ? [atributos[1], atributos[2]].map((a) => ATRIBUTOS[a.toLowerCase()]).filter(Boolean)
      : [];
    if (aumentosOpcoes.length !== 2) avisos.push(`${nome}: atributos não reconhecidos`);

    // Frases de treinamento: "Você é treinado nas perícias X e Saber de Y."
    const frases = plano.split(/(?<=\.)\s+/).filter((f) => /treinad[oa]/.test(f));
    const semSaber = (f: string) => f.replace(/Saber[^,.]*/g, '');
    const periciasTreinadas: string[] = [];
    const periciasEscolha: string[] = [];
    for (const frase of frases) {
      const achadas = PERICIAS.filter((p) => new RegExp(`(?<!Saber de )\\b${p.nome}\\b`).test(semSaber(frase))).map((p) => p.id);
      if (achadas.length > 1 && / ou /.test(semSaber(frase))) periciasEscolha.push(...achadas);
      else periciasTreinadas.push(...achadas);
    }

    // "Saber de Escrita"/"Saber Acadêmico" → fixo; "Saber de Guerra ou Saber de Leis" → opções;
    // "Saber relacionado a um terreno..." → tema livre
    let saber: Biografia['saber'] = null;
    const textoSaber = frases.join(' ');
    // "relacionado a ... (como Saber de Cavernas ...)": os nomes são só exemplos
    const livre = textoSaber.match(/Saber (relacionad[oa][^.]*)/)?.[1];
    const fixos = [...textoSaber.matchAll(/Saber (?:(?:de|da|do|dos|das) )?\p{Lu}\p{L}*(?: \p{Lu}\p{L}*)*/gu)].map((m) => m[0]);
    if (livre) saber = { nome: `Saber ${livre.trim()}`, escolha: true };
    else if (fixos.length > 1) saber = { nome: fixos.join(' ou '), escolha: true, opcoes: fixos };
    else if (fixos.length === 1) saber = { nome: fixos[0], escolha: false };
    if (!saber) avisos.push(`${nome}: Saber não reconhecido em "${textoSaber}"`);

    // Talento: o nome mais longo do compêndio que inicia o texto ("Certeza para Atletismo" → Certeza)
    const talentoNome = plano.match(/talento de perícia ([^.]+?)\s*(?:\(|\.)/)?.[1]?.trim() ?? null;
    let talentoId: string | null = null;
    let talentoEscolha: string | undefined;
    if (talentoNome) {
      const minusculo = talentoNome.toLocaleLowerCase('pt-BR');
      const candidato = [...talentoPorNome.keys()]
        .filter((n) => minusculo === n || minusculo.startsWith(`${n} `))
        .sort((a, b) => b.length - a.length)[0];
      if (candidato) {
        talentoId = talentoPorNome.get(candidato)!;
        const resto = talentoNome.slice(candidato.length).replace(/^\s*(para|em)\s+/, '').trim();
        if (resto) talentoEscolha = resto;
      }
    }
    if (!talentoId) avisos.push(`${nome}: talento "${talentoNome}" não encontrado`);

    return {
      id: slug(bloco.nome),
      nome,
      tracos: [],
      raridade: 'comum',
      fonte: { livro: livro.sigla, pagina: bloco.pagina - livro.deslocamento },
      descricao: texto,
      aumentosOpcoes,
      periciasTreinadas,
      periciasEscolha,
      saber,
      talentoId,
      talentoNome,
      ...(talentoEscolha ? { talentoEscolha } : {}),
    } satisfies Biografia;
  });

  biografias = await aplicarCorrecoes('biografias.json', idsUnicos(biografias));
  biografias.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  await salvarJson('biografias.json', biografias);
  console.log(`${biografias.length} biografias`);
  if (avisos.length) console.log(`\n${avisos.length} avisos:\n- ${avisos.join('\n- ')}`);
}

await principal();
