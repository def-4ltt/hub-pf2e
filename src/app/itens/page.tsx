import { ListaItens } from '@/componentes/compendio/ListaItens';
import { Cabecalho } from '@/componentes/ui/Cabecalho';
import { LegendaAcoes } from '@/componentes/ui/IconeAcao';

export default function PaginaItens() {
  return (
    <>
      <Cabecalho titulo="Itens" subtitulo="Itens alquímicos, consumíveis e permanentes do capítulo de Tesouros" acoes={<LegendaAcoes />} />
      <ListaItens />
    </>
  );
}
