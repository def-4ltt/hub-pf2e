// Subida de nível: espaços, pendências, incrementos e magias.
// Uso: npx tsx scripts/testes/nivel.mts
import { calcularFicha } from '../../src/regras/ficha.ts';
import { concessoesDoNivel, metaDeMagias, pendenciasDeMagias, pendenciasDoNivel, reduzirPara } from '../../src/regras/progressao.ts';
import { espacosDoNivel } from '../../src/regras/talentos.ts';
import { criarPersonagemVazio, type Personagem } from '../../src/tipos/personagem.ts';

const guerreiro: Personagem = { ...criarPersonagemVazio('g'), nome: 'Valeros', ancestralidadeId: 'humano', herancaId: 'heranca-versatil', classeId: 'guerreiro', nivel: 5 };
guerreiro.aumentos = { ancestralidade: ['for', 'con'], falhasAncestralidade: [], biografia: ['for', 'des'], classe: 'for', livres: ['for', 'des', 'con', 'sab'], porNivel: {} };
for (let n = 2; n <= 5; n++) {
  const c = concessoesDoNivel(guerreiro, n);
  console.log(`nv${n}: espaços [${espacosDoNivel(guerreiro, n).map((e) => e.id)}] incrementos ${c.incrementosPericia} atributos ${c.melhoriasAtributo} caract [${c.caracteristicas.map((x) => x.nome)}]`);
  console.log(`      pendências: ${pendenciasDoNivel(guerreiro, n).join('; ') || 'nenhuma'}`);
}
const antes = calcularFicha(guerreiro);
guerreiro.aumentos.porNivel = { 5: ['for', 'des', 'con', 'sab'] };
const depois = calcularFicha(guerreiro);
console.log('PV nv5', antes.pvMaximo, '→ com melhorias', depois.pvMaximo, '| FOR', antes.valores.for, '→', depois.valores.for, '| Von', depois.salvamentos?.vontade);
guerreiro.talentos = [{ espaco: 'classe-4', talentoId: 'x' }, { espaco: 'pericia-2', talentoId: 'y' }];
console.log('reduzir p/ 3:', JSON.stringify(reduzirPara(guerreiro, 3)));

for (const [classeId, escolhas] of [['mago', { 'escola-arcana': 'evocacao' }], ['feiticeiro', { linhagem: 'draconica' }], ['bardo', { musas: 'maestro' }]] as const) {
  const p = { ...criarPersonagemVazio(classeId), classeId, nivel: 5, escolhasClasse: escolhas as Record<string, string> };
  console.log(classeId, JSON.stringify(metaDeMagias(p)), '|', pendenciasDeMagias(p).join('; '));
}
