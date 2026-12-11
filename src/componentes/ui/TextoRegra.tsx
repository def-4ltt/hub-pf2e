// Renderiza o texto dos livros no formato gerado pelos importadores:
// parágrafos separados por linha em branco, itens "•", *itálico*, **negrito**,
// ícones de ação [1] [2] [3] [L] [R] e tabelas (linhas "| a | b |", a primeira é o cabeçalho).
import { Fragment } from 'react';
import { IconeAcao } from './IconeAcao';

const TOKEN = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[123LR]\])/g;

export function TextoInline({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(TOKEN).map((parte, i) => {
        if (parte.startsWith('**')) return <strong key={i}>{parte.slice(2, -2)}</strong>;
        if (parte.startsWith('*')) return <em key={i}>{parte.slice(1, -1)}</em>;
        const icone = parte.match(/^\[([123LR])\]$/);
        if (icone) {
          const c = icone[1];
          return <IconeAcao key={i} codigo={c === 'L' || c === 'R' ? c : (Number(c) as 1 | 2 | 3)} />;
        }
        return <Fragment key={i}>{parte}</Fragment>;
      })}
    </>
  );
}

function Tabela({ texto }: { texto: string }) {
  const [cabecalho, ...corpo] = texto
    .split('\n')
    .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-destaque/60">
            {cabecalho.map((c, i) => (
              <th key={i} className="px-2 py-1 text-left font-semibold">
                <TextoInline texto={c} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {corpo.map((linha, i) => (
            <tr key={i} className="border-b border-current/10 odd:bg-current/5">
              {linha.map((c, j) => (
                <td key={j} className="px-2 py-1 align-top">
                  <TextoInline texto={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TextoRegra({ texto }: { texto: string }) {
  const paragrafos = texto.split(/\n\n+/).filter(Boolean);
  // Agrupa itens "•" consecutivos numa lista
  const grupos: (string | string[])[] = [];
  for (const p of paragrafos) {
    if (p.startsWith('|')) grupos.push(p);
    else if (p.startsWith('•')) {
      const item = p.replace(/^•\s*/, '');
      const ultimo = grupos.at(-1);
      if (Array.isArray(ultimo)) ultimo.push(item);
      else grupos.push([item]);
    } else grupos.push(p);
  }

  return (
    <div className="space-y-2 leading-relaxed">
      {grupos.map((g, i) =>
        Array.isArray(g) ? (
          <ul key={i} className="list-disc space-y-1 pl-5 marker:text-destaque">
            {g.map((item, j) => (
              <li key={j}>
                <TextoInline texto={item} />
              </li>
            ))}
          </ul>
        ) : g.startsWith('|') ? (
          <Tabela key={i} texto={g} />
        ) : (
          <p key={i}>
            <TextoInline texto={g} />
          </p>
        ),
      )}
    </div>
  );
}
