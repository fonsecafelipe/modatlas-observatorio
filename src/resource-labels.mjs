// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
export const RESOURCE_LABEL_OVERRIDES = Object.freeze({
  eletricidade: 'Energia elétrica'
});

export function applyResourceLabelOverrides(resources = []) {
  return resources.map(resource => ({
    ...resource,
    label: RESOURCE_LABEL_OVERRIDES[resource.id] || resource.label
  }));
}
