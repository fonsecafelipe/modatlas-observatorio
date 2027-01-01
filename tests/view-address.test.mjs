// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { serializeAtlasState } from '../src/state.mjs';
import { requestedRelease, missingLayers, releaseNotice, partialNotice } from '../src/view-address.mjs';

const known = [
  { id: 'algodao', label: 'Algodão', stages: [{ id: 'producao', label: 'Produção' }, { id: 'consumo', label: 'Consumo' }] },
  { id: 'litio', label: 'Lítio', stages: [{ id: 'refino', label: 'Refino' }] }
];
const offered = [{ ...known[0], stages: [known[0].stages[0]] }];
const view = { activeLayers: [{ resourceId: 'algodao', stageId: 'producao', scaleMode: 'absolute', role: 'primary' }], compareMode: null, selectedCountry: 'BRA' };

test('o endereço traz a edição antes das camadas, e a leitura a devolve', () => {
  const search = serializeAtlasState(view, 'demo-b');
  assert.equal(search, '?release=demo-b&layers=algodao%3Aproducao%3Aabsolute&country=BRA');
  assert.equal(requestedRelease(search), 'demo-b');
  assert.notEqual(search, serializeAtlasState(view, 'demo-a'));
});

test('o mapa neutro e a página sem edição aberta não gravam release', () => {
  assert.equal(serializeAtlasState({ activeLayers: [], compareMode: null, selectedCountry: null }, 'demo-b'), '');
  assert.equal(serializeAtlasState(view), '?layers=algodao%3Aproducao%3Aabsolute&country=BRA');
});

test('sem release, ou com ele vazio, nenhuma edição foi pedida', () => {
  for (const search of ['', '?', '?layers=algodao:producao:absolute', '?release=', '?release=%20']) assert.equal(requestedRelease(search), null, search);
});

test('um release fora do formato continua a ser um pedido, para não abrir outra edição no lugar', () => {
  for (const [search, asked] of [['?release=Demo%20B', 'Demo B'], ['?release=%E0%A4%A', '\uFFFD%A'], ['?release=__proto__', '__proto__']]) assert.equal(requestedRelease(search), asked);
});

test('camadas e etapas ausentes da edição são nomeadas', () => {
  const missing = search => missingLayers(search, offered, known);
  assert.deepEqual(missing('?layers=algodao:producao:absolute,litio:refino:absolute'), ['Lítio, Refino']);
  assert.deepEqual(missing('?layers=algodao:consumo:absolute'), ['Algodão, Consumo']);
  assert.deepEqual(missing('?layers=algodao:producao:absolute&mode=stages&compare=producao,consumo'), ['Algodão, Consumo']);
  assert.deepEqual(missing('?layers=algodao:consumo:absolute&mode=stages&compare=producao,consumo'), ['Algodão, Consumo']);
  assert.deepEqual(missing('?layers=x:y:absolute,algodao:producao:absolute,litio:refino:absolute'), ['Lítio, Refino']);
  assert.deepEqual(missing('?layers=algodao:producao:absolute'), []);
});

test('o que não existe em edição alguma ou está malformado não é nomeado', () => {
  for (const search of ['?layers=Texto%20alheio:x:absolute', '?layers=%25', '?layers=algodao', '?compare=%25,consumo', '?mode=stages&compare=producao,consumo']) {
    assert.deepEqual(missingLayers(search, offered, known), [], search);
  }
});

test('o aviso da edição usa os textos aprovados', () => {
  assert.equal(releaseNotice({ code: 'RELEASE_UNKNOWN' }, 'demo-z'), 'A edição demo-z não foi encontrada.');
  assert.equal(releaseNotice({ code: 'WITHDRAWN', date: '2026-12-24' }, 'demo-a'), 'A edição demo-a foi retirada em 24/12/2026.');
  assert.equal(releaseNotice({ code: 'WITHDRAWN' }, 'demo-a'), 'A edição demo-a foi retirada.');
});

test('falha de rede e demais erros não oferecem outra edição', () => {
  for (const code of ['UNAVAILABLE', 'INTEGRITY', 'ABORTED', undefined]) assert.equal(releaseNotice({ code }, 'demo-a'), null);
  assert.equal(releaseNotice(undefined, 'demo-a'), null);
});

test('o aviso só repete nome com forma de identificador e até 64 caracteres', () => {
  for (const name of ['Ligue para 0800', '<b>x</b>', 'a'.repeat(65)]) {
    assert.equal(releaseNotice({ code: 'RELEASE_UNKNOWN' }, name), 'A edição pedida no link não foi encontrada.');
  }
  const longest = 'a'.repeat(64);
  assert.equal(releaseNotice({ code: 'RELEASE_UNKNOWN' }, longest), `A edição ${longest} não foi encontrada.`);
});

test('o aviso de link parcial diz o que faltou', () => {
  assert.equal(partialNotice(['Lítio, Refino']), 'Link aberto em parte. Não está nesta edição: Lítio, Refino.');
  assert.equal(partialNotice(['Lítio, Refino', 'Algodão, Consumo']), 'Link aberto em parte. Não estão nesta edição: Lítio, Refino; Algodão, Consumo.');
  assert.equal(partialNotice([]), 'Link aberto em parte. Confira as camadas recuperadas.');
});
