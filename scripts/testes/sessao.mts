// Recursos de sessão de um clérigo de 1º nível.
// Uso: npx tsx scripts/testes/sessao.mts
import { calcularCa, calcularMagia } from '../../src/regras/combate.ts';
import { espacosDoDia, focoInicialSugerido, fonteDivina } from '../../src/regras/sessao.ts';
import { criarPersonagemVazio } from '../../src/tipos/personagem.ts';

const p = { ...criarPersonagemVazio('t'), nome: 'Kyra', ancestralidadeId: 'humano', herancaId: 'heranca-versatil', classeId: 'clerigo', escolhasClasse: { doutrina: 'capelao-da-guerra' } };
p.aumentos = { ancestralidade: ['sab', 'car'], falhasAncestralidade: [], biografia: ['sab', 'for'], classe: 'sab', livres: ['sab', 'car', 'con', 'for'], porNivel: {} };
console.log('espaços', JSON.stringify(espacosDoDia(p)), 'fonte divina', fonteDivina(p), 'foco', focoInicialSugerido(p));
console.log('magia', calcularMagia(p), 'CA sem armadura', calcularCa(p));
p.armadura = { nome: 'Cota de malha', categoria: 'media', bonusCa: 4, limiteDes: 1 };
console.log('CA cota (clérigo não treinado em média)', calcularCa(p));
