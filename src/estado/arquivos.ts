// Exportar e importar fichas como arquivo .json, para trocar com os jogadores.
import { VERSAO_ESQUEMA_PERSONAGEM, criarPersonagemVazio, type Personagem } from '@/tipos/personagem';
import { gerarId } from './armazenamento';

export function exportarPersonagem(p: Personagem) {
  const blob = new Blob([JSON.stringify({ formato: 'hub-pf2e/personagem', ...p }, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(p.nome || 'personagem').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Lê um arquivo exportado. Campos ausentes recebem os padrões de uma ficha
 * vazia; a ficha importada ganha um id novo para não sobrescrever outra.
 */
export async function lerArquivoPersonagem(arquivo: File): Promise<Personagem> {
  const dados = JSON.parse(await arquivo.text()) as Partial<Personagem> & { formato?: string };
  if (dados.formato !== 'hub-pf2e/personagem' || typeof dados.nome !== 'string') {
    throw new Error('Este arquivo não é uma ficha exportada pelo Hub PF2e.');
  }
  if ((dados.versaoEsquema ?? 0) > VERSAO_ESQUEMA_PERSONAGEM) {
    throw new Error('A ficha foi criada por uma versão mais nova do Hub.');
  }
  const { formato: _formato, ...resto } = dados;
  void _formato;
  const id = gerarId();
  const agora = new Date().toISOString();
  return { ...criarPersonagemVazio(id), ...resto, id, atualizadoEm: agora };
}
