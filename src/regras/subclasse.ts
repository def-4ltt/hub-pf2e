// Concessões das escolhas de subclasse (esquema, ordem, linhagem, musa...),
// extraídas das frases padronizadas do próprio texto do livro.
import { buscarClasse, escolhasDeClasse } from '@/compendio/opcoes';
import type { Tradicao } from '@/tipos/comum';
import type { OpcaoCaracteristica } from '@/tipos/opcoes';
import type { Personagem } from '@/tipos/personagem';
import { PERICIAS } from './pericias';

export interface ConcessoesSubclasse {
  /** Ids de perícias treinadas */
  pericias: string[];
  /** Categorias de armadura em que a subclasse treina (Capelão da Guerra, Rufião) */
  armaduras: ('leve' | 'media' | 'pesada')[];
  /** Nomes de talentos concedidos ("Companheiro Animal") */
  talentos: string[];
  /** Feiticeiro: tradição da linhagem */
  tradicao?: Tradicao;
  /** Feiticeiro: magias concedidas por nível ("truque", "1º"...) */
  magiasConcedidas?: Record<string, string>;
  /** Magia de foco inicial (linhagem, escola, domínio...) */
  magiaDeFocoInicial?: string;
}

const TRADICOES: Record<string, Tradicao> = { arcana: 'arcana', divina: 'divina', ocultista: 'ocultista', primal: 'primal' };
const limpar = (t: string) => t.replace(/\*+/g, '').replace(/\s+/g, ' ').trim();

export function concessoesDaOpcao(opcao: OpcaoCaracteristica): ConcessoesSubclasse {
  const texto = limpar(opcao.texto);
  const pericias = new Set<string>();

  // "Você é treinado em Diplomacia e Dissimulação." (só a primeira frase de treinamento:
  // as doutrinas de clérigo descrevem níveis futuros em frases seguintes)
  const treino = texto.match(/Você é treinad[oa] (?:em|na perícia|nas perícias) ([^.]+)\./)?.[1] ?? '';
  // "Perícias de Linhagem Intimidação, Ocultismo"
  const linhagem = texto.match(/Perícias de Linhagem ([^]*?)(?= Magias Concedidas|$)/)?.[1] ?? '';
  for (const fonte of [treino, linhagem]) {
    for (const p of PERICIAS) if (new RegExp(`\\b${p.nome}\\b`).test(fonte)) pericias.add(p.id);
  }

  // "recebe o talento de druida Companheiro Animal" / "Você recebe o talento Saber Bárdico"
  const talentos = [...texto.matchAll(/recebe o talento (?:de \p{L}+ )?(\p{Lu}[\p{L}\s-]*?)(?= e |[.,(]| como )/gu)].map(
    (m) => m[1].trim(),
  );

  // "Você é treinado em armaduras leves e médias" (só a frase de 1º nível)
  const armaduras: ConcessoesSubclasse['armaduras'] = [];
  if (/armaduras? leves/.test(treino)) armaduras.push('leve');
  if (/médias/.test(treino) && /armadura/.test(treino)) armaduras.push('media');
  if (/pesadas/.test(treino) && /armadura/.test(treino)) armaduras.push('pesada');

  const resultado: ConcessoesSubclasse = { pericias: [...pericias], armaduras, talentos };

  const lista = texto.match(/Lista de Magias (\p{L}+)/u)?.[1]?.toLowerCase();
  if (lista && TRADICOES[lista]) resultado.tradicao = TRADICOES[lista];

  const concedidas = texto.match(/Magias Concedidas (.+?)(?= Magias de Linhagem|$)/)?.[1];
  if (concedidas) {
    resultado.magiasConcedidas = Object.fromEntries(
      concedidas.split(/\s*;\s*/).flatMap((parte) => {
        const m = parte.match(/^(truque mágico|\d+º):\s*(.+)$/);
        return m ? [[m[1] === 'truque mágico' ? 'truque' : m[1], m[2].trim()]] : [];
      }),
    );
  }
  const foco = texto.match(/Magias de Linhagem inicial:\s*([^;]+)/)?.[1] ?? texto.match(/magia de escola ([^(.]+?)\s*\(/)?.[1];
  if (foco) resultado.magiaDeFocoInicial = foco.trim();
  return resultado;
}

/** Todas as concessões das subclasses escolhidas pelo personagem. */
export function concessoesDoPersonagem(p: Personagem): ConcessoesSubclasse {
  const classe = buscarClasse(p.classeId);
  const total: ConcessoesSubclasse = { pericias: [], armaduras: [], talentos: [] };
  if (!classe) return total;
  for (const c of escolhasDeClasse(classe)) {
    const opcao = c.opcoes!.find((o) => o.id === p.escolhasClasse[c.id]);
    if (!opcao) continue;
    const r = concessoesDaOpcao(opcao);
    total.pericias.push(...r.pericias);
    total.talentos.push(...r.talentos);
    total.armaduras.push(...r.armaduras);
    total.tradicao ??= r.tradicao;
    total.magiasConcedidas ??= r.magiasConcedidas;
    total.magiaDeFocoInicial ??= r.magiaDeFocoInicial;
  }
  return total;
}
