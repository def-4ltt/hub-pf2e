// Graus de proficiência no nível atual do personagem.
// Parte das proficiências iniciais da classe e aplica, em ordem, os aumentos
// descritos no texto das características de classe e da subclasse, como
// "Sua graduação de proficiência em Percepção aumenta para especialista"
// (Prontidão) ou "Segunda Doutrina (3º Nível): Você é treinado em armas marciais".
import { buscarClasse, escolhasDeClasse } from '@/compendio/opcoes';
import type { GrauProficiencia } from '@/tipos/comum';
import type { ProficienciaInicial } from '@/tipos/opcoes';
import type { Personagem } from '@/tipos/personagem';
import { divindadeDo } from './divindade';
import { escolhaFeita } from './escolhasNivel';

export interface GrausAtuais {
  percepcao: GrauProficiencia;
  fortitude: GrauProficiencia;
  reflexos: GrauProficiencia;
  vontade: GrauProficiencia;
  cdClasse: GrauProficiencia;
  /** Ataques e CDs de magia */
  magia: GrauProficiencia;
  ataques: ProficienciaInicial[];
  defesas: ProficienciaInicial[];
}

const GRAUS: Record<string, GrauProficiencia> = { treinado: 1, especialista: 2, mestre: 3, lendário: 4 };

export interface AumentoProficiencia {
  nivel: number;
  alvo: string;
  grau: GrauProficiencia;
  origem: string;
}

/** Uma proficiência que acompanha outra (Rufião: armaduras médias seguem as leves). */
export interface Vinculo {
  origem: string;
  destino: string;
}

/** "Quando receber especialidade em armaduras leves, você também recebe ... em armaduras médias" */
function vinculosNoTexto(texto: string): Vinculo[] {
  return [
    ...limpar(texto).matchAll(
      /Quando receber \p{L}+ em ([^,]+), (?:você )?também recebe graduação de proficiência de \p{L}+ em ([^,.]+)/giu,
    ),
  ].map((m) => ({ origem: m[1].trim(), destino: m[2].trim() }));
}

const limpar = (t: string) => t.replace(/\*+/g, '').replace(/\s+/g, ' ');

/** Encontra frases de aumento de proficiência num texto. */
function aumentosNoTexto(texto: string, nivel: number, origem: string): AumentoProficiencia[] {
  // Cláusulas condicionais ("Quando receber especialidade em...") descrevem aumentos
  // futuros; viram vínculos (ver `vinculosNoTexto`), não aumentos imediatos
  const t = limpar(texto).replace(/,?\s*(?:e\s+)?quando [^.]*/gi, '');
  const lista: AumentoProficiencia[] = [];
  const padroes = [
    /graduaç(?:ão|ões) de proficiência (?:em|na|no|nas|nos) ([^.]+?) aument(?:a|am) para (especialista|mestre|lendário)/gi,
    /proficiência de (especialista|mestre|lendário) (?:em|na|no|nas|nos) ([^.;]+)/gi,
    /Você (?:é|se torna) (treinado|especialista|mestre|lendário) (?:em|na|no|nas|nos) ([^.;]*?)(?= e possui| e recebe|[.;]|$)/g,
  ];
  // Cada frase pode indicar o próprio nível: "No 13º nível, ... você recebe proficiência de especialista em ..."
  for (const frase of t.split(/(?<=\.)\s+/)) {
    const nivelFrase = Number(frase.match(/^No (\d+)º nível/)?.[1] ?? nivel);
    for (const [i, padrao] of padroes.entries()) {
      for (const m of frase.matchAll(padrao)) {
        const [alvo, grau] = i === 0 ? [m[1], m[2]] : [m[2], m[1]];
        lista.push({ nivel: nivelFrase, alvo: alvo.trim(), grau: GRAUS[grau.toLowerCase()], origem });
      }
    }
  }
  return lista;
}

