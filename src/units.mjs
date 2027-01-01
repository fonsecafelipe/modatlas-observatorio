// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// D04: unidades conhecidas. `additive` diz se somar territórios do mesmo período tem sentido físico.
// Uma unidade fora da lista continua exibível, mas não entra em soma nem participação.
const U = (quantity, factor, additive, ...aliases) => ({ quantity, factor, additive, aliases });
export const UNITS = {
  g: U('mass', 0.001, true), kg: U('mass', 1, true), t: U('mass', 1e3, true),
  kt: U('mass', 1e6, true, 'mil t'), Mt: U('mass', 1e9, true, 'milhões t', 'milhão t'),
  lb: U('mass', 0.45359237, true), mlb: U('mass', 453592.37, true, 'milhões lb'),
  bale_480lb: U('mass', 217.7243376, true),
  kWh: U('energy', 1, true), MWh: U('energy', 1e3, true), GWh: U('energy', 1e6, true), TWh: U('energy', 1e9, true),
  kW: U('power', 1, true), MW: U('power', 1e3, true), GW: U('power', 1e6, true),
  m3: U('volume', 1, true, 'm³'), bcm: U('volume', 1e9, true, 'bilhões m³'),
  kbd: U('volume_per_day', 1, true, 'mil barris/dia'), mbd: U('volume_per_day', 1e3, true, 'milhões barris/dia'),
  mcmd: U('gas_volume_per_day', 1, true, 'milhões m³/dia'),
  // Moeda nominal: sem conversão entre moedas nem correção de preços.
  brl_bn: U('brl_nominal', 1, true, 'R$ bilhões'), usd_mn: U('usd_nominal', 1, true, 'US$ milhões'),
  ha: U('area', 1e4, true), acre: U('area', 4046.8564224, true, 'acres'),
  'lâminas/mês': U('wafers_per_month', 1, true), 'lâminas/ano': U('wafers_per_year', 1, true),
  pct: U('ratio', 1, false, '%'),
  gco2e_kwh: U('emission_intensity', 1, false, 'gCO₂e/kWh', 'g CO₂e/kWh'),
  // CO₂ direto e CO₂ equivalente medem coisas diferentes: grandezas separadas, sem conversão.
  gco2_kwh: U('direct_emission_intensity', 1, false, 'g CO₂/kWh'),
  lb_acre: U('yield', 1, false, 'lb/acre')
};
const index = new Map(Object.entries(UNITS).flatMap(([id, u]) => [id, ...u.aliases].map(name => [name, id])));

export const unitId = name => index.get(name) ?? null;
export const unitInfo = name => (index.has(name) ? UNITS[index.get(name)] : null);

// Fator que leva de `from` a `to`; null quando a grandeza difere ou a unidade é desconhecida.
export function conversionFactor(from, to) {
  const a = unitInfo(from), b = unitInfo(to);
  return a && b && a.quantity === b.quantity ? a.factor / b.factor : null;
}

// Confere o fator de um método declarado. null = não há como conferir (unidade desconhecida).
export function methodFactorMatches(method) {
  // Na razão, as duas medidas têm a mesma unidade. Só a saída em porcentagem tem fator conhecido.
  if (method.operation === 'ratio') return method.output_unit === '%' ? method.factor === 100 : null;
  const a = unitInfo(method.input_unit), b = unitInfo(method.output_unit);
  if (!a || !b) return null;
  const expected = conversionFactor(method.input_unit, method.output_unit);
  if (expected === null) return false;
  const declared = method.operation === 'multiply' ? method.factor : 1 / method.factor;
  return Math.abs(declared / expected - 1) < 1e-6;
}
