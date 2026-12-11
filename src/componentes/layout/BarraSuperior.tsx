'use client';
import { BookOpen, Gem, Moon, ScrollText, Skull, Sparkles, Sun, Users } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const ITENS = [
  { href: '/', rotulo: 'Personagens', icone: Users },
  { href: '/magias', rotulo: 'Magias', icone: Sparkles },
  { href: '/talentos', rotulo: 'Talentos', icone: ScrollText },
  { href: '/itens', rotulo: 'Itens', icone: Gem },
  { href: '/bestiario', rotulo: 'Bestiário', icone: Skull },
];

const CHAVE_TEMA = 'hub-pf2e:tema';

function BotaoTema() {
  const [escuro, setEscuro] = useState<boolean | null>(null);

  useEffect(() => {
    setEscuro(document.documentElement.dataset.theme === 'dark' ||
      (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches));
  }, []);

  const alternar = () => {
    const novo = !escuro;
    setEscuro(novo);
    document.documentElement.dataset.theme = novo ? 'dark' : 'light';
    try {
      localStorage.setItem(CHAVE_TEMA, novo ? 'dark' : 'light');
    } catch {
      // armazenamento indisponível: o tema vale só para esta visita
    }
  };

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={escuro ? 'Usar tema claro' : 'Usar tema escuro'}
      className="rounded-full p-2 text-barra-texto/90 hover:bg-white/15 hover:text-barra-texto"
    >
      {escuro ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}

/** Script inline que aplica o tema salvo antes da primeira pintura. */
export const SCRIPT_TEMA = `try{var t=localStorage.getItem('${CHAVE_TEMA}');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export function BarraSuperior() {
  const caminho = usePathname();
  const ativo = (href: string) =>
    href === '/' ? caminho === '/' || caminho.startsWith('/personagens') : caminho.startsWith(href);

  return (
    <header className="sticky top-0 z-20 bg-barra text-barra-texto shadow-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
        <Link href="/" className="mr-2 flex shrink-0 items-center gap-2 font-titulo text-lg font-bold tracking-wide">
          <BookOpen aria-hidden className="size-5" />
          <span className="hidden sm:inline">Hub Pathfinder</span>
          <span className="sm:hidden">PF2e</span>
        </Link>
        <nav aria-label="Navegação principal" className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {ITENS.map(({ href, rotulo, icone: Icone }) => (
            <Link
              key={href}
              href={href}
              aria-current={ativo(href) ? 'page' : undefined}
              className="flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-barra-texto/85 hover:bg-white/15 hover:text-barra-texto aria-[current=page]:bg-white/20 aria-[current=page]:text-barra-texto"
            >
              <Icone aria-hidden className="size-4" />
              <span className="hidden md:inline">{rotulo}</span>
              <span className="md:hidden sr-only">{rotulo}</span>
            </Link>
          ))}
        </nav>
        <BotaoTema />
      </div>
    </header>
  );
}
