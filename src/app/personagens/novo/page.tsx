import { CriadorDeFicha } from '@/componentes/criador/CriadorDeFicha';
import { Cabecalho } from '@/componentes/ui/Cabecalho';

export default function PaginaNovoPersonagem() {
  return (
    <>
      <Cabecalho titulo="Novo personagem" subtitulo="Criador de ficha passo a passo · o rascunho é salvo automaticamente" />
      <CriadorDeFicha />
    </>
  );
}
