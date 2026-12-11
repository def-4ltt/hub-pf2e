// Endereços das páginas com id. O id vai na query (?id=) para o site poder
// ser exportado como estático (Cloudflare Pages): as fichas vivem no navegador
// de cada jogador e não existem na hora do build.
export type SubpaginaPersonagem = 'progressao' | 'sessao' | 'forja';

export const rotaPersonagem = (id: string, sub?: SubpaginaPersonagem) =>
  `/personagem${sub ? `/${sub}` : ''}?id=${encodeURIComponent(id)}`;

export const rotaCriatura = (id: string) => `/bestiario/criatura?id=${encodeURIComponent(id)}`;
