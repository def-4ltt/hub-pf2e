# Hub Pathfinder 2e

Aplicação web para a minha mesa de Pathfinder 2e: compêndio de regras, criação de personagens em etapas, progressão de nível, gerenciamento de sessão e forja de runas.

Site: https://hub-pf2e.pages.dev (acesso restrito à mesa)

## Funcionalidades

- **Criador de ficha em etapas**: ancestralidade, herança, biografia, classe, atributos, perícias e talentos.
- **Progressão**: subida de nível com escolhas editáveis, magias e proficiências por nível.
- **Compêndio**: magias, talentos, itens e bestiário, com busca e filtros.
- **Sessão**: painel para acompanhar o personagem durante o jogo.
- **Forja de runas** e inventário com equipamento do catálogo.
- Fichas salvas no navegador, com importação e exportação em JSON.

## Stack

Next.js (exportação estática) · React · TypeScript · Zustand · Tailwind · Cloudflare Pages (login da mesa via Pages Functions)

## Dados

O conteúdo das regras sai dos livros e **não está neste repositório**, por direitos autorais.
Os importadores em `scripts/importacao/` leem os PDFs do próprio jogador e geram os arquivos em `src/dados/`.

## Rodar

```bash
npm install
npm run dev
```

Desenvolvido com apoio de IA.
