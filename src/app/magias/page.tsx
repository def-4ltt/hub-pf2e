import { ListaMagias } from '@/componentes/compendio/ListaMagias';
import { Cabecalho } from '@/componentes/ui/Cabecalho';
import { LegendaAcoes } from '@/componentes/ui/IconeAcao';

export default function PaginaMagias() {
  return (
    <>
      <Cabecalho titulo="Magias" subtitulo="Magias, truques, magias de foco e rituais do Livro Básico" acoes={<LegendaAcoes />} />
      <ListaMagias />
    </>
  );
}
