'use client';
import { calcularValores, modificador } from '@/regras/atributos';
import { formatarBonus } from '@/regras/proficiencia';
import { ATRIBUTOS, type Atributo } from '@/tipos/comum';
import { Secao, SIGLAS, type PropsPasso } from './ui';

type Marca = '+' | '−' | '+−' | '';

export function PassoAtributos({ p, alterar }: PropsPasso) {
  const { aumentos } = p;
  const livres = aumentos.livres;

  const alternar = (a: Atributo) => {
    if (livres.includes(a)) alterar({ aumentos: { ...aumentos, livres: livres.filter((x) => x !== a) } });
    else if (livres.length < 4) alterar({ aumentos: { ...aumentos, livres: [...livres, a] } });
  };

  // Linhas da tabela na ordem em que o livro aplica os aumentos
  const fontes: { nome: string; marca: (a: Atributo) => Marca }[] = [
    {
      nome: 'Ancestralidade',
      // Um aumento livre pode cair no atributo com falha: aparecem os dois
      marca: (a) =>
        `${aumentos.ancestralidade.includes(a) ? '+' : ''}${aumentos.falhasAncestralidade.includes(a) ? '−' : ''}` as Marca,
    },
    { nome: 'Biografia', marca: (a) => (aumentos.biografia.includes(a) ? '+' : '') },
    { nome: 'Classe', marca: (a) => (aumentos.classe === a ? '+' : '') },
    { nome: 'Livres', marca: (a) => (livres.includes(a) ? '+' : '') },
  ];

  const valores = calcularValores(aumentos, p.nivel);
  const valorFinal = (a: Atributo) => valores[a];

  return (
    <div className="space-y-8">
      <Secao
        titulo="Aumentos livres"
        descricao="No 1º nível você recebe 4 aumentos livres, cada um num atributo diferente. Um aumento soma +2 ao valor (ou +1 se já estiver em 18 ou mais)."
      >
        <div className="flex flex-wrap items-center gap-2">
          {ATRIBUTOS.map((a) => {
            const ativo = livres.includes(a);
            return (
              <button
                key={a}
                type="button"
                aria-pressed={ativo}
                disabled={!ativo && livres.length >= 4}
                onClick={() => alternar(a)}
                className="min-w-16 rounded-md border border-borda px-3 py-2 text-sm font-bold tracking-wide text-suave hover:border-destaque hover:text-texto disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:border-destaque aria-pressed:bg-destaque aria-pressed:text-destaque-texto"
              >
                {SIGLAS[a]}
              </button>
            );
          })}
          <span className="text-sm text-suave" aria-live="polite">
            {livres.length}/4 escolhidos
          </span>
        </div>
      </Secao>

      <Secao titulo="Resultado">
        <div className="overflow-x-auto rounded-xl border border-borda bg-superficie shadow-cartao">
          <table className="w-full min-w-[30rem] text-center text-sm">
            <thead>
              <tr className="border-b border-borda text-xs uppercase tracking-wide text-suave">
                <th scope="col" className="px-3 py-2 text-left font-semibold">
                  Fonte
                </th>
                {ATRIBUTOS.map((a) => (
                  <th key={a} scope="col" className="px-2 py-2 font-bold">
                    {SIGLAS[a]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fontes.map((f) => (
                <tr key={f.nome} className="border-b border-borda/60">
                  <th scope="row" className="px-3 py-2 text-left font-medium">
                    {f.nome}
                  </th>
                  {ATRIBUTOS.map((a) => {
                    const m = f.marca(a);
                    return (
                      <td key={a} className={`px-2 py-2 font-bold ${m === '−' ? 'text-destaque' : ''}`}>
                        {m || <span className="text-suave/50">·</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="bg-superficie-alta">
                <th scope="row" className="px-3 py-2 text-left font-semibold">
                  Valor
                </th>
                {ATRIBUTOS.map((a) => (
                  <td key={a} className="px-2 py-2 font-titulo text-base font-bold">
                    {valorFinal(a)}
                  </td>
                ))}
              </tr>
              <tr className="bg-superficie-alta">
                <th scope="row" className="px-3 py-2 text-left font-semibold">
                  Modificador
                </th>
                {ATRIBUTOS.map((a) => (
                  <td key={a} className="px-2 py-2 font-titulo text-base font-bold text-destaque">
                    {formatarBonus(modificador(valorFinal(a)))}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Secao>
    </div>
  );
}
