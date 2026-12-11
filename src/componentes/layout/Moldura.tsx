import { BarraSuperior } from './BarraSuperior';
import { ProvedorEstado } from './ProvedorEstado';

/** Estrutura base de todas as telas: barra superior + área de conteúdo. */
export function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <ProvedorEstado>
      <div className="flex min-h-dvh flex-col">
        <BarraSuperior />
        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 md:py-10">{children}</main>
      </div>
    </ProvedorEstado>
  );
}
