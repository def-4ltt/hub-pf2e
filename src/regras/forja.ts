// Forja: gravar runas em armas e armaduras (Livro Básico, p. 580–595).
// Runas fundamentais: potência (+1 a +3, também define quantas runas de
// propriedade cabem) e impactante (arma) ou resiliente (armadura).
// O item forjado tem o nível da runa mais alta e custa o item base + as runas.
import { buscarEquipamento } from '@/compendio/equipamentos';
import dadosRunas from '@/dados/runas.json';
import type { Runa, VarianteItem } from '@/tipos/item';
import type { ArmaPersonagem, ArmaduraVestida, RunaGravada } from '@/tipos/personagem';

export const RUNAS = dadosRunas as Runa[];
const MAPA = new Map(RUNAS.map((r) => [r.id, r]));
export const buscarRuna = (id: string) => MAPA.get(id);

export const RUNAS_DE_PROPRIEDADE = (alvo: Runa['alvo']) => RUNAS.filter((r) => r.alvo === alvo && !r.fundamental);

/** Níveis 1 a 3 de uma runa fundamental (potência +1..+3; impactante, maior, superior) */
function grauFundamental(id: string, grau: number): VarianteItem | undefined {
  return grau > 0 ? buscarRuna(id)?.variantes?.[grau - 1] : undefined;
}

/** Variante escolhida de uma runa de propriedade (ou a própria runa, sem versões) */
export function versaoDaRuna(g: RunaGravada): { nome: string; nivel: number; preco: number } | null {
  const r = buscarRuna(g.runaId);
  if (!r) return null;
  const v = r.variantes?.find((x) => x.tipo === g.variante) ?? r.variantes?.[0];
  if (v) return { nome: v.tipo, nivel: v.nivel, preco: v.preco ?? 0 };
  return { nome: r.nome.toLocaleLowerCase('pt-BR'), nivel: r.nivel, preco: r.preco ?? 0 };
}

export interface RunasDoItem {
  potencia: number;
  /** Impactante (arma) ou resiliente (armadura), 0 a 3 */
  segunda: number;
  propriedades: RunaGravada[];
}

export const runasDaArma = (a: ArmaPersonagem): RunasDoItem => ({ potencia: a.potencia ?? 0, segunda: a.golpe ?? 0, propriedades: a.propriedades ?? [] });
export const runasDaArmadura = (a: ArmaduraVestida): RunasDoItem => ({ potencia: a.potencia ?? 0, segunda: a.resiliente ?? 0, propriedades: a.propriedades ?? [] });

const FUNDAMENTAIS = { arma: ['potencia-de-arma', 'impactante'], armadura: ['potencia-de-armadura', 'resiliente'] } as const;
const NOMES_SEGUNDA = ['', '', ' maior', ' superior'];

/** Runas pagas e o nível resultante */
export function custoDasRunas(alvo: Runa['alvo'], r: RunasDoItem): { preco: number; nivel: number } {
  const [pot, seg] = FUNDAMENTAIS[alvo];
  const partes = [grauFundamental(pot, r.potencia), grauFundamental(seg, r.segunda)]
    .filter((v): v is VarianteItem => Boolean(v))
    .map((v) => ({ preco: v.preco ?? 0, nivel: v.nivel }));
  for (const g of r.propriedades) {
    const v = versaoDaRuna(g);
    if (v) partes.push({ preco: v.preco, nivel: v.nivel });
  }
  return { preco: partes.reduce((s, x) => s + x.preco, 0), nivel: Math.max(0, ...partes.map((x) => x.nivel)) };
}

/** "Espada Longa +1 Impactante Flamejante" (o nome base perde runas antigas) */
export function nomeForjado(base: string, alvo: Runa['alvo'], r: RunasDoItem): string {
  const limpo = base.replace(/\s*\+\d.*$/, '').trim();
  const segunda = r.segunda ? `${alvo === 'arma' ? 'impactante' : 'resiliente'}${NOMES_SEGUNDA[r.segunda]}` : '';
  const props = r.propriedades.map((g) => versaoDaRuna(g)?.nome).filter(Boolean);
  const runas = [r.potencia ? `+${r.potencia}` : '', segunda, ...props].filter(Boolean).join(' ');
  return runas ? `${limpo} ${runas}` : limpo;
}

/** Preço do item sem runas, pelo catálogo (null se não houver) */
export const precoBase = (itemId?: string) => buscarEquipamento(itemId)?.preco ?? null;

const temTraco = (tracos: string[] | undefined, t: string) => (tracos ?? []).some((x) => x.toLocaleLowerCase('pt-BR').startsWith(t));

