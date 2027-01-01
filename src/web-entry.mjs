// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: leitor da saída web. Busca os artefatos publicados ao lado da página.
// A interface passa o resultado a createViewRead (src/ui/view-read.mjs).
import { createReader } from './data-reader.mjs';
import { createPortableReader } from './portable-reader.mjs';

// #88: textos já conferidos, só enquanto a página está aberta. limit em bytes, a dois por caractere.
export function createStore(limit = 8 * 1024 * 1024) {
  const kept = new Map();
  let used = 0;
  const id = (release_id, key) => `${release_id}/${key}`, size = text => text.length * 2;
  function drop(name) {
    used -= size(kept.get(name) ?? '');
    kept.delete(name);
  }
  return {
    // A ordem do Map é a de uso: o primeiro é o que está há mais tempo sem ser lido.
    get(release_id, key) {
      const name = id(release_id, key), text = kept.get(name);
      if (text !== undefined) { kept.delete(name); kept.set(name, text); }
      return text;
    },
    set(release_id, key, text) {
      const name = id(release_id, key);
      drop(name);
      if (size(text) > limit) return;
      kept.set(name, text);
      used += size(text);
      while (used > limit) drop(kept.keys().next().value);
    },
    // Só ficam as edições que continuam no índice.
    keep(release_ids) {
      for (const name of [...kept.keys()]) if (!release_ids.includes(name.split('/')[0])) drop(name);
    }
  };
}

// embedded: dados embutidos pela montagem do arquivo único (#92). Com eles, nada é pedido à rede.
export function createWebReader({ fetch = globalThis.fetch, base = 'data/', state = null, embedded = globalThis.__ATLAS_FILES__ }) {
  if (embedded) return createPortableReader(embedded, { state });
  const prefix = base === '' || base.endsWith('/') ? base : base + '/';
  return createReader({ store: createStore(), state, fetchText: async (file, { sha256, fresh, signal } = {}) => {
    // Conteúdo novo tem endereço novo. O índice, sem resumo, é sempre conferido com o servidor.
    const response = await fetch(prefix + file + (sha256 ? `?v=${sha256}` : ''), { signal, cache: fresh ? 'reload' : sha256 ? 'default' : 'no-cache' });
    if (!response.ok) throw new Error(String(response.status));
    return response.text();
  } });
}
