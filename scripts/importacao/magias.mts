// Importa magias, truques, magias de foco e rituais do Livro Básico.
// Uso: npx tsx scripts/importacao/magias.mts
import type { EscolaMagia, GrausDeSucesso, Salvamento, Tradicao } from '../../src/tipos/comum.ts';
import type { CategoriaMagia, ComponenteMagia, Elevacao, Magia } from '../../src/tipos/magia.ts';
import { camposDoBloco, extrairBlocos, type Bloco, type Campo } from './blocos.mts';
import {
  LIVROS,
  aplicarCorrecoes,
  caminhoLivro,
  idsUnicos,
  lerCusto,
  normalizarTracos,
  salvarJson,
  separarRaridade,
  slug,
  titulo,
  type LivroFonte,
} from './comum.mts';
import { lerPaginas } from './pdf.mts';

const CABECALHO = new Set([
  'Tradições', 'Tradição', 'Execução', 'Distância', 'Área', 'Alvos', 'Alvo', 'Salvamento',
  'Duração', 'Requerimentos', 'Acionamento', 'Custo', 'Conjuradores Secundários',
  'Teste Primário', 'Testes Secundários', 'Domínio',
]);
const RESULTADOS: Record<string, keyof GrausDeSucesso> = {
  'Sucesso Crítico': 'sucessoCritico',
  Sucesso: 'sucesso',
  Falha: 'falha',
  'Falha Crítica': 'falhaCritica',
};
const PRINCIPAIS = new Set(['Tradições', 'Tradição', 'Execução', 'Distância', 'Área', 'Alvos', 'Alvo', 'Salvamento', 'Duração']);

const ESCOLAS: Record<string, EscolaMagia> = {
  abjuração: 'abjuracao', adivinhação: 'adivinhacao', conjuração: 'conjuracao', encantamento: 'encantamento',
  evocação: 'evocacao', ilusão: 'ilusao', necromancia: 'necromancia', transmutação: 'transmutacao',
};
const TRADICOES: Record<string, Tradicao> = { arcana: 'arcana', divina: 'divina', ocultista: 'ocultista', primal: 'primal' };
const SALVAMENTOS: Record<string, Salvamento> = { fortitude: 'fortitude', reflexos: 'reflexos', vontade: 'vontade' };
const CATEGORIAS: Record<string, CategoriaMagia> = {
  MAGIA: 'magia', 'TRUQUE MÁGICO': 'truque', FOCO: 'foco', RITUAL: 'ritual',
};

function ehRotulo(texto: string): boolean {
  return (
    CABECALHO.has(texto) ||
    texto in RESULTADOS ||
    /^Elevada \((\+\d+|\d+º)\)$/.test(texto) ||
    /^Estágio \d+$/.test(texto)
  );
}

const semPontoEVirgula = (t: string) => t.replace(/;$/, '').trim();

