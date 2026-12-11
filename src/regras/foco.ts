// Magias de foco do personagem: as da subclasse e das características de 1º nível,
// as concedidas por talentos (nomes em itálico no texto do livro) e as de domínio.
// Cada fonte de magia de foco aumenta a reserva em 1, até 3 Pontos de Foco.
import { buscarClasse, escolhasDeClasse } from '@/compendio/opcoes';
import { MAGIAS } from '@/compendio/magias';
import { TALENTOS } from '@/compendio/talentos';
import type { Magia } from '@/tipos/magia';
import type { Personagem, TalentoEscolhido } from '@/tipos/personagem';
import type { Talento } from '@/tipos/talento';
import { divindadeDo } from './divindade';

export interface MagiaDeFoco {
  magia: Magia;
  /** "Escola Arcana: Evocação", "Golpe de Ki"... */
  origem: string;
}

const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const POR_NOME = new Map(MAGIAS.map((m) => [normalizar(m.nome), m]));

/** Magias de foco e truques de composição citados em itálico ("*imposição* *de* *mãos*" vira um nome só). */
function citadas(texto: string): Magia[] {
  const unido = texto.replace(/\*\s+\*/g, ' ');
  const nomes = [...unido.matchAll(/\*([^*]+)\*/g)].map((m) => normalizar(m[1]));
  const lista = nomes.map((n) => POR_NOME.get(n)).filter((m): m is Magia => Boolean(m));
  return [...new Set(lista)].filter((m) => m.categoria === 'foco' || (m.categoria === 'truque' && m.tracos.includes('composição')));
}

/** Magias de domínio: a inicial é a de menor nível; a avançada, a de maior. */
function magiaDeDominio(dominio: string, tipo: 'inicial' | 'avancada'): Magia | undefined {
  const lista = MAGIAS.filter(
    (m) => m.categoria === 'foco' && m.camposExtras?.some((c) => c.rotulo === 'Domínio' && normalizar(c.texto) === normalizar(dominio)),
  ).sort((a, b) => a.nivel - b.nivel);
  return tipo === 'inicial' ? lista[0] : lista.at(-1);
}

const TALENTOS_DE_DOMINIO: Record<string, 'inicial' | 'avancada'> = {
  'iniciado-no-dominio': 'inicial',
  'dominio-de-divindade': 'inicial',
  'dominio-avancado': 'avancada',
  'dominio-de-divindade-avancado': 'avancada',
};

/** Linhagem do feiticeiro: "Magias de Linhagem inicial: X; avançada: Y; maior: Z" */
function magiaDeLinhagem(p: Personagem, grau: 'inicial' | 'avançada' | 'maior'): Magia | undefined {
  const classe = buscarClasse(p.classeId);
  const opcao = classe && escolhasDeClasse(classe).flatMap((c) => c.opcoes!).find((o) => o.id === p.escolhasClasse.linhagem);
  // O nome vem em itálico, às vezes partido: "*sopro de* *dragão*"
  const nome = opcao?.texto.match(new RegExp(`${grau}:\\s*((?:\\*[^*]+\\*\\s*)+)`))?.[1].replace(/\*/g, ' ');
  return nome ? POR_NOME.get(normalizar(nome)) : undefined;
}

/** Domínios já escolhidos com talentos de domínio inicial */
function dominiosIniciais(p: Personagem): string[] {
  return p.talentos.filter((t) => TALENTOS_DE_DOMINIO[t.talentoId] === 'inicial' && t.escolha).map((t) => t.escolha!);
}

/**
 * Opções quando o talento exige escolher a magia de foco (domínio, ou várias
 * magias citadas sem como deduzir qual vale). `null` = não precisa escolher.
 */
