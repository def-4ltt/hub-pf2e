// Importa as criaturas de um Bestiário.
// O bloco de estatísticas é recortado pela geometria do cabeçalho
// ("NOME ... CRIATURA N"): mesma faixa horizontal, do cabeçalho para baixo.
// Uso: npx tsx scripts/importacao/bestiario.mts [B1|B2]
import type { Atributo, Tamanho, Tendencia, Tradicao } from '../../src/tipos/comum.ts';
import type { ConjuracaoCriatura, Criatura, Golpe, HabilidadeCriatura, ValorComNota } from '../../src/tipos/criatura.ts';
import type { Magia } from '../../src/tipos/magia.ts';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ICONES } from './blocos.mts';
import {
  LIVROS,
  PASTA_DADOS,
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
import { lerPaginas, type Pagina, type Trecho } from './pdf.mts';

// ---------------------------------------------------------------------------
// Recorte dos blocos

interface LinhaBloco {
  trechos: Trecho[];
  recuo: number;
}

interface BlocoCriatura {
  nome: string;
  nivel: number;
  pagina: number;
  tracos: string[];
  linhas: LinhaBloco[];
  /** Faixa horizontal do bloco, para continuar na página seguinte */
  x0: number;
  x1: number;
  /** O bloco foi até o pé da página */
  chegouAoFim: boolean;
}

const ehCabecalho = (t: Trecho) => t.fonte.includes('CondBold') && t.tamanho >= 10 && t.tamanho < 13;
const ehTraco = (t: Trecho) => t.fonte.includes('CondBold') && t.tamanho < 8;
const ehCorpo = (t: Trecho) => t.fonte.startsWith('GoodOT') && !t.fonte.includes('CondBold') && t.tamanho < 9.2;
const FIM_DA_PAGINA = 690;

function agruparLinhas(trechos: Trecho[]): LinhaBloco[] {
  const ordenados = [...trechos].sort((a, b) => a.y - b.y || a.x - b.x);
  const linhas: Trecho[][] = [];
  for (const t of ordenados) {
    const ultima = linhas.at(-1);
    if (ultima && Math.abs(ultima[0].y - t.y) <= 2) ultima.push(t);
    else linhas.push([t]);
  }
  const margem = Math.min(...ordenados.map((t) => t.x));
  return linhas.map((l) => {
    const ord = l.sort((a, b) => a.x - b.x);
    return { trechos: ord, recuo: ord[0].x - margem };
  });
}

function blocosDaPagina(pagina: Pagina): BlocoCriatura[] {
  const cabecalhos: { nome: string; nivel: number; x0: number; x1: number; y: number }[] = [];
  const grandes = pagina.trechos.filter(ehCabecalho);
  for (const t of grandes) {
    const m = t.texto.trim().match(/^CRIATURA (-?\d+)$/);
    if (!m) continue;
    // Nome: trechos de cabeçalho na mesma linha, à esquerda do marcador
    const nomeTrechos = grandes.filter((g) => Math.abs(g.y - t.y) < 2 && g.x < t.x).sort((a, b) => a.x - b.x);
    if (nomeTrechos.length === 0) continue;
    // Faixa horizontal: a coluna inteira (o texto contorna ilustrações), mas
    // blocos estreitos à esquerda não invadem a coluna da direita
    const meio = pagina.largura / 2;
    const direita = t.x + t.largura;
    const x0 = nomeTrechos[0].x < meio - 10 ? 40 : meio - 24;
    const x1 = nomeTrechos[0].x < meio - 10 && direita < meio + 100 ? direita + 15 : pagina.largura - 38;
    cabecalhos.push({ nome: nomeTrechos.map((g) => g.texto.trim()).join(' '), nivel: Number(m[1]), x0, x1, y: t.y });
  }

  // Quadros laterais (título em negrito ~9,5pt) não fazem parte dos blocos
  // A faixa do quadro vai da esquerda do título até um pouco além do seu fim
  const quadros = pagina.trechos
    .filter((t) => t.fonte === 'GoodOT-Bold' && t.tamanho >= 9.3 && t.tamanho < 11)
    .map((t) => ({ x0: t.x - 15, x1: t.x + t.largura + 12, y: t.y - 2 }));
  const emQuadro = (t: Trecho) => quadros.some((q) => t.x >= q.x0 && t.x < q.x1 && t.y >= q.y && t.y < q.y + 300);

  return cabecalhos.map((c) => {
    // Termina no próximo cabeçalho que se sobrepõe horizontalmente
    const fim =
      cabecalhos
        .filter((o) => o.y > c.y && o.x0 < c.x1 && o.x1 > c.x0)
        .map((o) => o.y - 3)
        .sort((a, b) => a - b)[0] ?? 755;
    const dentro = pagina.trechos.filter(
      (t) => t.y > c.y + 2 && t.y < fim && t.x >= c.x0 && t.x < c.x1 && !emQuadro(t),
    );
    const tracos = dentro.filter(ehTraco);
    const corpo = dentro.filter((t) => ehCorpo(t) || t.fonte.includes('Icons'));
    const ultimoY = Math.max(0, ...corpo.map((t) => t.y));
    return {
      nome: c.nome,
      nivel: c.nivel,
      pagina: pagina.numero,
      tracos: tracos.sort((a, b) => a.y - b.y || a.x - b.x).map((t) => t.texto.trim()),
      linhas: corpo.length ? agruparLinhas(corpo) : [],
      x0: c.x0,
      x1: c.x1,
      chegouAoFim: fim >= 755 && ultimoY > FIM_DA_PAGINA,
    };
  });
}

/**
 * Bloco que termina no pé da página continua no topo da seguinte, na mesma
 * faixa horizontal, até o primeiro título ou cabeçalho de criatura.
 */
function continuacao(bloco: BlocoCriatura, seguinte: Pagina): LinhaBloco[] {
  const primeiroCabecalho = Math.min(
    755,
    ...seguinte.trechos.filter((t) => ehCabecalho(t) || (t.fonte === 'Taroca' && t.y > 45)).map((t) => t.y),
  );
  const largura = bloco.x1 - bloco.x0;
  const quadros = seguinte.trechos
    .filter((t) => t.fonte === 'GoodOT-Bold' && t.tamanho >= 9.3 && t.tamanho < 11)
    .map((t) => ({ x0: t.x - 15, x1: t.x + t.largura + 12, y: t.y - 2 }));
  const candidatos = seguinte.trechos.filter(
    (t) =>
      (ehCorpo(t) || t.fonte.includes('Icons')) &&
      t.y > 45 &&
      t.y < primeiroCabecalho &&
      t.x >= 40 &&
      t.x < 40 + largura + 40 &&
      !quadros.some((q) => t.x >= q.x0 && t.x < q.x1 && t.y >= q.y),
  );
  // Continua se o topo da página tiver texto de estatística (GoodOT do corpo)
  const linhas = candidatos.length ? agruparLinhas(candidatos) : [];
  if (!linhas.length || linhas[0].trechos[0].y > 120) return [];
  return linhas;
}

// ---------------------------------------------------------------------------
// Campos: todo negrito inicia um campo; rótulos conhecidos são unidos depois

interface Campo {
  rotulo: string;
  texto: string;
}

function campos(linhas: LinhaBloco[]): Campo[] {
  const lista: Campo[] = [];
  for (const linha of linhas) {
    let anterior: Trecho | null = null;
    for (const t of linha.trechos) {
      const texto = t.texto.trim();
      if (!texto) continue;
      if (t.fonte.includes('Bold')) {
        // Negritos vizinhos formam um só rótulo ("Manipulação" + "do" + "Solo")
        const ultimo = lista.at(-1);
        if (anterior?.fonte.includes('Bold') && ultimo && !ultimo.texto && t.x - (anterior.x + anterior.largura) < 6) {
          ultimo.rotulo = `${ultimo.rotulo} ${texto.replace(/[;:]$/, '')}`;
        } else lista.push({ rotulo: texto.replace(/[;:]$/, ''), texto: '' });
        anterior = t;
        continue;
      }
      anterior = t;
      const atual = lista.at(-1) ?? (lista.push({ rotulo: '', texto: '' }), lista[0]);
      const pedaco = t.fonte.includes('Icons')
        ? (ICONES[texto.match(/\[[a-z-]+\]/)?.[0] ?? ''] ?? '')
        : t.fonte.includes('Italic')
          ? `*${texto}*`
          : texto;
      atual.texto = atual.texto
        ? /[a-zà-ú]-$/.test(atual.texto) && /^[a-zà-ú]/.test(pedaco)
          ? atual.texto.slice(0, -1) + pedaco
          : `${atual.texto} ${pedaco}`
        : pedaco;
    }
  }
  return lista.map((c) => ({ rotulo: c.rotulo, texto: c.texto.replace(/\s+/g, ' ').replace(/\*\s*\*/g, ' ').trim() }));
}

// ---------------------------------------------------------------------------
// Conversão

const ATRIBUTOS: Record<string, Atributo> = { For: 'for', Des: 'des', Con: 'con', Int: 'int', Sab: 'sab', Car: 'car' };
const TAMANHOS: Record<string, Tamanho> = {
  minúsculo: 'minusculo', pequeno: 'pequeno', médio: 'medio', grande: 'grande', enorme: 'enorme', imenso: 'imenso',
};
// Tendências como impressas no livro em português
const TENDENCIAS: Record<string, Tendencia> = {
  ob: 'LB', nb: 'NB', cb: 'CB', on: 'LN', n: 'N', cn: 'CN', om: 'LM', nm: 'NM', cm: 'CM',
  lb: 'LB', ln: 'LN', lm: 'LM',
};
const TRADICOES: Record<string, Tradicao> = { arcanas: 'arcana', divinas: 'divina', ocultistas: 'ocultista', primais: 'primal' };
const DEFESA_ROTULOS = new Set(['Imunidades', 'Fraquezas', 'Resistências']);
const SUB_ROTULOS = new Set(['Efeito', 'Acionamento', 'Requerimentos', 'Frequência', 'Gatilho', 'Sucesso Crítico', 'Sucesso', 'Falha', 'Falha Crítica', 'Estágio 1', 'Estágio 2', 'Estágio 3', 'Estágio 4', 'Estágio 5', 'Estágio 6', 'Nível', 'Duração Máxima']);
const numero = (t: string) => Number(t.replace('–', '-').replace('−', '-').match(/[+-]?\d+/)?.[0] ?? NaN);

function lerValoresComNota(texto: string): ValorComNota[] {
  return texto
    .replace(/;$/, '')
    .split(/,\s*(?![^(]*\))/)
    .map((parte) => {
      const m = parte.trim().match(/^(.+?)\s+(\d+)(?:\s*\((.+)\))?$/);
      return m ? { tipo: m[1].trim(), valor: Number(m[2]), ...(m[3] ? { nota: m[3] } : {}) } : { tipo: parte.trim(), valor: 0 };
    })
    .filter((v) => v.tipo);
}

function lerGolpe(tipo: Golpe['tipo'], texto: string, dano: string): Golpe {
  const semIcone = texto.replace(/^\[[123LR]\]\s*/, '');
  const m = semIcone.match(/^(.+?)\s+([+–−-]\d+)(?:\s*\[[^\]]*\])?\s*(?:\((.*)\))?,?\s*$/);
  return {
    tipo,
    nome: (m?.[1] ?? semIcone).trim(),
    bonus: m ? numero(m[2]) : 0,
    tracos: m?.[3] ? m[3].split(/,\s*/) : [],
    dano: dano.replace(/[;,]$/, '').trim(),
  };
}

