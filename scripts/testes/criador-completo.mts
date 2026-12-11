// Fluxo completo do criador com três personagens de exemplo.
// Uso: npx tsx scripts/testes/criador-completo.mts
import { PASSOS } from '../../src/componentes/criador/passos.ts';
import { MAGIAS } from '../../src/compendio/magias.ts';
import { conjuracaoInicial } from '../../src/regras/conjuracao.ts';
import { espacosDoPrimeiroNivel, talentosConcedidos } from '../../src/regras/talentos.ts';
import { escolhasDePericiaDaClasse, periciasAutomaticas, quantidadeAdicionais } from '../../src/regras/treinamento.ts';
import { criarPersonagemVazio, type Personagem } from '../../src/tipos/personagem.ts';
import { TALENTOS } from '../../src/compendio/talentos.ts';

function relatorio(p: Personagem) {
  console.log(`\n=== ${p.nome}`);
  console.log('automáticas:', periciasAutomaticas(p).map((a) => `${a.chave}(${a.origem})`).join(', '));
  console.log('escolhas da classe:', escolhasDePericiaDaClasse(p).map((e) => `${e.descricao} [${e.opcoes}]`).join(' | ') || '-');
  console.log('adicionais:', quantidadeAdicionais(p));
  console.log('espaços de talento:', espacosDoPrimeiroNivel(p).map((e) => `${e.id}: ${TALENTOS.filter(e.aceita).length} opções`).join(', '));
  console.log('concedidos:', talentosConcedidos(p).map((c) => `${c.nome}${c.talento ? '' : ' (não achado!)'}`).join(', ') || '-');
  console.log('conjuração:', JSON.stringify(conjuracaoInicial(p)));
  for (const d of PASSOS) console.log(`  ${d.id}: ${d.validar(p).join('; ') || 'ok'}`);
}

const base = (nome: string, extra: Partial<Personagem>): Personagem => ({ ...criarPersonagemVazio(nome), nome, ...extra });

const druida = base('Lini', {
  ancestralidadeId: 'gnomo', herancaId: 'gnomo-sensitivo', biografiaId: 'herbalista', classeId: 'druida',
  escolhasClasse: { 'ordem-druidica': 'animais' },
  aumentos: { ancestralidade: ['con', 'car', 'sab'], falhasAncestralidade: ['for'], biografia: ['sab', 'des'], classe: 'sab', livres: ['sab', 'con', 'des', 'int'], porNivel: {} },
});
relatorio(druida);

const feiticeira = base('Seoni', {
  ancestralidadeId: 'humano', herancaId: 'heranca-versatil', biografiaId: 'nomade', classeId: 'feiticeiro',
  escolhasClasse: { linhagem: 'draconica' }, escolhasBiografia: { saber: 'Saber relacionado a desertos' },
  aumentos: { ancestralidade: ['car', 'con'], falhasAncestralidade: [], biografia: ['sab', 'des'], classe: 'car', livres: ['car', 'con', 'des', 'int'], porNivel: {} },
});
const trad = conjuracaoInicial(feiticeira)!.tradicao!;
feiticeira.conjuracao = [{
  id: 'feiticeiro', tradicao: trad, tipo: 'espontanea',
  repertorio: [
    ...MAGIAS.filter((m) => m.categoria === 'truque' && m.tradicoes.includes(trad) && m.raridade === 'comum').slice(0, 4).map((m) => m.id),
    ...MAGIAS.filter((m) => m.categoria === 'magia' && m.nivel === 1 && m.tradicoes.includes(trad) && m.raridade === 'comum').slice(0, 2).map((m) => m.id),
  ],
}];
relatorio(feiticeira);

const mago = base('Ezren', {
  ancestralidadeId: 'humano', herancaId: 'meio-elfo', biografiaId: 'estudioso', classeId: 'mago',
  escolhasClasse: { 'escola-arcana': 'evocacao', 'tese-arcana': 'substituicao-de-magia' }, escolhasBiografia: { pericia: 'arcanismo' },
  aumentos: { ancestralidade: ['int', 'des'], falhasAncestralidade: [], biografia: ['int', 'con'], classe: 'int', livres: ['int', 'con', 'des', 'sab'], porNivel: {} },
});
relatorio(mago);