/** Por que esta runa não cabe neste item (null = cabe). Segue o "Uso" do livro. */
export function impedimento(runa: Runa, item: { arma?: ArmaPersonagem; armadura?: ArmaduraVestida }, outras: RunaGravada[]): string | null {
  const uso = runa.uso.replace(/\*/g, '');
  if (outras.some((o) => o.runaId === runa.id)) return 'já gravada';
  const exclusiva = uso.match(/sem uma runa (\p{L}+)/u)?.[1];
  if (exclusiva && outras.some((o) => buscarRuna(o.runaId)?.nome.toLocaleLowerCase('pt-BR') === exclusiva.toLocaleLowerCase('pt-BR'))) {
    return `não combina com ${exclusiva}`;
  }
  const { arma, armadura } = item;
  if (arma) {
    if (/corpo a corpo/.test(uso) && arma.alcance !== 'corpo-a-corpo') return 'só armas corpo a corpo';
    if (/de arremesso/.test(uso) && !temTraco(arma.tracos, 'arremesso')) return 'só armas de arremesso';
    if (/cortante ou perfurante/.test(uso) && !['Ct', 'Pf'].includes(arma.tipoDano)) return 'só armas cortantes ou perfurantes';
    else if (/cortante/.test(uso) && !/perfurante/.test(uso) && arma.tipoDano !== 'Ct') return 'só armas cortantes';
  }
  if (armadura) {
    const c = armadura.categoria;
    if (/leve ou média/.test(uso) && c !== 'leve' && c !== 'media') return 'só armaduras leves ou médias';
    else if (/média ou pesada/.test(uso) && c !== 'media' && c !== 'pesada') return 'só armaduras médias ou pesadas';
    else if (/armadura leve/.test(uso) && c !== 'leve') return 'só armaduras leves';
    if (c === 'sem') return 'roupas não recebem runas';
  }
  return null;
}

/** Problemas da combinação de runas (lista vazia = pode forjar) */
export function validarRunas(alvo: Runa['alvo'], r: RunasDoItem, item: { arma?: ArmaPersonagem; armadura?: ArmaduraVestida }): string[] {
  const faltas: string[] = [];
  if (r.propriedades.length > r.potencia) faltas.push(`Runas de propriedade (${r.propriedades.length}) acima da potência +${r.potencia}`);
  r.propriedades.forEach((g, i) => {
    const runa = buscarRuna(g.runaId);
    const motivo = runa && impedimento(runa, item, r.propriedades.filter((_, j) => j !== i));
    if (runa && motivo) faltas.push(`${runa.nome}: ${motivo}`);
  });
  return faltas;
}

/**
 * Dano extra das runas de propriedade (texto do livro). As de energia somam
 * em todo acerto; as de alinhamento e a disruptora só contra certos alvos.
 */
const DANO_EXTRA: Record<string, (variante?: string) => string> = {
  flamejante: () => '1d6 fogo',
  congelante: () => '1d6 frio',
  chocante: () => '1d6 eletricidade',
  corrosiva: () => '1d6 ácido',
  trovejante: () => '1d6 sônico',
  anarquica: () => '1d6 caótico contra ordeiros',
  axiomatica: () => '1d6 ordeiro contra caóticos',
  sagrada: () => '1d6 bom contra malignos',
  profana: () => '1d6 mau contra bondosos',
  disruptora: (v) => `${v?.includes('maior') ? '2d6' : '1d6'} positivo contra mortos-vivos`,
};

export const danoExtraDasRunas = (propriedades: RunaGravada[] = []) =>
  propriedades.flatMap((g) => (DANO_EXTRA[g.runaId] ? [DANO_EXTRA[g.runaId](g.variante)] : []));

/** Desconta um preço em po das moedas (troca moedas maiores por menores se precisar). */
export function descontar(moedas: { pc: number; pp: number; po: number; pl: number }, precoPo: number) {
  let custo = Math.round(precoPo * 100);
  if (moedas.pc + moedas.pp * 10 + moedas.po * 100 + moedas.pl * 1000 < custo) return null;
  // Paga com ouro, depois platina, prata e cobre; o troco volta em ouro, prata e cobre
  const r = { ...moedas };
  for (const [k, valor] of [['po', 100], ['pl', 1000], ['pp', 10], ['pc', 1]] as const) {
    if (custo <= 0) break;
    const usar = Math.min(r[k], Math.ceil(custo / valor));
    r[k] -= usar;
    custo -= usar * valor;
  }
  let troco = -custo;
  r.po += Math.floor(troco / 100);
  troco %= 100;
  r.pp += Math.floor(troco / 10);
  r.pc += troco % 10;
  return r;
}
