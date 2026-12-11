// Cloudflare Pages: todo o site fica atrás de um login único (usuário e senha
// compartilhados pela mesa). Credenciais nas variáveis secretas USUARIO e SENHA.
export async function onRequest({ request, env, next }) {
  const esperado = `Basic ${btoa(`${env.USUARIO}:${env.SENHA}`)}`;
  if (env.USUARIO && env.SENHA && request.headers.get('Authorization') === esperado) {
    const resposta = await next();
    const comCabecalho = new Response(resposta.body, resposta);
    // Conteúdo dos livros: fora dos buscadores
    comCabecalho.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return comCabecalho;
  }
  return new Response('Acesso restrito à mesa.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Hub PF2e", charset="UTF-8"', 'X-Robots-Tag': 'noindex, nofollow' },
  });
}
