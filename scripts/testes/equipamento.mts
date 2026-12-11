// Golpes, CA e carga com equipamento do catálogo.
// Uso: npx tsx scripts/testes/equipamento.mts
import { ARMADURAS, ARMAS, armaDoCatalogo, armaduraDoCatalogo } from '../../src/compendio/equipamentos.ts';
import { calcularCa, calcularCarga, calcularGolpe, penalidadesDeArmadura } from '../../src/regras/combate.ts';
import { criarPersonagemVazio } from '../../src/tipos/personagem.ts';

const p = { ...criarPersonagemVazio('t'), nome: 'Valeros', ancestralidadeId: 'humano', classeId: 'guerreiro' };
p.aumentos = { ancestralidade: ['for', 'con'], falhasAncestralidade: [], biografia: ['for', 'des'], classe: 'for', livres: ['for', 'des', 'con', 'sab'], porNivel: {} };
const arma = (id: string) => armaDoCatalogo(ARMAS.find((a) => a.id === id)!);
p.armas = [arma('espada-longa'), arma('arco-longo'), arma('rapieira'), arma('adaga')];
p.armas[0].potencia = 1;
p.armas[0].golpe = 1;
p.armadura = armaduraDoCatalogo(ARMADURAS.find((a) => a.id === 'armadura-completa')!);
for (const a of p.armas) {
  const g = calcularGolpe(p, a);
  console.log(`${a.nome.padEnd(14)} ${g.ataques.join('/')} | ${g.dano} | grau ${g.grau} ${g.atributo}`);
}
console.log('CA', calcularCa(p), 'penalidades', penalidadesDeArmadura(p), 'carga', calcularCarga(p));
