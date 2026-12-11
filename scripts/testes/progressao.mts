// Graus de proficiência ao longo dos níveis para algumas classes.
// Uso: npx tsx scripts/testes/progressao.mts
import { aumentosDeProficiencia, grausNoNivel } from '../../src/regras/proficiencias.ts';
import { criarPersonagemVazio } from '../../src/tipos/personagem.ts';

const G = ['D', 'T', 'E', 'M', 'L'];
for (const [classeId, escolhas] of [
  ['guerreiro', {}],
  ['mago', { 'escola-arcana': 'evocacao' }],
  ['clerigo', { doutrina: 'capelao-da-guerra' }],
  ['clerigo', { doutrina: 'sacerdote-enclausurado' }],
  ['ladino', { 'esquema-de-ladino': 'rufiao' }],
] as const) {
  const p = { ...criarPersonagemVazio('t'), classeId, escolhasClasse: escolhas as Record<string, string> };
  console.log(`\n# ${classeId} ${JSON.stringify(escolhas)}`);
  for (const a of aumentosDeProficiencia(p)) console.log(`   ${String(a.nivel).padStart(2)} ${a.origem}: ${a.alvo.slice(0, 70)} → ${G[a.grau]}`);
  for (const n of [1, 5, 11, 20]) {
    const g = grausNoNivel(p, n)!;
    console.log(`  nv${n}: Per ${G[g.percepcao]} F/R/V ${G[g.fortitude]}${G[g.reflexos]}${G[g.vontade]} CD ${G[g.cdClasse]} Mag ${G[g.magia]} | atq ${g.ataques.map((a) => `${a.alvo}:${G[a.grau]}`).join(', ')} | def ${g.defesas.map((a) => `${a.alvo}:${G[a.grau]}`).join(', ')}`);
  }
}
