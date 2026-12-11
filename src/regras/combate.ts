// Classe de Armadura, golpes, conjuração, penalidades e carga — tudo derivado
// das escolhas, do equipamento e dos graus de proficiência no nível atual.
import { buscarClasse } from '@/compendio/opcoes';
import type { Atributo, GrauProficiencia } from '@/tipos/comum';
import type { ArmaPersonagem, Personagem } from '@/tipos/personagem';
import { calcularModificadores, calcularValores } from './atributos';
import { bonusProficiencia } from './proficiencia';
import { ALVO_GRUPO_AVANCADAS, ALVO_GRUPO_SIMPLES, grauEmDefesa, grausNoNivel } from './proficiencias';
import { danoExtraDasRunas } from './forja';
import { concessoesDoPersonagem } from './subclasse';

export interface CalculoCa {
  total: number;
  grau: GrauProficiencia;
  /** Destreza efetivamente aplicada (após o limite da armadura) */
  destreza: number;
  descricao: string;
}

/** CA = 10 + Destreza (até o limite) + proficiência + bônus da armadura + runa de potência. */
export function calcularCa(p: Personagem): CalculoCa | null {
  const graus = grausNoNivel(p);
  if (!graus) return null;
  const mods = calcularModificadores(calcularValores(p.aumentos, p.nivel));
  const armadura = p.armadura;
  const categoria = armadura?.categoria ?? 'sem';
  // Subclasses podem conceder treinamento em armaduras (ex.: Rufião)
  const daSubclasse: GrauProficiencia =
    categoria !== 'sem' && concessoesDoPersonagem(p).armaduras.includes(categoria) ? 1 : 0;
  const grau = Math.max(grauEmDefesa(graus, categoria), daSubclasse) as GrauProficiencia;
  const destreza = armadura?.limiteDes != null ? Math.min(mods.des, armadura.limiteDes) : mods.des;
  return {
    total: 10 + destreza + bonusProficiencia(grau, p.nivel) + (armadura?.bonusCa ?? 0) + (armadura?.potencia ?? 0),
    grau,
    destreza,
    descricao: armadura ? armadura.nome : 'Sem armadura',
  };
}

/** Penalidades da armadura considerando a Força (Livro Básico, cap. 6). */
export function penalidadesDeArmadura(p: Personagem): { testes: number; velocidade: number } {
  const a = p.armadura;
  if (!a) return { testes: 0, velocidade: 0 };
  const forca = calcularValores(p.aumentos, p.nivel).for;
  const atende = a.forca != null && forca >= a.forca;
  // Atender à Força remove a penalidade em testes e reduz a de Velocidade em 1,5 m
  return {
    testes: atende ? 0 : (a.penalidadeTestes ?? 0),
    velocidade: Math.min(0, (a.penalidadeVelocidade ?? 0) + (atende ? 1.5 : 0)),
  };
}

const CATEGORIA_ALVO: Record<ArmaPersonagem['categoria'], string> = {
  desarmado: 'ataques desarmados',
  simples: 'armas simples',
  marcial: 'armas marciais',
  avancada: 'armas avançadas',
};

/** Grau com uma arma: pela categoria ou por constar nominalmente na lista da classe. */
export function grauComArma(p: Personagem, arma: ArmaPersonagem): GrauProficiencia {
  const graus = grausNoNivel(p);
  if (!graus) return 0;
  const nome = arma.nome.toLocaleLowerCase('pt-BR');
  // Grupo de armas do guerreiro: "armas simples, marciais e ataques desarmados do grupo espada"
  const grupo = arma.grupo ? `${arma.categoria === 'avancada' ? ALVO_GRUPO_AVANCADAS : ALVO_GRUPO_SIMPLES} ${arma.grupo}` : null;
  return graus.ataques.reduce<GrauProficiencia>((m, e) => {
    const alvo = e.alvo.toLocaleLowerCase('pt-BR');
    const casa =
      alvo === grupo?.toLocaleLowerCase('pt-BR') ||
      alvo === CATEGORIA_ALVO[arma.categoria] ||
      alvo === nome ||
      (alvo.length > 3 && nome.startsWith(alvo));
    return casa && e.grau > m ? e.grau : m;
  }, 0);
}