export function opcoesDoTalento(p: Personagem, t: Talento): { id: string; nome: string }[] | null {
  const dominio = TALENTOS_DE_DOMINIO[t.id];
  if (dominio === 'inicial') return (divindadeDo(p)?.dominios ?? []).map((d) => ({ id: d, nome: d }));
  if (dominio === 'avancada') return dominiosIniciais(p).map((d) => ({ id: d, nome: d }));
  const candidatas = candidatasDoTalento(p, t);
  return candidatas.length > 1 ? candidatas.map((m) => ({ id: m.id, nome: m.nome })) : null;
}

/** Magias citadas pelo talento, já filtradas pela escola do mago quando der. */
function candidatasDoTalento(p: Personagem, t: Talento): Magia[] {
  if (t.id === 'linhagem-avancada') return [magiaDeLinhagem(p, 'avançada')].filter((m): m is Magia => Boolean(m));
  if (t.id === 'linhagem-maior') return [magiaDeLinhagem(p, 'maior')].filter((m): m is Magia => Boolean(m));
  const lista = citadas(t.descricao);
  const escola = p.escolhasClasse['escola-arcana'];
  if (lista.length > 1 && escola) {
    const daEscola = lista.filter((m) => m.escola === escola);
    if (daEscola.length === 1) return daEscola;
  }
  return lista;
}

function daEscolha(p: Personagem, t: Talento, escolhido: TalentoEscolhido): Magia | undefined {
  const dominio = TALENTOS_DE_DOMINIO[t.id];
  if (dominio) return escolhido.escolha ? magiaDeDominio(escolhido.escolha, dominio) : undefined;
  const candidatas = candidatasDoTalento(p, t);
  if (candidatas.length === 1) return candidatas[0];
  return candidatas.find((m) => m.id === escolhido.escolha);
}

/** Talentos escolhidos que pedem uma escolha de magia ainda em aberto */
export function talentosSemEscolha(p: Personagem, nivel?: number): string[] {
  return p.talentos.flatMap((e) => {
    if (nivel !== undefined && Number(e.espaco.match(/-(\d+)$/)?.[1]) !== nivel) return [];
    const t = TALENTOS.find((x) => x.id === e.talentoId);
    const opcoes = t && opcoesDoTalento(p, t);
    return t && opcoes && !opcoes.some((o) => o.id === e.escolha) ? [`${t.nome}: escolha a magia`] : [];
  });
}

export function magiasDeFoco(p: Personagem): MagiaDeFoco[] {
  const classe = buscarClasse(p.classeId);
  if (!classe) return [];
  const lista: MagiaDeFoco[] = [];
  const adicionar = (m: Magia | undefined, origem: string) => {
    if (m && !lista.some((x) => x.magia.id === m.id)) lista.push({ magia: m, origem });
  };

  // Características de 1º nível sem opções (Magias de Composição do bardo)
  for (const c of classe.caracteristicas) {
    if ((c.nivel ?? 1) <= 1 && !c.opcoes) for (const m of citadas(c.texto)) adicionar(m, c.nome);
  }
  // Bardo: o nome do truque de composição inicial se perdeu na extração do PDF
  if (classe.id === 'bardo') adicionar(POR_NOME.get('inspirar coragem'), 'Magias de Composição');
  // Subclasse: só a magia inicial (as de linhagem avançada/maior vêm por talento)
  for (const c of escolhasDeClasse(classe)) {
    const opcao = c.opcoes!.find((o) => o.id === p.escolhasClasse[c.id]);
    if (!opcao) continue;
    if (c.id === 'linhagem') adicionar(magiaDeLinhagem(p, 'inicial'), `${c.nome}: ${opcao.nome}`);
    else for (const m of citadas(opcao.texto)) adicionar(m, `${c.nome}: ${opcao.nome}`);
  }
  for (const e of p.talentos) {
    const t = TALENTOS.find((x) => x.id === e.talentoId);
    if (t) adicionar(daEscolha(p, t, e), t.nome);
  }
  return lista;
}

/** Reserva de foco: 1 por magia de foco (truques de composição não contam), máximo 3. */
export function pontosDeFocoMaximos(p: Personagem): number {
  return Math.min(3, magiasDeFoco(p).filter((x) => x.magia.categoria === 'foco').length);
}
