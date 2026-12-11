// Teste rápido do fluxo do criador: monta um personagem e confere validações e cálculos.
// Uso: npx tsx scripts/testes/criador.mts
import { PASSOS } from '../../src/componentes/criador/passos.ts';
import { calcularFicha } from '../../src/regras/ficha.ts';
import { criarPersonagemVazio } from '../../src/tipos/personagem.ts';

const p = criarPersonagemVazio('teste');
const pendentes = () => PASSOS.filter((d) => !d.emBreve && d.id !== 'revisao').map((d) => `${d.id}: ${d.validar(p).join('; ') || 'ok'}`);
console.log('VAZIO\n ', pendentes().join('\n  '));

Object.assign(p, {
  nome: 'Harsk',
  ancestralidadeId: 'anao',
  herancaId: 'anao-das-rochas',
  biografiaId: 'acolito',
  classeId: 'clerigo',
  escolhasClasse: { doutrina: 'sacerdote-enclausurado' },
});
p.aumentos = {
  ancestralidade: ['con', 'sab', 'for'],
  falhasAncestralidade: ['car'],
  biografia: ['sab', 'des'],
  classe: 'sab',
  livres: ['for', 'con', 'sab', 'int'],
  porNivel: {},
};
console.log('PREENCHIDO\n ', pendentes().join('\n  '));
console.log('revisão:', PASSOS.at(-1)!.validar(p));
const f = calcularFicha(p);
console.log('valores', f.valores, 'mods', f.modificadores);
console.log('PV', f.pvMaximo, 'Percepção', f.percepcao, 'Salv', f.salvamentos, 'CD classe', f.cdClasse);

// Erros de regra
p.aumentos.livres = ['for', 'for', 'sab'];
p.aumentos.biografia = ['for', 'for'];
console.log('ERROS\n ', pendentes().join('\n  '));
