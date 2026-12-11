'use client';
import { PaginaProgressao } from '@/componentes/progressao/PaginaProgressao';
import { PaginaDoPersonagem } from '@/componentes/layout/PaginaDoPersonagem';

export default function Pagina() {
  return <PaginaDoPersonagem render={(p) => <PaginaProgressao p={p} />} />;
}