/** Textos de subclasse com marcos por nível ("Segunda Doutrina (3º Nível): ..."). */
function aumentosDaSubclasse(texto: string, origem: string): AumentoProficiencia[] {
  const t = limpar(texto);
  const partes = [...t.matchAll(/([^.:]*?\((\d+)º Nível\)):\s*([^]*?)(?=[A-ZÀ-Ú][^.:]*?\(\d+º Nível\):|$)/g)];
  if (partes.length === 0) return aumentosNoTexto(t, 1, origem);
  return partes.flatMap((m) => aumentosNoTexto(m[3], Number(m[2]), `${origem} (${m[1].trim()})`));
}

/** Todos os aumentos da classe e da subclasse até 20º nível, em ordem. */
export function aumentosDeProficiencia(p: Personagem): AumentoProficiencia[] {
  const classe = buscarClasse(p.classeId);
  if (!classe) return [];
  const lista: AumentoProficiencia[] = [];
  for (const c of classe.caracteristicas) {
    if (!c.nivel || c.nivel < 2 || c.opcoes) continue;
    lista.push(...aumentosNoTexto(c.texto, c.nivel, c.nome));
  }
  for (const e of escolhasDeClasse(classe)) {
    const opcao = e.opcoes!.find((o) => o.id === p.escolhasClasse[e.id]);
    if (opcao) lista.push(...aumentosDaSubclasse(opcao.texto, opcao.nome));
  }
  return lista.sort((a, b) => a.nivel - b.nivel);
}

const CATEGORIAS_ATAQUE = ['armas simples', 'armas marciais', 'armas avançadas', 'ataques desarmados'];

/** Alvos de proficiência por grupo de armas (Maestria e Lenda do guerreiro) */
export const ALVO_GRUPO_SIMPLES = 'armas simples, marciais e ataques desarmados do grupo';
export const ALVO_GRUPO_AVANCADAS = 'armas avançadas do grupo';

/** "armas simples, armas marciais e ataques desarmados" → itens individuais. */
function itensDoAlvo(alvo: string): string[] {
  return alvo
    .replace(/,? assim como (?:em )?/g, ', ')
    .split(/,\s*|\s+e\s+/)
    .map((s) => s.replace(/^(em|na|no|nas|nos)\s+/, '').trim())
    .filter(Boolean);
}

function elevar(lista: ProficienciaInicial[], alvo: string, grau: GrauProficiencia) {
  const existente = lista.find((e) => e.alvo.toLowerCase() === alvo.toLowerCase());
  if (existente) existente.grau = Math.max(existente.grau, grau) as GrauProficiencia;
  else lista.push({ alvo, grau });
}

