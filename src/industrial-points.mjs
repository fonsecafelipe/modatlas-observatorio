// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
export const INDUSTRIAL_POINT_COORDINATE_BASES = new Set(['facility_reported','locality_centroid']);
export const INDUSTRIAL_POINT_COORDINATE_PRECISIONS = new Set(['facility','locality']);

const MAP_X_ORIGIN = 499.8765;
const MAP_X_PER_DEGREE = 2.76507;
const MAP_Y_ORIGIN = 306.8791;
const MAP_Y_PER_DEGREE = 3.72258;

export function projectIndustrialPoint(latitude, longitude) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return {
    x: MAP_X_ORIGIN + longitude * MAP_X_PER_DEGREE,
    y: MAP_Y_ORIGIN - latitude * MAP_Y_PER_DEGREE
  };
}

export function industrialEntriesForResource(industrialEvidence, resourceId) {
  return (industrialEvidence?.entries || []).filter(entry => entry.resource_id === resourceId);
}

export function groupIndustrialSites(entries = []) {
  const groups = new Map();
  for (const entry of entries) {
    // Com site_id, troca de operador ou coordenada refinada não separa a mesma planta.
    const key = entry.site_id
      ? [entry.resource_id, entry.site_id].join('|')
      : [entry.resource_id, entry.country, entry.site, entry.producer, entry.latitude, entry.longitude].join('|');
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        resource_id: entry.resource_id,
        country: entry.country,
        site: entry.site,
        producer: entry.producer,
        subnational_location: entry.subnational_location,
        latitude: entry.latitude,
        longitude: entry.longitude,
        coordinate_basis: entry.coordinate_basis,
        coordinate_precision: entry.coordinate_precision,
        coordinate_source_id: entry.coordinate_source_id,
        entries: []
      });
    }
    const site = groups.get(key);
    site.entries.push(entry);
    if (entry.coordinate_precision === 'facility' && site.coordinate_precision !== 'facility') {
      for (const field of ['latitude', 'longitude', 'coordinate_basis', 'coordinate_precision', 'coordinate_source_id']) site[field] = entry[field];
    }
  }
  return [...groups.values()];
}

export function industrialSiteHasProduction(site) {
  return (site?.entries || []).some(entry => entry.measure_type === 'reported_site_production');
}

export function industrialCoordinateLabel(site) {
  return site?.coordinate_precision === 'facility'
    ? 'coordenada da instalação reportada pela fonte'
    : 'localização aproximada — centroide da localidade';
}
