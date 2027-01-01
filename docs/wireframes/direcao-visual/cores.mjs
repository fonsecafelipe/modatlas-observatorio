// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// Cores das propostas B e C, em quatro padrões. `node cores.mjs` confere as distâncias em visão típica,
// protanopia, deuteranopia, tritanopia (matrizes de Machado et al., 2009, severidade 1) e escala de cinza.
// tons: do menor ao maior valor · vazio: país sem dado · linha: segundo tema · halo: contorno claro ou escuro das linhas
export const CORES = {
  B: { nome: 'Tintas têxteis', mar: '#e9eff0', padroes: {
    padrao: { vazio: '#fcfbf8', tons: ['#f1c3b8', '#dd8078', '#b43a48', '#6c1428'], linha: '#16235f', halo: '#ffffff' },
    vermelhoVerde: { vazio: '#fcfbf8', tons: ['#f2d48c', '#d49f35', '#9a681a', '#573408'], linha: '#10205f', halo: '#ffffff' },
    azulAmarelo: { vazio: '#fcfbf8', tons: ['#f3c0bd', '#dc7a7c', '#b03345', '#671226'], linha: '#003b3d', halo: '#ffffff' },
    semCor: { vazio: '#ffffff', tons: ['#d2d2d2', '#a2a2a2', '#707070', '#3f3f3f'], linha: '#000000', halo: '#ffffff' } } },
  C: { nome: 'Digital', mar: '#0d131c', padroes: {
    padrao: { vazio: '#27303d', tons: ['#1f6f86', '#36a3a6', '#83d3b8', '#e6f8d3'], linha: '#ffa36b', halo: '#0d131c' },
    vermelhoVerde: { vazio: '#27303d', tons: ['#4a6c9e', '#8d97a6', '#ccba72', '#fff0a8'], linha: '#ffffff', halo: '#0d131c' },
    azulAmarelo: { vazio: '#27303d', tons: ['#93394c', '#cf6470', '#f0a29f', '#ffe3dc'], linha: '#5ff0e2', halo: '#0d131c' },
    semCor: { vazio: '#242424', tons: ['#626262', '#959595', '#c6c6c6', '#f7f7f7'], linha: '#ffffff', halo: '#000000' } } },
};
const lin = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
const M = { tipica: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]],
  deuteranopia: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.011820, .042940, .968881]],
  tritanopia: [[1.255528, -.076749, -.178779], [-.078411, .930809, .147602], [.004733, .691367, .303900]],
  cinza: [[.2126, .7152, .0722], [.2126, .7152, .0722], [.2126, .7152, .0722]] };
const lab = (h, m) => { const c = lin(h), [r, g, b] = m.map(l => Math.min(1, Math.max(0, l[0] * c[0] + l[1] * c[1] + l[2] * c[2])));
  const [l, a, s] = [[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]].map(k => Math.cbrt(k[0] * r + k[1] * g + k[2] * b));
  return [.2104542553 * l + .7936177850 * a - .0040720468 * s, 1.9779984951 * l - 2.4285922050 * a + .4505937099 * s, .0259040371 * l + .7827717662 * a - .8086757660 * s]; };
export const distancia = (a, b, m = M.tipica) => 100 * Math.hypot(...lab(a, m).map((x, i) => x - lab(b, m)[i]));
export function conferir() {
  return Object.entries(CORES).flatMap(([p, { mar, padroes }]) => Object.entries(padroes).flatMap(([k, c]) => Object.entries(M).map(([visao, m]) => {
    const s = [c.vazio, ...c.tons], viz = s.slice(1).map((x, i) => distancia(x, s[i], m));
    return { proposta: p, padrao: k, visao, tons: Math.min(...viz), vazioMar: distancia(c.vazio, mar, m), linhas: Math.min(...s.map(f => distancia(c.linha, f, m))), comHalo: Math.min(...s.map(f => Math.max(distancia(c.linha, f, m), distancia(c.halo, f, m)))) };
  })));
}
if (globalThis.process?.argv?.[1]?.endsWith('cores.mjs')) {
  const r = conferir(); console.table(r.map(x => Object.fromEntries(Object.entries(x).map(([k, y]) => [k, typeof y === 'number' ? +y.toFixed(1) : y]))));
  const ruins = r.filter(x => x.tons < 10 || x.comHalo < 20); console.log(ruins.length ? `${ruins.length} combinações abaixo do mínimo` : 'Todas passam: tons vizinhos ≥ 10 e linhas ou contorno ≥ 20 (OKLab × 100).'); process.exitCode = ruins.length ? 1 : 0;
}
