'use client';
import { PainelSessao } from '@/componentes/sessao/PainelSessao';
import { PaginaDoPersonagem } from '@/componentes/layout/PaginaDoPersonagem';

export default function Pagina() {
  return <PaginaDoPersonagem render={(p) => <PainelSessao p={p} />} />;
}