function lerConjuracao(rotulo: string, texto: string, magias: Map<string, string>): ConjuracaoCriatura {
  const tradicao = Object.entries(TRADICOES).find(([k]) => rotulo.toLowerCase().includes(k))?.[1] ?? 'arcana';
  const tipo: ConjuracaoCriatura['tipo'] = /Ritua/i.test(rotulo)
    ? 'ritual'
    : /Inatas/i.test(rotulo)
      ? 'inata'
      : /Foco/i.test(rotulo)
        ? 'foco'
        : /Espont/i.test(rotulo)
          ? 'espontanea'
          : 'preparada';
  const partes = texto.split(/;\s*/);
  const cd = numero(texto.match(/CD (\d+)/)?.[1] ?? '0');
  const ataque = texto.match(/ataque ([+–−-]\d+)/)?.[1];
  const foco = texto.match(/(\d+) Pontos? de Foco/)?.[1];
  const niveis: ConjuracaoCriatura['niveis'] = [];
  for (const parte of partes) {
    const m = parte.match(/^(?:\*\*)?(Truques Mágicos|Constante)?\s*\(?(\d+)º\)?\s*(.*)$/);
    if (!m || /CD \d+/.test(parte)) continue;
    const lista = m[3]
      .split(/,\s*(?![^(]*\))/)
      .map((n) => n.replace(/\*/g, '').trim())
      .filter(Boolean)
      .map((n) => {
        const base = n.replace(/\s*\(.*\)$/, '').trim();
        const usos = n.match(/\((.*)\)$/)?.[1];
        const id = magias.get(slug(base));
        return { nome: base, ...(id ? { id } : {}), ...(usos ? { usos } : {}) };
      });
    niveis.push({ nivel: Number(m[2]), ...(m[1] === 'Truques Mágicos' ? { truque: true } : {}), magias: lista });
  }
  return {
    nome: rotulo,
    tradicao,
    tipo,
    cd,
    ...(ataque ? { ataque: numero(ataque) } : {}),
    ...(foco ? { pontosDeFoco: Number(foco) } : {}),
    niveis,
  };
}

