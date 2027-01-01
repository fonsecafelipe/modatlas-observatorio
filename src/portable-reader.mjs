// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #92: transporte do arquivo único. Lê só os textos que a montagem embutiu nele, sem rede.
import { createReader } from './data-reader.mjs';

// files: objeto caminho → texto, como a montagem o grava, ou Map de buildArtifacts. state: o que a página declara.
export function createPortableReader(files, { state = null } = {}) {
  const snapshot = files instanceof Map ? new Map(files) : new Map(Object.entries(files));
  return createReader({ state, embedded: true, fetchText: async file => {
    const text = snapshot.get(file);
    if (typeof text !== 'string') throw new Error('Arquivo ausente da cópia.');
    return text;
  } });
}
