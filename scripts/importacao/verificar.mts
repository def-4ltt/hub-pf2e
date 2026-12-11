// Varre os JSON gerados atrás de sinais de erro de extração.
// Uso: npx tsx scripts/importacao/verificar.mts
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PASTA_DADOS } from './comum.mts';

interface Entrada {
  id: string;
  nome: string;
  descricao: string;
  resultados?: Record<string, string>;
  fonte: { pagina?: number };
}

const SEM_FIM = /[.!?:)*”"|]$/;

function verificar(rotulo: string, entradas: Entrada[]) {
  const problemas: string[] = [];
  const ref = (e: Entrada) => `${e.nome} (p. ${e.fonte.pagina})`;

  for (const e of entradas) {
    if (!e.nome) problemas.push(`sem nome: ${e.id} p. ${e.fonte.pagina}`);
    if (!e.descricao) problemas.push(`${ref(e)}: sem descrição`);
    const paragrafos = e.descricao.split('\n\n');
    if (paragrafos.some((p) => /^[a-zà-ú]/.test(p))) problemas.push(`${ref(e)}: parágrafo começando em minúscula`);
    if (e.descricao && !SEM_FIM.test(e.descricao)) problemas.push(`${ref(e)}: descrição termina sem pontuação`);
    for (const [k, v] of Object.entries(e.resultados ?? {})) {
      if (!SEM_FIM.test(v)) problemas.push(`${ref(e)}: resultado "${k}" termina sem pontuação`);
    }
    if (/-\d+$/.test(e.id)) problemas.push(`${ref(e)}: id duplicado ${e.id}`);
  }

  console.log(`\n${rotulo}: ${entradas.length} entradas, ${problemas.length} para revisar`);
  for (const p of problemas) console.log(`  - ${p}`);
}

for (const arquivo of ['magias.json', 'talentos.json']) {
  const dados = JSON.parse(await readFile(path.join(PASTA_DADOS, arquivo), 'utf8')) as Entrada[];
  verificar(arquivo, dados);
}

// Criaturas: sem CA/PV ou sem nenhuma ação ofensiva indica bloco cortado
interface CriaturaResumo {
  nome: string;
  fonte: { pagina?: number };
  defesas: { ca: number; pv: number };
  golpes: unknown[];
  conjuracao: unknown[];
  habilidades: { secao: string }[];
}
for (const arquivo of ['criaturas-b1.json', 'criaturas-b2.json']) {
  const dados = JSON.parse(await readFile(path.join(PASTA_DADOS, arquivo), 'utf8')) as CriaturaResumo[];
  const problemas = dados.flatMap((c) => {
    const p: string[] = [];
    if (!c.defesas.ca || !c.defesas.pv) p.push('sem CA ou PV');
    if (!c.golpes.length && !c.conjuracao.length && !c.habilidades.some((h) => h.secao === 'ofensiva')) p.push('sem ações ofensivas');
    return p.length ? [`${c.nome} (p. ${c.fonte.pagina}): ${p.join(', ')}`] : [];
  });
  console.log(`\n${arquivo}: ${dados.length} entradas, ${problemas.length} para revisar`);
  for (const p of problemas) console.log(`  - ${p}`);
}