export function grausNoNivel(p: Personagem, nivel = p.nivel): GrausAtuais | null {
  const classe = buscarClasse(p.classeId);
  if (!classe) return null;
  const ini = classe.proficienciasIniciais;
  const g: GrausAtuais = {
    percepcao: ini.percepcao,
    fortitude: ini.fortitude,
    reflexos: ini.reflexos,
    vontade: ini.vontade,
    cdClasse: ini.cdClasse,
    magia: ini.magias.reduce<GrauProficiencia>((m, e) => (/ataques de magia/.test(e.alvo) ? e.grau : m), 0),
    // Listas de armas específicas ("arco curto, espada curta e rapieira") viram entradas próprias
    ataques: ini.ataques.flatMap((e) =>
      itensDoAlvo(e.alvo.replace(/\..*$/, ''))
        // "arma favorita de sua divindade" vira a arma da divindade escolhida
        .map((alvo) => (/arma favorita de sua divindade/.test(alvo) ? (divindadeDo(p)?.armaFavorecida ?? alvo) : alvo))
        .map((alvo) => ({ alvo, grau: e.grau })),
    ),
    defesas: ini.defesas.map((e) => ({ ...e })),
  };
  const sobe = (atual: GrauProficiencia, novo: GrauProficiencia) => Math.max(atual, novo) as GrauProficiencia;

  for (const a of aumentosDeProficiencia(p)) {
    if (a.nivel > nivel) break;
    const alvo = a.alvo;
    if (/Percepção/.test(alvo)) g.percepcao = sobe(g.percepcao, a.grau);
    if (/Fortitude/.test(alvo)) g.fortitude = sobe(g.fortitude, a.grau);
    if (/Reflexos/.test(alvo)) g.reflexos = sobe(g.reflexos, a.grau);
    if (/Vontade/.test(alvo)) g.vontade = sobe(g.vontade, a.grau);
    if (/todos os salvamentos|salvamentos de Fortitude, Reflexos e Vontade/.test(alvo)) {
      g.fortitude = sobe(g.fortitude, a.grau);
      g.reflexos = sobe(g.reflexos, a.grau);
      g.vontade = sobe(g.vontade, a.grau);
    }
    if (/CD de classe/.test(alvo)) g.cdClasse = sobe(g.cdClasse, a.grau);
    if (/ataques de magia|CDs? de magia/.test(alvo)) g.magia = sobe(g.magia, a.grau);
    if (/armadura|defesa sem armadura/.test(alvo)) {
      const leves = /leves|todas as armaduras/.test(alvo);
      const medias = /médias|todas as armaduras/.test(alvo);
      const pesadas = /pesadas|todas as armaduras/.test(alvo);
      if (leves) elevar(g.defesas, 'armaduras leves', a.grau);
      if (medias) elevar(g.defesas, 'armaduras médias', a.grau);
      if (pesadas) elevar(g.defesas, 'armaduras pesadas', a.grau);
      if (/sem armadura/.test(alvo)) elevar(g.defesas, 'defesa sem armadura', a.grau);
    }
    if (/armas|ataques desarmados|adaga|besta|cajado|clava|arco|espada|rapieira|porrete|chicote/.test(alvo) && !/armadura/.test(alvo)) {
      for (const item of itensDoAlvo(alvo)) {
        // "arma favorita de sua divindade" e listas de armas específicas viram entradas próprias
        const categoria = CATEGORIAS_ATAQUE.find((c) => item.includes(c));
        const favorita = /arma favorita de sua divindade/.test(item) ? divindadeDo(p)?.armaFavorecida : undefined;
        elevar(g.ataques, categoria ?? favorita ?? item, a.grau);
      }
    }
  }
  // Escolhas de nível: caminhos do monge e grupos de armas do guerreiro
  const salvamento = (id: string, grau: GrauProficiencia) => {
    const s = escolhaFeita(p, id, nivel)?.id as 'fortitude' | 'reflexos' | 'vontade' | undefined;
    if (s) g[s] = sobe(g[s], grau);
  };
  salvamento('caminho-7', 3);
  salvamento('caminho-11', 3);
  salvamento('caminho-15', 4);
  for (const [id, simples, avancadas] of [['grupo-armas-5', 3, 2], ['grupo-armas-13', 4, 3]] as const) {
    const grupo = escolhaFeita(p, id, nivel);
    if (!grupo) continue;
    elevar(g.ataques, `${ALVO_GRUPO_SIMPLES} ${grupo.nome}`, simples);
    elevar(g.ataques, `${ALVO_GRUPO_AVANCADAS} ${grupo.nome}`, avancadas);
  }

  // Vínculos da subclasse: o destino acompanha o grau da origem
  for (const e of escolhasDeClasse(classe)) {
    const opcao = e.opcoes!.find((o) => o.id === p.escolhasClasse[e.id]);
    for (const v of opcao ? vinculosNoTexto(opcao.texto) : []) {
      const origem = g.defesas.find((d) => d.alvo === v.origem) ?? g.ataques.find((d) => d.alvo === v.origem);
      if (!origem) continue;
      const lista = /armadura/.test(v.destino) ? g.defesas : g.ataques;
      elevar(lista, v.destino, origem.grau);
    }
  }
  return g;
}

/** Grau numa categoria de defesa a partir da lista. */
export function grauEmDefesa(g: GrausAtuais, categoria: 'sem' | 'leve' | 'media' | 'pesada'): GrauProficiencia {
  const chave = { sem: /sem armadura/, leve: /armaduras leves|todas as armaduras/, media: /armaduras médias|todas as armaduras/, pesada: /armaduras pesadas|todas as armaduras/ }[categoria];
  return g.defesas.reduce<GrauProficiencia>((m, e) => (chave.test(e.alvo) && e.grau > m ? e.grau : m), 0);
}
