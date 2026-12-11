// Importa as tabelas de equipamento do Livro Básico (capítulo 6):
// armaduras, escudos, armas e equipamentos de aventura e alquímicos.
// Cada subtabela tem uma linha de cabeçalho em negrito com "Preço"; a
// primeira célula dessa linha é a seção ("Armas Simples", "Armaduras Leves").
// Tabelas podem continuar no topo da página seguinte sem cabeçalho.
// Uso: npx tsx scripts/importacao/equipamentos.mts
import type { Raridade } from '../../src/tipos/comum.ts';
import type {
  Arma,
  Armadura,
  CategoriaArma,
  CategoriaArmadura,
  Equipamento,
  Escudo,
  ItemGeral,
} from '../../src/tipos/equipamento.ts';
import { LIVROS, aplicarCorrecoes, caminhoLivro, idsUnicos, salvarJson, slug } from './comum.mts';
import { lerPaginas, type Pagina, type Trecho } from './pdf.mts';

interface Coluna {
  nome: string;
  x: number;
}

interface Tabela {
  titulo: string;
  secao: string;
  colunas: Coluna[];
  linhas: Record<string, string>[];
  pagina: number;
  /** Faixa horizontal, para continuar na página seguinte */
  x0: number;
  x1: number;
  /** A tabela foi até o pé da página */
  chegouAoFim: boolean;
}

const ehNegrito = (t: Trecho) => t.fonte === 'GoodOT-Bold' && t.tamanho < 9;
// Células: GoodOT comum; letras especiais ("ō" de Bō) vêm em outra fonte não negrito
const ehCelula = (t: Trecho) =>
  t.tamanho < 9 && !t.fonte.includes('Bold') && (t.fonte === 'GoodOT' || (!t.fonte.startsWith('GoodOT') && !t.fonte.startsWith('Sabon') && !/^(Gin|Taroca|Times)/.test(t.fonte)));

function porLinha(trechos: Trecho[], tolerancia = 2): Trecho[][] {
  const linhas: Trecho[][] = [];
  for (const t of [...trechos].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const ultima = linhas.at(-1);
    if (ultima && Math.abs(ultima[0].y - t.y) <= tolerancia) ultima.push(t);
    else linhas.push([t]);
  }
  return linhas.map((l) => l.sort((a, b) => a.x - b.x));
}

