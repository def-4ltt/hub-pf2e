import { ListaBestiario } from '@/componentes/bestiario/ListaBestiario';
import { Cabecalho } from '@/componentes/ui/Cabecalho';
import { LegendaAcoes } from '@/componentes/ui/IconeAcao';

export default function PaginaBestiario() {
  return (
    <>
      <Cabecalho titulo="Bestiário" subtitulo="Fichas rápidas das criaturas dos Bestiários 1 e 2" acoes={<LegendaAcoes />} />
      <ListaBestiario />
    </>
  );
}
