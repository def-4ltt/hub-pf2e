'use client';
import { FichaPersonagem } from '@/componentes/ficha/FichaPersonagem';
import { PaginaDoPersonagem } from '@/componentes/layout/PaginaDoPersonagem';

export default function Pagina() {
  return <PaginaDoPersonagem render={(p) => <FichaPersonagem p={p} />} />;
}
