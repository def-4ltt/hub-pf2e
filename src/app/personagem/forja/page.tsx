'use client';
import { PainelForja } from '@/componentes/forja/PainelForja';
import { PaginaDoPersonagem } from '@/componentes/layout/PaginaDoPersonagem';

export default function Pagina() {
  return <PaginaDoPersonagem render={(p) => <PainelForja p={p} />} />;
}