function converter(bloco: Bloco, livro: LivroFonte, avisos: string[]): Magia {
  const campos = camposDoBloco(bloco, ehRotulo, CABECALHO);

  const tracosBrutos = normalizarTracos(bloco.tracos);
  const { raridade, tracos } = separarRaridade(tracosBrutos);
  const escola = tracos.map((t) => ESCOLAS[t]).find(Boolean);
  if (!escola) avisos.push(`${bloco.nome}: sem escola nos traços [${tracos.join(', ')}]`);

  const valor = (rotulo: string) => campos.find((c) => c.rotulo === rotulo)?.texto;
  const descricao: string[] = [];
  const resultados: GrausDeSucesso = {};
  const elevacoes: { rotulo: string; texto: string }[] = [];
  const extras: { rotulo: string; texto: string }[] = [];

  for (const c of campos as Campo[]) {
    if (c.rotulo === null) descricao.push(c.texto);
    else if (c.rotulo in RESULTADOS) resultados[RESULTADOS[c.rotulo]] = c.texto;
    else if (c.rotulo.startsWith('Elevada')) elevacoes.push(c as { rotulo: string; texto: string });
    else if (!PRINCIPAIS.has(c.rotulo)) extras.push({ rotulo: c.rotulo, texto: semPontoEVirgula(c.texto) });
  }

  const execucaoTexto = semPontoEVirgula(valor('Execução') ?? '');
  const { custo, resto } = lerCusto(execucaoTexto);
  if (!custo && bloco.tipo !== 'RITUAL') avisos.push(`${bloco.nome}: execução não reconhecida "${execucaoTexto}"`);
  const componentes = (['material', 'somático', 'verbal', 'foco'] as const)
    .filter((c) => new RegExp(`\\b${c}\\b`).test(resto))
    .map((c) => (c === 'somático' ? 'somatico' : c) as ComponenteMagia);

  const tradicoes = (valor('Tradições') ?? valor('Tradição') ?? '')
    .split(/,\s*|\s+e\s+/)
    .map((t) => TRADICOES[semPontoEVirgula(t).toLowerCase()])
    .filter(Boolean);

  const salvamentoTexto = valor('Salvamento');
  const salvamentoTipo = salvamentoTexto && SALVAMENTOS[salvamentoTexto.split(/\s/)[0].toLowerCase()];
  const duracao = valor('Duração') && semPontoEVirgula(valor('Duração')!);

  let elevada: Elevacao | undefined;
  if (elevacoes.length) {
    const intervalo = elevacoes[0].rotulo.match(/\(\+(\d+)\)/);
    elevada = intervalo
      ? { tipo: 'intervalo', passo: Number(intervalo[1]), texto: elevacoes[0].texto }
      : {
          tipo: 'fixa',
          niveis: elevacoes.map((e) => ({ nivel: Number(e.rotulo.match(/(\d+)º/)?.[1]), texto: e.texto })),
        };
  }

  const magia: Magia = {
    id: slug(bloco.nome),
    nome: titulo(bloco.nome),
    categoria: CATEGORIAS[bloco.tipo],
    nivel: bloco.nivel,
    tracos,
    raridade,
    fonte: { livro: livro.sigla, pagina: bloco.pagina - livro.deslocamento },
    tradicoes,
    escola: escola ?? 'evocacao',
    execucao: { custo: custo ?? { tipo: 'tempo', texto: execucaoTexto || '—' }, componentes },
    sustentada: /sustentada/i.test(duracao ?? ''),
    descricao: descricao.join('\n\n'),
  };
  if (valor('Distância')) magia.distancia = semPontoEVirgula(valor('Distância')!);
  if (valor('Área')) magia.area = semPontoEVirgula(valor('Área')!);
  const alvos = valor('Alvos') ?? valor('Alvo');
  if (alvos) magia.alvos = semPontoEVirgula(alvos);
  if (salvamentoTipo) magia.salvamento = { tipo: salvamentoTipo, basico: /básico/.test(salvamentoTexto!) };
  if (duracao) magia.duracao = duracao;
  if (Object.keys(resultados).length) magia.resultados = resultados;
  if (elevada) magia.elevada = elevada;
  if (extras.length) magia.camposExtras = extras;
  return magia;
}

async function principal() {
  const livro = LIVROS.LB;
  const paginas = await lerPaginas(caminhoLivro(livro), 1, 9999);
  const blocos = extrairBlocos(paginas, Object.keys(CATEGORIAS));
  const avisos: string[] = [];
  let magias = idsUnicos(blocos.map((b) => converter(b, livro, avisos)));
  magias = await aplicarCorrecoes('magias.json', magias);
  magias.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  await salvarJson('magias.json', magias);

  const porCategoria = Object.groupBy(magias, (m) => m.categoria);
  console.log(
    `${magias.length} magias:`,
    Object.entries(porCategoria).map(([c, l]) => `${c}=${l!.length}`).join(' '),
  );
  if (avisos.length) console.log(`\n${avisos.length} avisos:\n- ${avisos.join('\n- ')}`);
}

await principal();
