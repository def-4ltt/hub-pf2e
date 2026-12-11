import type { Raridade } from '@/tipos/comum';

// Cores de raridade dos livros de PF2e
const CORES_RARIDADE: Record<Raridade, string> = {
  comum: '',
  incomum: '!bg-[#98513d]',
  raro: '!bg-[#002664]',
  unico: '!bg-[#54166e]',
};

/** Etiqueta de traço, no estilo das caixas de traço dos livros. */
export function Traco({ nome, raridade }: { nome: string; raridade?: Raridade }) {
  return (
    <span
      className={`inline-block border-2 border-traco-borda bg-traco px-1.5 py-px text-[0.68rem] font-bold uppercase tracking-wider text-white ${
        raridade ? CORES_RARIDADE[raridade] : ''
      }`}
    >
      {nome}
    </span>
  );
}