function converter(bloco: BlocoCriatura, livro: LivroFonte, magias: Map<string, string>, avisos: string[]): Criatura {
  const lista = campos(bloco.linhas);
  const tracosBrutos = normalizarTracos(bloco.tracos);
  const tendencia = tracosBrutos.map((t) => TENDENCIAS[t]).find(Boolean) ?? 'N';
  const tamanho = tracosBrutos.map((t) => TAMANHOS[t]).find(Boolean) ?? 'medio';
  const { raridade, tracos } = separarRaridade(tracosBrutos.filter((t) => !TENDENCIAS[t] && !TAMANHOS[t]));

  const criatura: Criatura = {
    id: slug(bloco.nome),
    nome: titulo(bloco.nome.toLocaleLowerCase('pt-BR')),
    nivel: bloco.nivel,
    tracos,
    raridade,
    tendencia,
    tamanho,
    fonte: { livro: livro.sigla, pagina: bloco.pagina - livro.deslocamento },
    descricao: '',
    percepcao: { modificador: 0, sentidos: [] },
    idiomas: [],
    pericias: {},
    modificadores: { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 },
    itens: [],
    defesas: { ca: 0, salvamentos: { fortitude: 0, reflexos: 0, vontade: 0 }, pv: 0, imunidades: [], resistencias: [], fraquezas: [] },
    deslocamentos: [],
    golpes: [],
    conjuracao: [],
    habilidades: [],
  };

  let secao: HabilidadeCriatura['secao'] = 'topo';
  let ultimaHabilidade: HabilidadeCriatura | null = null;
  let ultimoGolpe: { tipo: Golpe['tipo']; texto: string } | null = null;
  let ultimaConjuracao: { rotulo: string; texto: string } | null = null;

  const fecharGolpe = (dano = '') => {
    if (ultimoGolpe) criatura.golpes.push(lerGolpe(ultimoGolpe.tipo, ultimoGolpe.texto, dano));
    ultimoGolpe = null;
  };
  const fecharConjuracao = () => {
    if (ultimaConjuracao) criatura.conjuracao.push(lerConjuracao(ultimaConjuracao.rotulo, ultimaConjuracao.texto, magias));
    ultimaConjuracao = null;
  };

  for (const { rotulo, texto } of lista) {
    const limpo = texto.replace(/[;,]$/, '').trim();
    // Rótulos que continuam o campo anterior
    if (rotulo === 'Dano' && ultimoGolpe) {
      fecharGolpe(texto);
      continue;
    }
    if (ultimaConjuracao && (/^Truques Mágicos|^Constante|^\d+º$/.test(rotulo))) {
      ultimaConjuracao.texto += `; ${rotulo} ${texto}`;
      continue;
    }
    if (ultimaHabilidade && (SUB_ROTULOS.has(rotulo) || rotulo === 'Dano')) {
      ultimaHabilidade.texto += ` **${rotulo}** ${texto}`;
      continue;
    }
    if (ultimoGolpe) fecharGolpe();
    if (ultimaConjuracao) fecharConjuracao();

    if (rotulo === 'Percepção') {
      criatura.percepcao.modificador = numero(limpo);
      criatura.percepcao.sentidos = limpo.split(/;\s*/).slice(1).join('; ').split(/,\s*/).filter(Boolean);
    } else if (rotulo === 'Idiomas') criatura.idiomas = limpo.split(/[,;]\s*/).filter(Boolean);
    else if (rotulo === 'Perícias') {
      for (const parte of limpo.split(/,\s*(?![^(]*\))/)) {
        const m = parte.match(/^(.+?)\s+([+–−-]\d+)/);
        // Nome de perícia curto e com maiúscula ("Saber de Guerra"); o resto é ruído de quebra
        if (m && /^\p{Lu}[\p{L}\s]{2,30}$/u.test(m[1].trim())) criatura.pericias[m[1].trim()] = numero(m[2]);
      }
    } else if (ATRIBUTOS[rotulo]) criatura.modificadores[ATRIBUTOS[rotulo]] = numero(limpo);
    else if (rotulo === 'Itens') criatura.itens = limpo.split(/,\s*(?![^(]*\))/).filter(Boolean);
    else if (rotulo === 'CA') {
      secao = 'defesa';
      criatura.defesas.ca = numero(limpo);
      const nota = limpo.replace(/^\d+\s*/, '').replace(/^\(|\)$/g, '');
      if (nota) criatura.defesas.notaCa = nota;
    } else if (rotulo === 'Fort') criatura.defesas.salvamentos.fortitude = numero(limpo);
    else if (rotulo === 'Ref') criatura.defesas.salvamentos.reflexos = numero(limpo);
    else if (rotulo === 'Von') {
      criatura.defesas.salvamentos.vontade = numero(limpo);
      const nota = limpo.split(/;\s*/).slice(1).join('; ');
      if (nota) criatura.defesas.salvamentos.nota = nota;
    } else if (rotulo === 'PV') {
      criatura.defesas.pv = numero(limpo);
      const nota = limpo.replace(/^\d+\s*,?\s*/, '');
      if (nota) criatura.defesas.notaPv = nota;
    } else if (DEFESA_ROTULOS.has(rotulo)) {
      if (rotulo === 'Imunidades') criatura.defesas.imunidades = limpo.split(/,\s*(?![^(]*\))/);
      else if (rotulo === 'Fraquezas') criatura.defesas.fraquezas = lerValoresComNota(limpo);
      else criatura.defesas.resistencias = lerValoresComNota(limpo);
    } else if (rotulo === 'Velocidade') {
      secao = 'ofensiva';
      for (const parte of limpo.split(/;\s*/)[0].split(/,\s*/)) {
        const m = parte.match(/^(.*?)\s*([\d,]+) metros/);
        if (m) criatura.deslocamentos.push({ tipo: m[1].trim() || 'terrestre', metros: Number(m[2].replace(',', '.')) });
      }
      const extra = limpo.split(/;\s*/).slice(1).join('; ');
      if (extra) criatura.deslocamentos.push({ tipo: extra, metros: 0 });
    } else if (rotulo === 'Corpo a Corpo' || rotulo === 'À Distância' || rotulo === 'Distância') {
      secao = 'ofensiva';
      ultimoGolpe = { tipo: rotulo === 'Corpo a Corpo' ? 'corpo-a-corpo' : 'distancia', texto: limpo };
    } else if (/^(Magias|Rituais)/.test(rotulo)) {
      secao = 'ofensiva';
      ultimaConjuracao = { rotulo, texto };
    } else if (rotulo) {
      // Habilidade nomeada: custo de ação e traços entre parênteses no início
      const { custo, resto } = lerCusto(texto);
      const tracosHab = resto.match(/^\(([^)]+)\)\s*/);
      ultimaHabilidade = {
        nome: rotulo,
        ...(custo ? { custo } : {}),
        tracos: tracosHab ? tracosHab[1].split(/,\s*/) : [],
        secao,
        texto: tracosHab ? resto.slice(tracosHab[0].length) : resto,
      };
      criatura.habilidades.push(ultimaHabilidade);
      continue;
    } else if (texto && ultimaHabilidade) {
      ultimaHabilidade.texto += ` ${texto}`;
      continue;
    }
    ultimaHabilidade = null;
  }
  fecharGolpe();
  fecharConjuracao();

  if (!criatura.defesas.ca || !criatura.defesas.pv) avisos.push(`${criatura.nome} (p. ${criatura.fonte.pagina}): sem CA ou PV`);
  if (!criatura.golpes.length && !criatura.conjuracao.length && !criatura.habilidades.some((h) => h.secao === 'ofensiva')) {
    avisos.push(`${criatura.nome} (p. ${criatura.fonte.pagina}): sem ações ofensivas`);
  }
  return criatura;
}

