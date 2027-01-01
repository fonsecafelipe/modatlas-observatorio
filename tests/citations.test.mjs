// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { citations, citationLayer, localDay, periodText } from '../src/citation.mjs';

const year = y => ({ start: `${y}-01-01`, end: `${y}-12-31` });
const credit = (source_id, text, component = 'values') => ({ source_id, edition_id: 'ed-2026', component, text });
const layer = (extra = {}) => citationLayer({ theme: 'Eletricidade', scaleMode: 'absolute', credits: [credit('rede', 'Rede inventada, edição 2026, licença fictícia.')],
  selection: { label: 'Geração', unit: 'TWh', periods: [year(2025)] }, ...extra });
const app = { version: '0.1.0', year: '2026', released: false, url: 'https://atlas.example/' };
const edition = { release_id: 'ensaio-b', date: '2026-12-23', doi: null };
const address = 'https://atlas.example/?release=ensaio-b&layers=eletricidade%3Ageracao%3Aabsolute';
const view = { layers: [layer()], compared: false, country: null, url: address };
const all = (change = {}) => citations({ app, edition, view, accessed: '2026-12-24', scientific: true, ...change });

test('os três modelos da política saem completos', () => {
  const c = all();
  assert.equal(c.software.text, 'FONSECA, Felipe. ModAtlas: observatório para ensino e pesquisa em Moda. Versão 0.1.0. São Paulo, c2026. Software. Disponível em: https://atlas.example/. Acesso em: 24 dez. 2026.');
  assert.equal(c.data.text, 'FONSECA, Felipe. ModAtlas: edição de dados ensaio-b. São Paulo, 2026. Conjunto de dados. Disponível em: https://atlas.example/?release=ensaio-b. Acesso em: 24 dez. 2026.');
  assert.equal(c.view.text, `FONSECA, Felipe. Eletricidade: geração (TWh), 2025. São Paulo: ModAtlas, 2026. 1 mapa, color. Edição de dados ensaio-b, versão 0.1.0. Fonte dos dados: Rede inventada, edição 2026, licença fictícia. Disponível em: ${address}. Acesso em: 24 dez. 2026.`);
  assert.deepEqual(c.sources.texts, ['Rede inventada, edição 2026, licença fictícia.']);
  for (const x of [c.software, c.data, c.view]) assert.ok(x.text.startsWith(`FONSECA, Felipe. ${x.title}: `));
});

test('versão lançada e DOI entram quando existem', () => {
  const c = all({ app: { ...app, released: true, doi: '10.1234/soft' }, edition: { ...edition, doi: '10.1234/dados' } });
  assert.match(c.software.text, /São Paulo, 2026\. Software\. DOI: 10\.1234\/soft\. Disponível/);
  assert.match(c.data.text, /São Paulo, 2026\. Conjunto de dados\. DOI: 10\.1234\/dados\. Disponível/);
  assert.doesNotMatch(c.view.text, /DOI/);
});

test('sem confirmação de edição científica, só o software é citável', () => {
  for (const scientific of [false, undefined, null, 'true', 1]) {
    const c = all({ scientific });
    assert.ok(c.software.text);
    assert.deepEqual([c.data, c.view, c.sources], [null, null, null]);
  }
});

test('edição, escala, país, camadas e comparação mudam a citação da vista', () => {
  const other = layer({ selection: { label: 'Renováveis', unit: '%', periods: [year(2025)] } });
  const texts = [view, { ...view, country: 'Brasil' }, { ...view, layers: [layer({ scaleMode: 'relative' })] }, { ...view, layers: [layer(), other] },
    { ...view, layers: [other, layer()] }, { ...view, layers: [layer(), other], compared: true }].map(v => all({ view: v }).view.text);
  texts.push(all({ edition: { ...edition, release_id: 'ensaio-c' }, view: { ...view, url: address.replace('ensaio-b', 'ensaio-c') } }).view.text);
  assert.equal(new Set(texts).size, texts.length);
  assert.match(texts[1], /País selecionado: Brasil\./);
  assert.match(texts[2], /2025, escala relativa\./);
  assert.match(texts[5], / 2 mapas, color\. Comparação de etapas\./);
  assert.match(texts[3], / 1 mapa, color\. Edição/);
  assert.match(texts[3], /Felipe\. Eletricidade: geração \(TWh\), 2025; renováveis \(%\), 2025\. /);
});