export interface Golpe {
  arma: ArmaPersonagem;
  grau: GrauProficiencia;
  atributo: Atributo;
  /** Primeiro, segundo e terceiro ataque (penalidade por ataques múltiplos) */
  ataques: [number, number, number];
  /** "2d8+4 cortante" */
  dano: string;
}

const NOMES_DANO: Record<string, string> = { Cn: 'contundente', Ct: 'cortante', Pf: 'perfurante' };

export function calcularGolpe(p: Personagem, arma: ArmaPersonagem): Golpe {
  const mods = calcularModificadores(calcularValores(p.aumentos, p.nivel));
  const grau = grauComArma(p, arma);
  const tracos = arma.tracos.map((t) => t.toLocaleLowerCase('pt-BR'));
  const acuidade = tracos.includes('acuidade');
  const atributo: Atributo =
    arma.atributo ?? (arma.alcance === 'distancia' ? 'des' : acuidade && mods.des > mods.for ? 'des' : 'for');
  const total = mods[atributo] + bonusProficiencia(grau, p.nivel) + (arma.potencia ?? 0);
  // Ágil: penalidade por ataques múltiplos de −4/−8 em vez de −5/−10
  const pam = tracos.includes('ágil') ? 4 : 5;

  // Dano: Força em corpo a corpo e arremesso; propulsiva soma metade da Força positiva
  const arremesso = tracos.some((t) => t.startsWith('arremesso'));
  const propulsiva = tracos.includes('propulsiva');
  const bonusDano =
    arma.alcance === 'corpo-a-corpo' || arremesso
      ? mods.for
      : propulsiva
        ? mods.for > 0
          ? Math.floor(mods.for / 2)
          : mods.for
        : 0;
  const m = arma.dano.match(/^(\d+)d(\d+)$/);
  const dados = m ? `${Number(m[1]) + (arma.golpe ?? 0)}d${m[2]}` : arma.dano;
  const base = `${dados}${bonusDano ? (bonusDano > 0 ? `+${bonusDano}` : bonusDano) : ''} ${NOMES_DANO[arma.tipoDano] ?? arma.tipoDano}`.trim();
  // Runas de propriedade: "mais 1d6 fogo", "mais 1d6 bom contra malignos"
  const dano = [base, ...danoExtraDasRunas(arma.propriedades)].join(' mais ');

  return { arma, grau, atributo, ataques: [total, total - pam, total - 2 * pam], dano };
}

export interface CalculoMagia {
  ataque: number;
  cd: number;
  grau: GrauProficiencia;
}

/** Ataque e CD de magia usam o atributo-chave da classe conjuradora. */
export function calcularMagia(p: Personagem): CalculoMagia | null {
  const classe = buscarClasse(p.classeId);
  const graus = grausNoNivel(p);
  if (!classe || !graus || graus.magia === 0) return null;
  const mods = calcularModificadores(calcularValores(p.aumentos, p.nivel));
  const chave = p.aumentos.classe ?? classe.atributoChave[0];
  const total = mods[chave] + bonusProficiencia(graus.magia, p.nivel);
  return { ataque: total, cd: 10 + total, grau: graus.magia };
}

// Carga ------------------------------------------------------------------------

/** Volume em décimos: "L" vale 1/10 (10 itens leves = 1 de Volume). */
const decimos = (v: number | 'L' | null | undefined, quantidade = 1) =>
  v === 'L' ? quantidade : typeof v === 'number' ? v * 10 * quantidade : 0;

export interface Carga {
  volume: number;
  /** Acima disto: sobrecarregado */
  limite: number;
  maximo: number;
}

export function calcularCarga(p: Personagem): Carga {
  const mods = calcularModificadores(calcularValores(p.aumentos, p.nivel));
  const total =
    (p.armas ?? []).reduce((s, a) => s + decimos(a.volume), 0) +
    decimos(p.armadura?.volume) +
    decimos(p.escudo?.volume) +
    p.inventario.reduce((s, i) => s + decimos(i.volume, i.quantidade), 0);
  return { volume: Math.floor(total / 10), limite: 5 + mods.for, maximo: 10 + mods.for };
}
