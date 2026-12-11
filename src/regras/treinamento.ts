// Perícias treinadas no 1º nível: o que vem automático (classe, biografia,
// subclasse) e quantas escolhas o jogador ainda tem.
import { buscarBiografia, buscarClasse, buscarHeranca } from '@/compendio/opcoes';
import type { GrauProficiencia } from '@/tipos/comum';
import type { Personagem } from '@/tipos/personagem';
import { calcularModificadores, calcularValores } from './atributos';
import { divindadeDo, periciaDivina } from './divindade';
import { PERICIAS, chaveSaber } from './pericias';
import { concessoesDoPersonagem } from './subclasse';

export interface PericiaAutomatica {
  chave: string;
  origem: string;
}

/** Uma linha "Treinado em Acrobatismo ou Atletismo" da classe vira uma escolha. */
export interface EscolhaDeClasse {
  /** Chave de origem salva em `proficiencias` ("classe-escolha-0") */
  origem: string;
  descricao: string;
  /** Vazio = qualquer perícia */
  opcoes: string[];
}

export function periciasAutomaticas(p: Personagem): PericiaAutomatica[] {
  const lista: PericiaAutomatica[] = [];
  const classe = buscarClasse(p.classeId);
  const biografia = buscarBiografia(p.biografiaId);

  for (const id of classe?.proficienciasIniciais.periciasFixas ?? []) lista.push({ chave: id, origem: classe!.nome });
  if (biografia) {
    for (const id of biografia.periciasTreinadas) lista.push({ chave: id, origem: biografia.nome });
    if (p.escolhasBiografia.pericia) lista.push({ chave: p.escolhasBiografia.pericia, origem: biografia.nome });
    const saber = biografia.saber?.escolha ? p.escolhasBiografia.saber : biografia.saber?.nome;
    if (saber?.trim()) lista.push({ chave: chaveSaber(saber), origem: biografia.nome });
  }
  for (const id of concessoesDoPersonagem(p).pericias) lista.push({ chave: id, origem: 'Subclasse' });
  // Clérigo e campeão: "uma perícia determinada pela sua divindade"
  const divina = classe?.proficienciasIniciais.periciasOutras.some((l) => DIVINDADE_DEFINE.test(l)) ? periciaDivina(p) : null;
  if (divina) lista.push({ chave: divina, origem: divindadeDo(p)!.nome });
  return lista;
}

const SUBCLASSE_DEFINE = /determinad[ao]s? (?:pel[oa]|por) (?:seu|sua) (esquema|ordem|linhagem)/;
const DIVINDADE_DEFINE = /determinad[ao] pel[oa] sua divindade/;

export function escolhasDePericiaDaClasse(p: Personagem): EscolhaDeClasse[] {
  const classe = buscarClasse(p.classeId);
  if (!classe) return [];
  return classe.proficienciasIniciais.periciasOutras.flatMap((linha, i): EscolhaDeClasse[] => {
    // Perícias definidas pela subclasse já entram como automáticas
    if (SUBCLASSE_DEFINE.test(linha) || DIVINDADE_DEFINE.test(linha)) return [];
    const opcoes = PERICIAS.filter((d) => new RegExp(`\\b${d.nome}\\b`).test(linha)).map((d) => d.id);
    return [{ origem: `classe-escolha-${i}`, descricao: `Treinado em ${linha}`, opcoes: opcoes.length > 1 ? opcoes : [] }];
  });
}

/**
 * Perícias adicionais = número da classe + modificador de Inteligência.
 * Se a mesma perícia vier de duas fontes automáticas, o jogador escolhe outra
 * (regra das biografias, Livro Básico). Herança Perita concede mais uma.
 */
export function quantidadeAdicionais(p: Personagem): number {
  const classe = buscarClasse(p.classeId);
  if (!classe) return 0;
  const mods = calcularModificadores(calcularValores(p.aumentos, p.nivel));
  const automaticas = periciasAutomaticas(p).map((a) => a.chave);
  const repetidas = automaticas.length - new Set(automaticas).size;
  const perita = buscarHeranca(p.herancaId)?.id === 'heranca-perita' ? 1 : 0;
  return Math.max(0, classe.proficienciasIniciais.periciasAdicionais + mods.int) + repetidas + perita;
}

/** Grau final de cada perícia (automáticas + escolhidas). */
export function grausDePericia(p: Personagem): Map<string, GrauProficiencia> {
  const graus = new Map<string, GrauProficiencia>();
  for (const a of periciasAutomaticas(p)) graus.set(a.chave, 1);
  for (const e of p.proficiencias) graus.set(e.chave, Math.max(graus.get(e.chave) ?? 0, e.grau) as GrauProficiencia);
  return graus;
}