test('duas camadas citam período e crédito próprios, sem repetir a mesma fonte', () => {
  const same = layer({ selection: { label: 'Renováveis', unit: '%', periods: [year(2025)] } });
  const other = layer({ theme: 'Lítio', selection: { label: 'Refino', unit: 't', periods: [year(2024)] },
    credits: [credit('minas', 'Minas inventadas, 2024.'), credit('mapa', 'Coordenadas inventadas.', 'coordinates')] });
  const shared = all({ view: { ...view, layers: [layer(), same] } });
  assert.equal(shared.sources.texts.length, 1);
  assert.match(shared.view.text, / Fonte dos dados: /);
  const c = all({ view: { ...view, layers: [layer(), other] } });
  assert.deepEqual(c.sources.texts, ['Rede inventada, edição 2026, licença fictícia.', 'Minas inventadas, 2024.', 'Coordenadas inventadas.']);
  assert.match(c.view.text, /Eletricidade e lítio: eletricidade, geração \(TWh\), 2025; lítio, refino \(t\), 2024\./);
  assert.match(c.view.text, /Fontes dos dados: Rede inventada, edição 2026, licença fictícia; Minas inventadas, 2024; Coordenadas inventadas\. Disponível/);
});

test('campo obrigatório ausente impede a citação e é nomeado', () => {
  const missing = change => all(change).view.missing;
  const broken = x => ({ view: { ...view, layers: [{ ...layer(), ...x }] } });
  assert.deepEqual(missing(broken({ unit: '' })), ['unidade']);
  assert.deepEqual(missing(broken({ periods: [] })), ['período']);
  assert.deepEqual(missing(broken({ periods: [{ start: '2025', end: '2025' }] })), ['período']);
  assert.deepEqual(missing(broken({ credits: [] })), ['crédito da fonte']);
  assert.deepEqual(missing(broken({ credits: [credit('mapa', 'Só coordenadas.', 'coordinates')] })), ['crédito da fonte']);
  assert.deepEqual(missing({ view: { ...view, layers: [] } }), ['camada']);
  assert.deepEqual(all({ edition: { ...edition, date: null } }).data.missing, ['data da edição']);
  assert.deepEqual(all({ app: { ...app, year: undefined } }).software.missing, ['ano da versão']);
  assert.deepEqual(all(broken({ credits: undefined })).sources.missing, ['crédito da fonte']);
});

test('todo campo exigido, um a um, impede a citação quando falta', () => {
  const change = (x, name) => assert.deepEqual(all({ view: { ...view, layers: [layer(), { ...layer(), ...x }] } }).view.missing, [name], name);
  change({ theme: '' }, 'tema e indicador');
  change({ indicator: undefined }, 'tema e indicador');
  change({ periods: [{ start: '2025-01-01', end: null }] }, 'período');
  change({ credits: [credit('rede', 'Rede.'), credit('mapa', ' ', 'coordinates')] }, 'crédito da fonte');
  assert.deepEqual(all({ app: { ...app, version: '' } }).view.missing, ['versão do software']);
  assert.deepEqual(all({ app: { ...app, url: 'file:///C:/atlas.html' } }).software.missing, ['endereço do ModAtlas']);
});

test('mapa neutro, edição fechada e camada fora da edição informam o que falta', () => {
  for (const empty of [null, undefined, {}]) {
    assert.ok(all({ view: empty }).software.text);
    assert.ok(all({ view: empty }).view.missing.includes('camada'));
    assert.ok(all({ edition: empty }).data.missing.includes('edição dos dados'));
  }
  for (const x of [null, { ...layer(), periods: [null] }, { ...layer(), credits: [null] }, layer({ selection: undefined })]) {
    assert.ok(all({ view: { ...view, layers: [x] } }).view.missing.length);
  }
});

test('campos em branco e datas impossíveis não entram no texto', () => {
  const c = all({ app: { ...app, doi: ' ', released: 'false' }, edition: { ...edition, doi: ' ' } });
  assert.match(c.software.text, /São Paulo, c2026\. /);
  assert.doesNotMatch(c.software.text + c.data.text, /DOI/);
  assert.throws(() => all({ accessed: '2026-02-31' }), /dia de acesso/);
  assert.deepEqual(all({ edition: { ...edition, date: '2025-02-29' } }).data.missing, ['data da edição']);
});

test('a citação dos dados aponta só para a edição', () => {
  assert.match(all({ app: { ...app, url: 'https://atlas.example/atlas/?x=1#sobre' } }).data.text, /em: https:\/\/atlas\.example\/atlas\/\?release=ensaio-b\. Acesso/);
});

test('a vista só é citada com o endereço da mesma edição', () => {
  for (const url of [address.replace('ensaio-b', 'ensaio-a'), 'https://atlas.example/?layers=x', 'file:///C:/atlas.html?release=ensaio-b', '']) {
    assert.deepEqual(all({ view: { ...view, url } }).view.missing, ['endereço da vista com a edição'], url);
  }
});

