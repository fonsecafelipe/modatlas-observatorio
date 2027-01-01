// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Montagem de HTML com texto tratado como texto por padrão.
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

class SafeHtml {
  #text;
  constructor(text) { this.#text = text; }
  toString() { return this.#text; }
}

function toHtml(value) {
  if (value instanceof SafeHtml) return value.toString();
  if (Array.isArray(value)) return value.map(toHtml).join('');
  if (value === null || value === undefined || value === false) return '';
  return String(value).replace(/[&<>"']/g, char => ESCAPES[char]);
}

export function html(strings, ...values) {
  return new SafeHtml(strings.reduce((out, part, index) => out + toHtml(values[index - 1]) + part));
}

// Só para marcação constante escrita no código. Nunca recebe texto dos dados.
export function raw(constant) { return new SafeHtml(String(constant)); }

// Lista com separador, sem perder a marcação dos itens.
export function joinHtml(items, separator) {
  return new SafeHtml(items.map(toHtml).join(toHtml(separator)));
}

// Único ponto que escreve HTML na página. Texto comum é recusado.
export function setHtml(node, content) {
  if (!(content instanceof SafeHtml)) throw new TypeError('setHtml só aceita o resultado de html.');
  node.innerHTML = content.toString();
}

export function safeUrl(value) {
  if (typeof value !== 'string' || !/^https?:\/\//.test(value) || /[\s|]/.test(value)) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && url.hostname ? value : null;
  } catch { return null; }
}
