// Importa os talentos do Livro Básico.
// Uso: npx tsx scripts/importacao/talentos.mts
import type { GrauProficiencia, GrausDeSucesso } from '../../src/tipos/comum.ts';
import type { CategoriaTalento, PreRequisito, Talento } from '../../src/tipos/talento.ts';
import { camposDoBloco, extrairBlocos, type Bloco } from './blocos.mts';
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

const CABECALHO = new Set(['Pré-requisitos', 'Frequência', 'Acionamento', 'Requerimentos', 'Custo']);
const RESULTADOS: Record<string, keyof GrausDeSucesso> = {
  'Sucesso Crítico': 'sucessoCritico',
  Sucesso: 'sucesso',
  Falha: 'falha',
  'Falha Crítica': 'falhaCritica',
};
const ehRotulo = (t: string) => CABECALHO.has(t) || t in RESULTADOS || t === 'Especial' || t === 'Debilitação';

const ANCESTRALIDADES = ['anão', 'elfo', 'gnomo', 'goblin', 'halfling', 'humano', 'meio-elfo', 'meio-orc', 'orc'];
const CLASSES = [
  'alquimista', 'bárbaro', 'bardo', 'campeão', 'clérigo', 'druida', 'feiticeiro',
  'guerreiro', 'ladino', 'mago', 'monge', 'patrulheiro',
];
const GRAUS: Record<string, GrauProficiencia> = { treinado: 1, especialista: 2, mestre: 3, lendário: 4 };

function categoria(tracos: string[]): CategoriaTalento | null {
  if (tracos.includes('arquétipo') || tracos.includes('dedicação')) return 'arquetipo';
  if (tracos.includes('perícia')) return 'pericia';
  if (tracos.includes('geral')) return 'geral';
  if (tracos.some((t) => ANCESTRALIDADES.includes(t))) return 'ancestralidade';
  if (tracos.some((t) => CLASSES.includes(t))) return 'classe';
  return null;
}

const semPontoEVirgula = (t: string) => t.replace(/;$/, '').trim();

function converter(bloco: Bloco, livro: LivroFonte, avisos: string[]): Talento {
  const campos = camposDoBloco(bloco, ehRotulo, CABECALHO);
  const { raridade, tracos } = separarRaridade(normalizarTracos(bloco.tracos));
  const cat = categoria(tracos);
  if (!cat) avisos.push(`${bloco.nome}: categoria indefinida [${tracos.join(', ')}]`);

  const valor = (r: string) => {
    const c = campos.find((c) => c.rotulo === r);
    return c ? semPontoEVirgula(c.texto) : undefined;
  };
  const descricao: string[] = [];
  const resultados: GrausDeSucesso = {};
  const extras: { rotulo: string; texto: string }[] = [];
  for (const c of campos) {
    if (c.rotulo === null) descricao.push(c.texto);
    else if (c.rotulo in RESULTADOS) resultados[RESULTADOS[c.rotulo]] = c.texto;
    else if (c.rotulo === 'Debilitação' || c.rotulo === 'Custo') extras.push({ rotulo: c.rotulo, texto: c.texto });
  }

  const talento: Talento = {
    id: slug(bloco.nome),
    nome: titulo(bloco.nome),
    nivel: bloco.nivel,
    categoria: cat ?? 'classe',
    tracos,
    raridade,
    fonte: { livro: livro.sigla, pagina: bloco.pagina - livro.deslocamento },
    preRequisitos: valor('Pré-requisitos')?.split(/;\s*/).filter(Boolean) ?? [],
    descricao: descricao.join('\n\n'),
  };
  if (bloco.icone) talento.custo = lerCusto(bloco.icone).custo;
  if (valor('Frequência')) talento.frequencia = valor('Frequência');
  if (valor('Acionamento')) talento.acionamento = valor('Acionamento');
  if (valor('Requerimentos')) talento.requisitos = valor('Requerimentos');
  if (valor('Especial')) talento.especial = campos.find((c) => c.rotulo === 'Especial')!.texto;
  if (Object.keys(resultados).length) talento.resultados = resultados;
  if (extras.length) talento.camposExtras = extras;
  return talento;
}

/** Converte os pré-requisitos em regras verificáveis quando o padrão é conhecido. */
function estruturarPreRequisitos(talentos: Talento[]): void {
  const porNome = new Map(talentos.map((t) => [t.nome.toLocaleLowerCase('pt-BR'), t.id]));
  for (const t of talentos) {
    const regras: PreRequisito[] = t.preRequisitos.flatMap((p) =>
      p.split(/,\s*|\s+e\s+(?=(?:treinado|especialista|mestre|lendário)\b)/).map((parte): PreRequisito => {
        const texto = parte.trim();
        const pericia = texto.match(/^(treinado|especialista|mestre|lendário) em (.+)$/i);
        if (pericia) return { tipo: 'pericia', pericia: slug(pericia[2]), grau: GRAUS[pericia[1].toLowerCase()] };
        const id = porNome.get(texto.replace(/\*/g, '').toLocaleLowerCase('pt-BR'));
        if (id) return { tipo: 'talento', talentoId: id };
        return { tipo: 'texto', texto };
      }),
    );
    if (regras.some((r) => r.tipo !== 'texto')) t.regrasPreRequisito = regras;
  }
}

async function principal() {
  const livro = LIVROS.LB;
  const paginas = await lerPaginas(caminhoLivro(livro), 1, 9999);
  const blocos = extrairBlocos(paginas, ['TALENTO']);
  const avisos: string[] = [];
  let talentos = blocos.map((b) => converter(b, livro, avisos));
  // O mesmo talento aparece em várias classes ("Magia de Alcance"): usa a classe no id
  const contagem = Object.groupBy(talentos, (t) => t.id);
  talentos = idsUnicos(
    talentos.map((t) => {
      if (contagem[t.id]!.length === 1) return t;
      const dono = t.tracos.find((tr) => CLASSES.includes(tr) || ANCESTRALIDADES.includes(tr));
      return dono ? { ...t, id: `${t.id}-${slug(dono)}` } : t;
    }),
  );
  estruturarPreRequisitos(talentos);
  talentos = await aplicarCorrecoes('talentos.json', talentos);
  talentos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  await salvarJson('talentos.json', talentos);

  const porCategoria = Object.groupBy(talentos, (t) => t.categoria);
  console.log(
    `${talentos.length} talentos:`,
    Object.entries(porCategoria).map(([c, l]) => `${c}=${l!.length}`).join(' '),
  );
  if (avisos.length) console.log(`\n${avisos.length} avisos:\n- ${avisos.join('\n- ')}`);
}

await principal();