/** Lê linhas de células numa faixa, usando as colunas dadas (deslocadas de `dx`). */
function lerLinhas(celulas: Trecho[], colunas: Coluna[], dx: number, inicioY: number): Record<string, string>[] {
  const linhas: Record<string, string>[] = [];
  let anteriorY = inicioY;
  let grupo: string | null = null;
  for (const linha of porLinha(celulas)) {
    // Um salto grande indica que a tabela acabou e começou texto corrido
    if (linha[0].y - anteriorY > 20) break;
    anteriorY = linha[0].y;
    const registro: Record<string, string> = {};
    for (const t of linha) {
      const coluna = [...colunas].reverse().find((c) => t.x >= c.x + dx - 8) ?? colunas[0];
      registro[coluna.nome] = registro[coluna.nome] ? `${registro[coluna.nome]} ${t.texto.trim()}` : t.texto.trim();
    }
    const ultima = linhas.at(-1);
    const nome = registro.nome;
    const soNome = Object.keys(registro).length === 1 && Boolean(nome);
    // Recuo na primeira coluna = variante de um grupo ("Algemas" → "ruins", "simples"...)
    const recuada = linha[0].x > colunas[0].x + dx + 5;

    if (!nome) {
      // Sem célula na primeira coluna: continuação (traços quebrados)
      if (ultima) for (const [k, v] of Object.entries(registro)) ultima[k] = ultima[k] ? `${ultima[k]} ${v}` : v;
    } else if (recuada && grupo) {
      // "de alquimista expandido" → "Ferramentas de alquimista expandido";
      // "Explorador" → "Roupas (Explorador)"; "Algemas ruins" já traz o grupo
      const comGrupo = /^[a-zà-ú]/.test(nome)
        ? `${grupo} ${nome}`
        : nome.toLowerCase().includes(grupo.toLowerCase())
          ? nome
          : `${grupo} (${nome})`;
      if (soNome && ultima && /^\(/.test(nome)) ultima.nome = `${ultima.nome} ${nome}`;
      else linhas.push({ ...registro, nome: comGrupo });
    } else if (soNome && ultima && /^[a-zà-ú(]/.test(nome)) {
      // Nome quebrado ("Martelo com gancho" / "gnômico") ou nível na linha de baixo
      ultima.nome = `${ultima.nome} ${nome}`;
    } else if (soNome) {
      // Linha só com nome, sem preço: título de um grupo de variantes
      grupo = nome;
    } else {
      // Nome quebrado com as células na segunda linha ("Martelo com gancho" / "gnômico ...")
      if (grupo && /^[a-zà-ú]/.test(nome)) registro.nome = `${grupo} ${nome}`;
      else if (!grupo && ultima && /^[a-zà-ú]/.test(nome) && !Object.keys(registro).some((k) => /^Preço/.test(k))) {
        // Fim de nome em minúscula junto com a continuação dos traços
        for (const [k, v] of Object.entries(registro)) ultima[k] = ultima[k] ? `${ultima[k]} ${v}` : v;
        continue;
      }
      grupo = null;
      linhas.push(registro);
    }
  }
  return linhas;
}

interface Cabecalho {
  preco: Trecho;
  pedacos: Trecho[];
  x0: number;
}

function lerTabelasDaPagina(pagina: Pagina, estado: { titulo: string; anterior: Tabela | null }): Tabela[] {
  const titulos = pagina.trechos
    .filter((t) => t.fonte.includes('CondBold') && /^TABELA 6/.test(t.texto.trim()))
    .sort((a, b) => a.y - b.y);

  // 1) Linhas de cabeçalho: negrito com "Preço" e algum negrito à esquerda (a seção)
  const cabecalhos: Cabecalho[] = pagina.trechos
    .filter((t) => ehNegrito(t) && t.texto.trim() === 'Preço')
    .flatMap((preco) => {
      const pedacos = pagina.trechos.filter(
        (t) => ehNegrito(t) && t.y >= preco.y - 14 && t.y <= preco.y + 2 && Math.abs(t.x - preco.x) < 400,
      );
      const aEsquerda = pedacos.filter((t) => t.x < preco.x && preco.x - t.x < 160);
      return aEsquerda.length ? [{ preco, pedacos, x0: Math.min(...aEsquerda.map((t) => t.x)) }] : [];
    });

  const tabelas: Tabela[] = [];

  // 2) Continuação da tabela da página anterior, acima do primeiro cabeçalho
  const anterior = estado.anterior;
  if (anterior?.chegouAoFim) {
    const primeiroY = Math.min(755, ...cabecalhos.map((c) => c.preco.y - 14), ...titulos.map((t) => t.y));
    const largura = anterior.x1 - anterior.x0;
    const candidatas = pagina.trechos.filter((t) => ehCelula(t) && t.y > 45 && t.y < primeiroY && t.x < 40 + largura + 30);
    if (candidatas.length) {
      const dx = Math.min(...candidatas.map((t) => t.x)) - anterior.colunas[0].x;
      const linhas = lerLinhas(candidatas, anterior.colunas, dx, Math.min(...candidatas.map((t) => t.y)) - 1);
      if (linhas.length) tabelas.push({ ...anterior, linhas, pagina: pagina.numero, chegouAoFim: false });
    }
  }

  for (const c of cabecalhos) {
    // Tabelas lado a lado: a vizinha da direita limita a faixa
    const vizinhas = cabecalhos.filter((o) => o !== c && o.x0 > c.x0 + 50 && Math.abs(o.preco.y - c.preco.y) < 40);
    const limite = vizinhas.length ? Math.min(...vizinhas.map((o) => o.x0)) - 5 : pagina.largura - 40;
    const naFaixa = c.pedacos.filter((t) => t.x >= c.x0 - 2 && t.x < limite);

    // Colunas: agrupa por x; títulos de duas linhas são lidos de cima para baixo
    const grupos: Trecho[][] = [];
    for (const t of [...naFaixa].sort((a, b) => a.x - b.x)) {
      const g = grupos.find((k) => Math.abs(k[0].x - t.x) < 12);
      if (g) g.push(t);
      else grupos.push([t]);
    }
    const colunas: Coluna[] = grupos.map((g) => ({
      nome: g
        .sort((a, b) => a.y - b.y)
        .map((t) => t.texto.trim())
        .join(' '),
      x: Math.min(...g.map((t) => t.x)),
    }));
    if (colunas.length < 3) continue;
    const secao = colunas[0].nome;
    colunas[0].nome = 'nome';

    const titulo = titulos.filter((t) => t.y < c.preco.y && Math.abs(t.x - c.x0) < 80).at(-1)?.texto.trim();
    if (titulo) estado.titulo = titulo;

    const proximo = Math.min(
      755,
      ...cabecalhos.filter((o) => o.preco.y > c.preco.y + 5 && o.x0 > c.x0 - 20 && o.x0 < limite).map((o) => o.preco.y - 14),
      ...titulos.filter((t) => t.y > c.preco.y && t.x > c.x0 - 20 && t.x < limite).map((t) => t.y),
    );
    const celulas = pagina.trechos.filter(
      (t) => ehCelula(t) && t.y > c.preco.y + 4 && t.y < proximo && t.x >= c.x0 - 4 && t.x < limite,
    );
    const linhas = lerLinhas(celulas, colunas, 0, c.preco.y);
    const ultimoY = Math.max(0, ...celulas.map((t) => t.y));
    tabelas.push({
      titulo: estado.titulo,
      secao,
      colunas,
      linhas,
      pagina: pagina.numero,
      x0: c.x0,
      x1: limite,
      chegouAoFim: proximo >= 755 && ultimoY > 640,
    });
  }
  estado.anterior = tabelas.at(-1) ?? null;
  return tabelas;
}

// ---------------------------------------------------------------------------
// Conversão

const MOEDAS: Record<string, number> = { pc: 0.01, pp: 0.1, po: 1, pl: 10 };

function lerPreco(texto = ''): number | null {
  const m = texto.replace(/\./g, '').match(/([\d,]+)\s*(pc|pp|po|pl)/);
  return m ? Math.round(Number(m[1].replace(',', '.')) * MOEDAS[m[2]] * 100) / 100 : null;
}

function lerVolume(texto = ''): number | 'L' | null {
  const t = texto.trim();
  if (t === 'L') return 'L';
  const n = Number(t.replace(',', '.'));
  return t && !Number.isNaN(n) ? n : null;
}

const numero = (t = '') => {
  const m = t.replace('–', '-').replace('−', '-').match(/[+-]?\d+/);
  return m ? Number(m[0]) : 0;
};

const metros = (t = '') => {
  const m = t.match(/([-–])?\s*([\d,]+)\s*m/);
  return m ? (m[1] ? -1 : 1) * Number(m[2].replace(',', '.')) : 0;
};

const listaTracos = (t = '') =>
  !t || t === '—'
    ? []
    : t
        .split(/,\s*/)
        .map((x) => x.trim().toLocaleLowerCase('pt-BR'))
        .filter(Boolean);

/** Valor da coluna cujo nome casa com o padrão (nomes de coluna variam entre tabelas). */
const campo = (r: Record<string, string>, padrao: RegExp) => r[Object.keys(r).find((k) => padrao.test(k)) ?? ''] ?? '';

function raridadeDe(secao: string, tracos: string[]): Raridade {
  if (/Incomu/i.test(secao) || tracos.includes('incomum')) return 'incomum';
  if (tracos.includes('raro')) return 'raro';
  return 'comum';
}

// "Fechadura boa (nível 9)" → nome "Fechadura boa", nível 9
const nomeSemNivel = (nome: string) => nome.replace(/\s*\(nível \d+\)/i, '').replace(/\s+/g, ' ').trim();
const nivelNoNome = (nome: string) => Number(nome.match(/\(nível (\d+)\)/i)?.[1] ?? 0);

const base = (r: Record<string, string>, secao: string, pagina: number, tracos: string[]) => ({
  id: slug(nomeSemNivel(r.nome)),
  nome: nomeSemNivel(r.nome),
  preco: lerPreco(campo(r, /^Preço/)),
  precoTexto: campo(r, /^Preço/) || '—',
  volume: lerVolume(campo(r, /^Vol/)),
  nivel: numero(campo(r, /^Nível/)) || nivelNoNome(r.nome),
  raridade: raridadeDe(secao, tracos),
  tracos: tracos.filter((t) => t !== 'incomum' && t !== 'raro'),
  fonte: { livro: 'LB' as const, pagina: pagina - LIVROS.LB.deslocamento },
});

function converter(tabela: Tabela): Equipamento[] {
  let t = tabela;
  const { titulo, secao } = t;
  if (/^Preço|^Tamanho/.test(secao)) return [];
  // Notas de rodapé ("¹ Receber o bônus...") não são itens
  t = { ...t, linhas: t.linhas.filter((r) => !/^[¹²³*]/.test(r.nome) && r.nome.length < 60) };
  if (/TABELA 6–[34]:/.test(titulo)) {
    const categoria: CategoriaArmadura = /Leve/i.test(secao) ? 'leve' : /Médi/i.test(secao) ? 'media' : /Pesad/i.test(secao) ? 'pesada' : 'sem';
    return t.linhas.map((r): Armadura => {
      const limite = campo(r, /Limite/).trim();
      const forca = campo(r, /^Força/).trim();
      const grupo = campo(r, /^Grupo/).trim();
      return {
        ...base(r, secao, t.pagina, listaTracos(campo(r, /Traços/))),
        tipoItem: 'armadura',
        categoria,
        bonusCa: numero(campo(r, /Bônus/)),
        limiteDes: !limite || limite === '—' ? null : numero(limite),
        penalidadeTestes: numero(campo(r, /Testes?$/)),
        penalidadeVelocidade: metros(campo(r, /Velocidade/)),
        forca: !forca || forca === '—' ? null : numero(forca),
        grupo: !grupo || grupo === '—' ? null : grupo,
      };
    });
  }
  if (/TABELA 6–5:/.test(titulo)) {
    return t.linhas.map((r): Escudo => {
      const pv = campo(r, /^PV/);
      const m = pv.match(/(\d+)\s*\((\d+)\)/);
      return {
        ...base(r, secao, t.pagina, []),
        tipoItem: 'escudo',
        bonusCa: numero(campo(r, /Bônus|^CA/)),
        penalidadeVelocidade: metros(campo(r, /Velocidade/)),
        dureza: numero(campo(r, /^Dureza/)),
        pv: m ? Number(m[1]) : numero(pv),
        limiar: m ? Number(m[2]) : 0,
      };
    });
  }
  if (/TABELA 6–[678]:/.test(titulo)) {
    const categoria: CategoriaArma = /6–6/.test(titulo)
      ? 'desarmado'
      : /Simples/i.test(secao)
        ? 'simples'
        : /Marcia/i.test(secao)
          ? 'marcial'
          : 'avancada';
    return t.linhas.map((r): Arma => {
      const tracos = listaTracos(campo(r, /Traços/));
      const dano = campo(r, /^Dano/).match(/(\d+d\d+)\s*(\S+)?/);
      const arremesso = tracos.find((x) => /^arremesso/.test(x));
      const arma: Arma = {
        ...base(r, secao, t.pagina, tracos),
        tipoItem: 'arma',
        categoria,
        alcance: /6–8/.test(titulo) ? 'distancia' : 'corpo-a-corpo',
        dano: dano?.[1] ?? '—',
        tipoDano: dano?.[2] ?? '',
        maos: campo(r, /^Mãos/) || '1',
        grupo: campo(r, /^Grupo/) || '—',
      };
      const distancia = campo(r, /^Distância/) ? metros(campo(r, /^Distância/)) : arremesso ? metros(arremesso) : 0;
      if (distancia) arma.distancia = distancia;
      const recarga = campo(r, /^Recarga/);
      if (recarga) arma.recarga = recarga;
      return arma;
    });
  }
  if (/TABELA 6–(9|10|11|14):/.test(titulo)) {
    const categoria: ItemGeral['categoria'] = /6–11/.test(titulo) ? 'alquimico' : 'aventura';
    return t.linhas.map((r): ItemGeral => {
      const maos = campo(r, /^Mãos/);
      return {
        ...base(r, /6–10/.test(titulo) ? 'Incomuns' : secao, t.pagina, []),
        tipoItem: 'item',
        categoria,
        ...(maos && maos !== '—' ? { maos } : {}),
      };
    });
  }
  return [];
}

async function principal() {
  const livro = LIVROS.LB;
  const paginas = await lerPaginas(caminhoLivro(livro), 274, 297);
  const estado = { titulo: '', anterior: null as Tabela | null };
  const tabelas = paginas.flatMap((p) => lerTabelasDaPagina(p, estado));
  // Munições se repetem abaixo de cada arma ("10 flechas"): mantém uma de cada
  const vistos = new Set<string>();
  const unicos = tabelas.flatMap(converter).filter((i) => {
    const chave = `${i.nome}|${i.precoTexto}`;
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
  // Limpezas finais de nomes
  const limpos = unicos
    // Restos do quadro "Kits de Classe" ("6 po, 5 pp, 8 pc adaga...")
    .filter((i) => !/^\d+ (po|pp|pc)\b/.test(i.nome) && !/^(Qualificado|Desqualificado)$/.test(i.nome))
    .map((i) => ({ ...i, nome: i.nome.replace(/\b(\p{Lu}) (\p{Ll})(?=\s|$)/u, '$1$2') }));
  // Variantes que perderam o grupo na virada de coluna ("de alquimista expandido"):
  // o prefixo vem do item-base ("Ferramentas de alquimista")
  for (const i of limpos) {
    const m = i.nome.match(/^de (\p{L}+)/u);
    if (!m) continue;
    const baseItem = limpos.find((o) => new RegExp(`^(\\p{Lu}\\p{L}*) de ${m[1]}\\b`, 'u').test(o.nome));
    if (baseItem) i.nome = `${baseItem.nome.split(' ')[0]} ${i.nome}`;
  }
  for (const i of limpos) i.id = slug(i.nome);
  let itens = idsUnicos(limpos);
  itens = await aplicarCorrecoes('equipamentos.json', itens);
  itens.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  await salvarJson('equipamentos.json', itens);

  const contagem = Object.groupBy(itens, (i) =>
    i.tipoItem === 'arma' ? `arma-${i.categoria}-${i.alcance}` : i.tipoItem === 'armadura' ? `armadura-${i.categoria}` : i.tipoItem === 'item' ? `item-${i.categoria}` : i.tipoItem,
  );
  console.log(`${itens.length} equipamentos:`, Object.entries(contagem).map(([k, v]) => `${k}=${v!.length}`).join(' '));
  if (process.env.DETALHAR) for (const t of tabelas) console.log(`  p${t.pagina} ${t.titulo} / ${t.secao}: ${t.linhas.length} fim=${t.chegouAoFim} x${t.x0.toFixed(0)}-${t.x1.toFixed(0)} últ=${t.linhas.at(-1)?.nome}`);
}

await principal();
