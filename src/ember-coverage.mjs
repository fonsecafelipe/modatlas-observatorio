// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// D07. Conferência de cobertura antes da conversão. Sem leitura de arquivos ou publicação.
// Assinatura do CSV da edição de 01/12/2026. As decisões abaixo valem só para ela.
export const EDITION = '130295933e12e7918c64a998b71aef07e7c139d470b1c0f520a937a1767b3f81';
// Decisão 34: a Ember usa XKX para Kosovo, e o mapa usa KOS. O vínculo não autoriza os valores.
const MAP_CODE = { XKX: 'KOS' };
const indicators = ['emissions_intensity_gco2e_per_kwh', 'renewable_share_pct', 'generation_twh'];

// Evidência extraída pelo chamador do CSV conferido, sem arredondar os campos.
function approvedShare(id, value, evidence) {
  if (evidence?.sha256 !== EDITION ||
      evidence.year !== 2025 || !['ETH', 'ISL'].includes(id) || value <= 100) return false;
  const row = evidence.generation?.[id];
  return row?.renewableShare === value && row.totalShare === value &&
    Number.isFinite(row.totalTWh) && row.totalTWh > 0 && row.renewableTWh === row.totalTWh;
}

export function emberCoverage(values, geometryIds, evidence) {
  const geometry = new Set(geometryIds);
  const rows = Object.entries(values);
  const linked = id => (evidence?.sha256 === EDITION && MAP_CODE[id]) || id;
  if (!rows.length || rows.some(([id, row]) =>
    !/^[A-Z]{3}$/.test(id) || !row || typeof row !== 'object' || Array.isArray(row))) {
    throw new Error('Recorte territorial inválido');
  }
  if (new Set(rows.map(([id]) => linked(id))).size !== rows.length) throw new Error('Dois códigos para o mesmo território');
  return Object.fromEntries(indicators.map(key => {
    const table = [], map = [], missing = [], withoutGeometry = [], review = [];
    for (const [code, row] of rows) {
      const id = linked(code);
      const value = row[key];
      if (value == null) {
        missing.push(id);
        continue;
      }
      if (!Number.isFinite(value)) throw new Error('Medida inválida');
      const entry = { id, value, ...(id !== code && { source_code: code }) };
      table.push(entry);
      if (!geometry.has(id)) withoutGeometry.push(id);
      if (key === 'renewable_share_pct' && approvedShare(id, value, evidence)) {
        if (geometry.has(id)) {
          const { renewableTWh, totalTWh } = evidence.generation[id];
          map.push({
            id, value: (renewableTWh / totalTWh) * 100,
            note: 'Geração renovável e total iguais em TWh. O mapa usa a razão entre elas. A tabela preserva o percentual da Ember.'
          });
        }
      } else if ((key === 'renewable_share_pct' && (value < 0 || value > 100)) ||
          (key === 'generation_twh' && value < 0)) {
        review.push(id);
      } else if (geometry.has(id)) {
        map.push(entry);
      }
    }
    return [key, { table, map, missing, withoutGeometry, review }];
  }));
}