test('siglas mantêm as maiúsculas dentro do título', () => {
  const other = layer({ theme: 'PET reciclado', selection: { label: 'PIB do setor', unit: 'R$', periods: [year(2025)] } });
  assert.match(all({ view: { ...view, layers: [layer(), other] } }).view.text, /Eletricidade e PET reciclado: eletricidade, geração \(TWh\), 2025; PET reciclado, PIB do setor \(R\$\), 2025\./);
  const named = label => all({ view: { ...view, layers: [layer({ selection: { label, unit: 't', periods: [year(2025)] } })] } }).view.text;
  assert.match(named('Índice de uso'), /Eletricidade: índice de uso/);
  assert.match(named('A produção'), /Eletricidade: a produção/);
});

test('dois temas com o mesmo indicador continuam distintos, no texto, no destaque e no CSL', () => {
  const mining = { label: 'Mineração', unit: 't', periods: [year(2025)] };
  const layers = [layer({ theme: 'Lítio', selection: mining, scaleMode: 'relative' }), layer({ theme: 'Cobalto', selection: mining })];
  const { text, title, csl } = all({ view: { ...view, layers } }).view, full = 'Lítio e cobalto: lítio, mineração (t), 2025, escala relativa; cobalto, mineração (t), 2025';
  assert.ok(text.startsWith(`FONSECA, Felipe. ${full}. São Paulo: ModAtlas`));
  assert.deepEqual([title, csl.title], ['Lítio e cobalto', full]);
});

test('o ano da vista é o da edição, e o CSL guarda comparação e país', () => {
  const c = all({ accessed: '2027-03-02', view: { ...view, layers: [layer(), layer({ selection: { label: 'Renováveis', unit: '%', periods: [year(2025)] } })], compared: true, country: 'Brasil' } });
  assert.match(c.view.text, /São Paulo: ModAtlas, 2026\. .+ Acesso em: 2 mar\. 2027\.$/);
  assert.equal(c.view.csl.note, 'Comparação de etapas. País selecionado: Brasil. Fonte dos dados: Rede inventada, edição 2026, licença fictícia.');
});

test('períodos: ano, intervalo, ano agrícola e diferenças por país', () => {
  assert.equal(periodText([year(2025)]), '2025');
  assert.equal(periodText([{ start: '2022-01-01', end: '2024-12-31' }]), '2022 a 2024');
  assert.equal(periodText([{ start: '2024-08-01', end: '2025-07-31' }]), 'ago. 2024 a jul. 2025');
  assert.equal(periodText([year(2023), year(2021)]), '2021 a 2023, com períodos diferentes por país');
});

test('a data de acesso segue o dia local e as abreviaturas da ABNT', () => {
  assert.equal(localDay(new Date(2026, 4, 3, 23, 59)), '2026-05-03');
  assert.match(all({ accessed: '2026-05-03' }).software.text, /Acesso em: 3 maio 2026\.$/);
  assert.throws(() => all({ accessed: undefined }), /dia de acesso/);
});

test('os campos CSL usam os tipos previstos, e a autoria é a do CITATION.cff', () => {
  const c = all(), cff = readFileSync(new URL('../CITATION.cff', import.meta.url), 'utf8');
  assert.deepEqual([c.software.csl.type, c.data.csl.type, c.view.csl.type], ['software', 'dataset', 'map']);
  const [author] = c.software.csl.author;
  assert.match(cff, new RegExp(`family-names: "${author.family}"\\r?\\n\\s+given-names: "${author.given}"`));
  assert.equal(cff.match(/^title: "(.+)"\r?$/m)[1], c.software.csl.title);
  const accessed = { 'date-parts': [[2026, 12, 24]] };
  assert.deepEqual(c.view.csl, { id: address, type: 'map', title: 'Eletricidade: geração (TWh), 2025', author: [author], publisher: 'ModAtlas', 'publisher-place': 'São Paulo', version: 'ensaio-b, 0.1.0',
    issued: { 'date-parts': [[2026, 12, 23]] }, note: 'Fonte dos dados: Rede inventada, edição 2026, licença fictícia.', URL: address, accessed });
  const full = all({ app: { ...app, released: true, doi: '10.1234/soft' }, edition: { ...edition, doi: '10.1234/dados' } });
  assert.deepEqual(full.data.csl, { id: 'modatlas-dados-ensaio-b', type: 'dataset', title: 'ModAtlas: edição de dados ensaio-b', author: [author], version: 'ensaio-b',
    issued: { 'date-parts': [[2026, 12, 23]] }, 'publisher-place': 'São Paulo', DOI: '10.1234/dados', URL: 'https://atlas.example/?release=ensaio-b', accessed });
  assert.deepEqual(full.software.csl, { id: 'modatlas-0.1.0', type: 'software', title: 'ModAtlas: observatório para ensino e pesquisa em Moda', author: [author], version: '0.1.0',
    issued: { 'date-parts': [[2026]] }, 'publisher-place': 'São Paulo', DOI: '10.1234/soft', URL: 'https://atlas.example/', accessed });
  assert.equal(c.software.csl.note, 'Versão ainda não lançada.');
});