async function principal() {
  const sigla = (process.argv[2] ?? 'B1') as 'B1' | 'B2';
  const livro = LIVROS[sigla];
  const magiasLB = JSON.parse(await readFile(path.join(PASTA_DADOS, 'magias.json'), 'utf8')) as Magia[];
  const mapaMagias = new Map(magiasLB.map((m) => [slug(m.nome), m.id]));

  const paginas = await lerPaginas(caminhoLivro(livro), 1, 9999);
  const blocos: BlocoCriatura[] = [];
  paginas.forEach((pagina, i) => {
    for (const b of blocosDaPagina(pagina)) {
      if (b.chegouAoFim && paginas[i + 1]) b.linhas.push(...continuacao(b, paginas[i + 1]));
      blocos.push(b);
    }
  });

  // DEPURAR="NOME DA CRIATURA" mostra as linhas e campos lidos
  const depurar = process.env.DEPURAR;
  if (depurar) {
    for (const b of blocos.filter((x) => x.nome.includes(depurar))) {
      console.log(`### ${b.nome} p${b.pagina} faixa ${b.x0.toFixed(0)}–${b.x1.toFixed(0)} fim=${b.chegouAoFim}`);
      for (const l of b.linhas) console.log(`  r${l.recuo.toFixed(0).padStart(3)} y${l.trechos[0].y.toFixed(0)} | ${l.trechos.map((t) => (t.fonte.includes('Bold') ? `**${t.texto}**` : t.texto)).join('·')}`);
      for (const c of campos(b.linhas)) console.log(`  [${c.rotulo}] ${c.texto.slice(0, 100)}`);
    }
    return;
  }

  const avisos: string[] = [];
  let criaturas = idsUnicos(blocos.map((b) => converter(b, livro, mapaMagias, avisos)));
  criaturas = await aplicarCorrecoes(`criaturas-${sigla.toLowerCase()}.json`, criaturas);
  criaturas.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  await salvarJson(`criaturas-${sigla.toLowerCase()}.json`, criaturas);
  console.log(`${criaturas.length} criaturas (${sigla})`);
  if (avisos.length) console.log(`\n${avisos.length} avisos:\n- ${avisos.slice(0, 60).join('\n- ')}`);
}

await principal();
