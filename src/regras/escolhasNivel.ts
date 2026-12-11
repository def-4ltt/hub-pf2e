// Escolhas exigidas por características de classe depois do 1º nível
// (o texto do livro diz "Escolha..." e não dá para deduzir sozinho).
// As escolhas ficam em `p.escolhasNivel`, com o nível no fim da chave.
import { ARMAS } from '@/compendio/equipamentos';
import type { Personagem } from '@/tipos/personagem';

export interface OpcaoDeNivel {
  id: string;
  nome: string;
  descricao?: string;
}

export interface EscolhaDeNivel {
  /** Chave em `escolhasNivel` ("caminho-7") */
  id: string;
  nivel: number;
  titulo: string;
  descricao: string;
  opcoes: OpcaoDeNivel[];
}

const SALVAMENTOS: OpcaoDeNivel[] = [
  { id: 'fortitude', nome: 'Fortitude' },
  { id: 'reflexos', nome: 'Reflexos' },
  { id: 'vontade', nome: 'Vontade' },
];

/** Grupos de armas do catálogo (Arco, Espada, Pugilato...) */
export const GRUPOS_DE_ARMAS: OpcaoDeNivel[] = [...new Set(ARMAS.map((a) => a.grupo).filter((g) => g && g !== '—'))]
  .sort((a, b) => a.localeCompare(b, 'pt-BR'))
  .map((g) => ({ id: g.toLocaleLowerCase('pt-BR'), nome: g }));

const ALIADOS: OpcaoDeNivel[] = [
  { id: 'escudo', nome: 'Escudo Aliado', descricao: 'Dureza do escudo +2; PV e Limiar de Quebra +50%.' },
  { id: 'lamina', nome: 'Lâmina Aliada', descricao: 'A arma escolhida nas preparações diárias recebe uma runa de propriedade e o efeito de especialização de crítico.' },
  { id: 'montaria', nome: 'Montaria Aliada', descricao: 'Um companheiro animal jovem como montaria (p. 214).' },
];

const valor = (p: Personagem, id: string) => p.escolhasNivel?.[id];

/** Todas as escolhas de nível que a classe do personagem exige até o 20º. */
function todasAsEscolhas(p: Personagem): EscolhaDeNivel[] {
  switch (p.classeId) {
    case 'monge': {
      const primeiro = valor(p, 'caminho-7');
      const segundo = valor(p, 'caminho-11');
      return [
        { id: 'caminho-7', nivel: 7, titulo: 'Caminho para a Perfeição', descricao: 'O salvamento escolhido sobe para mestre, e um sucesso nele vira sucesso crítico.', opcoes: SALVAMENTOS },
        { id: 'caminho-11', nivel: 11, titulo: 'Segundo Caminho para a Perfeição', descricao: 'Outro salvamento sobe para mestre, com o mesmo benefício.', opcoes: SALVAMENTOS.filter((s) => s.id !== primeiro) },
        { id: 'caminho-15', nivel: 15, titulo: 'Terceiro Caminho para a Perfeição', descricao: 'Um dos dois salvamentos escolhidos sobe para lendário; falha crítica vira falha.', opcoes: SALVAMENTOS.filter((s) => s.id === primeiro || s.id === segundo) },
      ];
    }
    case 'guerreiro':
      return [
        { id: 'grupo-armas-5', nivel: 5, titulo: 'Maestria em Armas de Guerreiro', descricao: 'Mestre com as armas simples e marciais do grupo, especialista com as avançadas.', opcoes: GRUPOS_DE_ARMAS },
        { id: 'grupo-armas-13', nivel: 13, titulo: 'Lenda com Armas', descricao: 'Lendário com as armas simples, marciais e ataques desarmados do grupo, mestre com as avançadas. Pode ser outro grupo.', opcoes: GRUPOS_DE_ARMAS },
      ];
    case 'campeao':
      return [{ id: 'aliado-divino-3', nivel: 3, titulo: 'Aliado Divino', descricao: 'Um espírito da tendência da sua divindade. Não pode ser trocado depois.', opcoes: ALIADOS }];
    default:
      return [];
  }
}

export const escolhasDoNivel = (p: Personagem, nivel: number) => todasAsEscolhas(p).filter((e) => e.nivel === nivel);

/** Escolhas já feitas e válidas até o nível atual. */
export function escolhaFeita(p: Personagem, id: string, nivel = p.nivel): OpcaoDeNivel | undefined {
  const e = todasAsEscolhas(p).find((x) => x.id === id);
  if (!e || e.nivel > nivel) return undefined;
  return e.opcoes.find((o) => o.id === valor(p, id));
}

export function pendenciasDeEscolhas(p: Personagem, nivel: number): string[] {
  return escolhasDoNivel(p, nivel)
    .filter((e) => !e.opcoes.some((o) => o.id === valor(p, e.id)))
    .map((e) => e.titulo);
}

/** Resumo para a ficha: "Caminho para a Perfeição: Reflexos" */
export function resumoDasEscolhas(p: Personagem): { titulo: string; escolha: string }[] {
  return todasAsEscolhas(p)
    .filter((e) => e.nivel <= p.nivel)
    .flatMap((e) => {
      const o = escolhaFeita(p, e.id);
      return o ? [{ titulo: e.titulo, escolha: o.nome }] : [];
    });
}
