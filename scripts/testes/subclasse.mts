// Confere as concessões extraídas de cada opção de subclasse.
// Uso: npx tsx scripts/testes/subclasse.mts
import { CLASSES, escolhasDeClasse } from '../../src/compendio/opcoes.ts';
import { concessoesDaOpcao } from '../../src/regras/subclasse.ts';

for (const c of CLASSES) {
  for (const e of escolhasDeClasse(c)) {
    for (const o of e.opcoes!) {
      const r = concessoesDaOpcao(o);
      const extras = [r.tradicao, r.magiaDeFocoInicial, r.magiasConcedidas && JSON.stringify(r.magiasConcedidas).slice(0, 60)].filter(Boolean);
      console.log(`${c.id}/${o.nome}: perícias=[${r.pericias}] talentos=[${r.talentos.join('; ')}] ${extras.join(' | ')}`);
    }
  }
}
