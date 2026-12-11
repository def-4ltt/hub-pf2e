import type { Metadata, Viewport } from 'next';
import { Cinzel, Lato } from 'next/font/google';
import { SCRIPT_TEMA } from '@/componentes/layout/BarraSuperior';
import { Moldura } from '@/componentes/layout/Moldura';
import './globals.css';

const fonteCorpo = Lato({ variable: '--fonte-corpo', subsets: ['latin'], weight: ['400', '700'] });
const fonteTitulo = Cinzel({ variable: '--fonte-titulo', subsets: ['latin'], weight: ['400', '700'] });

export const metadata: Metadata = {
  title: 'Hub PF2e',
  description: 'Fichas, magias, talentos e bestiário de Pathfinder 2e',
};

export const viewport: Viewport = { themeColor: '#d13235' };

export default function LayoutRaiz({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className={`${fonteCorpo.variable} ${fonteTitulo.variable} antialiased`}>
        <Moldura>{children}</Moldura>
      </body>
    </html>
  );
}
