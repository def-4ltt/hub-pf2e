import { ListaTalentos } from '@/componentes/compendio/ListaTalentos';
import { Cabecalho } from '@/componentes/ui/Cabecalho';
import { LegendaAcoes } from '@/componentes/ui/IconeAcao';

export default function PaginaTalentos() {
  return (
    <>
      <Cabecalho titulo="Talentos" subtitulo="Ancestralidade, classe, gerais, perícia e arquétipo do Livro Básico" acoes={<LegendaAcoes />} />
      <ListaTalentos />
    </>
  );
}
