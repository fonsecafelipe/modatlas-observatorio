// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import { REASONS } from '../slice.mjs';

// #87/#88. Uma instância por vista. O leitor é responsável pelo transporte.
// present recebe cada estado. Quem chama decide o que mostrar: web-view.mjs mantém a vista anterior até `ready`.
const viewMessages = new Map([
  ['EMPTY', 'Nenhum registro neste recorte. Revise os filtros.'],
  ['UNAVAILABLE', 'Não foi possível acessar os dados.'],
  ['INSECURE', 'Os dados só abrem em conexão segura. Use o endereço com https.'],
  ['WITHDRAWN', 'Esta edição foi retirada.'],
  ['NO_EDITION', 'Nenhuma edição está disponível no momento.'],
  ['RELEASE_UNKNOWN', 'Esta edição não está mais disponível. Recarregue a página.'],
  ['INTEGRITY', 'Não foi possível confirmar a integridade dos dados.'],
  ['BLOCKED', 'A exibição deste conteúdo não está autorizada.'],
  ['CONVERTER', 'Esta edição requer outra versão do conversor.'],
  ['SOURCE_CHOICE', 'Confira a fonte e a edição selecionadas.'],
  ['PERIOD_CHOICE', 'Confira o período selecionado.'],
  ['DIMENSION_CHOICE', 'Confira os filtros da série.'],
  ['SERIES', 'A série não está disponível nesta edição.'],
  ['SELECTION', 'Confira a seleção de até duas camadas.'],
  ...Object.entries(REASONS),
  ['FAILED', 'Não foi possível abrir esta vista.']
]);

// Código e texto de uma falha de leitura. Código desconhecido vira FAILED.
export function readFailure(error) {
  const code = viewMessages.has(error?.code) ? error.code : 'FAILED';
  const day = code === 'WITHDRAWN' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(error.date);
  return { code, message: day ? `Esta edição foi retirada em ${day[3]}/${day[2]}/${day[1]}.` : viewMessages.get(code) };
}

export function createViewRead(reader, present) {
  let current = 0, transfer = null;

  // O número muda antes do cancelamento, para a falha do pedido antigo ser descartada.
  function replace() {
    current++;
    transfer?.abort();
    transfer = new AbortController();
    return current;
  }

  function clear() {
    replace();
    present({ status: 'idle', message: 'Vista limpa.' });
  }

  async function load(release_id, selection = []) {
    const request = replace(), signal = transfer.signal;
    if (!Array.isArray(selection) || selection.length > 2 || selection.some(item => !item || typeof item !== 'object')) {
      present({ status: 'error', code: 'SELECTION', message: viewMessages.get('SELECTION') });
      return;
    }
    const neutral = selection.length === 0;
    // Fixar a consulta antes do primeiro await. O estado dos filtros pode mudar durante a leitura.
    const layers = selection.map(item => ({
      ...item, dimensions: item.dimensions && { ...item.dimensions }, period: item.period && { ...item.period }
    }));
    present({ status: 'loading', message: neutral ? 'Carregando temas…' : 'Carregando camadas…' });
    // Uma ação pode restaurar a edição e definir as camadas no mesmo turno.
    await Promise.resolve();
    if (request !== current) return;
    let response;
    try {
      response = neutral ? await reader.catalog(release_id, { signal }) : await reader.read(release_id, layers, { signal });
    } catch (error) {
      if (request !== current) return;
      present({ status: 'error', ...readFailure(error) });
      return;
    }
    // Mesmo ID em A → B → A não significa a mesma solicitação.
    if (request !== current) return;
    if (response?.release_id !== release_id || !response?.data) {
      present({ status: 'error', code: 'INTEGRITY', message: viewMessages.get('INTEGRITY') });
      return;
    }
    present({ status: neutral ? 'catalog' : 'ready', response,
      message: neutral ? 'Temas disponíveis.' : 'Vista carregada.' });
  }

  return { load, clear };
}
