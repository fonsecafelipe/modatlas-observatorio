// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCESS_MODELS, VISIBILITY_CONSTRAINTS, accessModelLabel, visibilityConstraintLabel, sourceHasConditionedAccess, resourceVisibilityProfile
} from '../src/visibility.mjs';
import {
  resourcesCase, nationalDetailsCase, globalContextCase, industrialEvidenceCase, sourceRegistryCase
} from '../fixtures/scientific-cases.mjs';

const evidence = {
  nationalDetails: nationalDetailsCase(), globalContext: globalContextCase(),
  industrialEvidence: industrialEvidenceCase(), sourceRegistry: sourceRegistryCase()
};
const [mapped, unmapped] = resourcesCase();

test('modelos de acesso e restrições formalizados têm rótulo próprio', () => {
  for (const [ids, label] of [[ACCESS_MODELS, accessModelLabel], [VISIBILITY_CONSTRAINTS, visibilityConstraintLabel]]) {
    assert.equal(new Set(ids.map(label)).size, ids.length);
    for (const id of ids) assert.notEqual(label(id), id);
  }
  assert.equal(accessModelLabel(undefined), 'condição de acesso não registrada');
  assert.equal(visibilityConstraintLabel(undefined), 'restrição não informada');
});

test('recurso sem camada combina contexto, detalhe nacional e planta sem virar coroplético', () => {
  const { constrainedSources, ...profile } = resourceVisibilityProfile(unmapped, evidence);
  assert.deepEqual(profile, {
    cartographic: false, cartographicStageCount: 0,
    nationalDetailCount: 3, nationalCountryCount: 2,
    globalContextCount: 2,
    industrialEvidenceCount: 1, industrialCountryCount: 1,
    relatedSourceCount: 3, conditionedSourceCount: 2
  });
  assert.deepEqual(constrainedSources.map(source => source.id), ['fonte-paga', 'fonte-sigilosa']);
});

test('recurso com valores por país é cartografável', () => {
  const profile = resourceVisibilityProfile(mapped, evidence);
  assert.equal(profile.cartographic, true);
  assert.equal(profile.cartographicStageCount, 1);
});

test('zero reportado torna a camada cartografável', () => {
  const resource = { id: 'algodao', stages: [{ values: { AAA: { status: 'reported_zero', value: 0 } } }] };
  assert.equal(resourceVisibilityProfile(resource).cartographic, true);
});

test('camada só com ausências não é cartografável', () => {
  for (const status of ['below_reporting_threshold', 'not_separately_reported', 'not_available', 'not_applicable']) {
    const resource = { id: 'algodao', stages: [{ values: { AAA: { status }, BBB: { status, value: null } } }] };
    assert.equal(resourceVisibilityProfile(resource).cartographic, false, status);
  }
});

test('evidência industrial é contada por registro e por país sem virar camada nacional', () => {
  const resource = { id: 'fibras-celulosicas-manufaturadas', stages: [{ stage_type: 'industrial_points', values: {} }] };
  const profile = resourceVisibilityProfile(resource, evidence);
  assert.equal(profile.industrialEvidenceCount, 4);
  assert.equal(profile.industrialCountryCount, 2);
  assert.equal(profile.cartographic, false);
});

test('acesso condicionado vem do modelo de acesso ou de restrição documentada', () => {
  for (const access_model of ['public_excerpt_paid_full', 'mixed_public_paid', 'restricted_paid', 'reuse_unclear']) {
    assert.equal(sourceHasConditionedAccess({ access_model }), true, access_model);
  }
  for (const access_model of ['open_structured_data', 'public_report']) {
    assert.equal(sourceHasConditionedAccess({ access_model }), false, access_model);
    assert.equal(sourceHasConditionedAccess({ access_model, visibility_constraints: ['coverage_insufficient'] }), true, access_model);
  }
  assert.equal(sourceHasConditionedAccess(null), false);
});

test('recurso sem identificador ou sem evidências tem perfil zerado', () => {
  const empty = {
    cartographic: false, cartographicStageCount: 0, nationalDetailCount: 0, nationalCountryCount: 0, globalContextCount: 0,
    industrialEvidenceCount: 0, industrialCountryCount: 0, relatedSourceCount: 0, conditionedSourceCount: 0, constrainedSources: []
  };
  assert.deepEqual(resourceVisibilityProfile(null, evidence), empty);
  assert.deepEqual(resourceVisibilityProfile(unmapped), empty);
});

test('número associado a um estado de ausência não torna a camada cartografável', () => {
  for (const status of ['below_reporting_threshold', 'not_separately_reported', 'not_available', 'not_applicable']) {
    const resource = { id: 'algodao', stages: [{ values: { AAA: { status, value: 5 } } }] };
    assert.equal(resourceVisibilityProfile(resource).cartographic, false, status);
  }
});
