// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #87: carga sob demanda na saída web, com o piloto fictício. Sem navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadDemoData } from '../fixtures/demo-data.mjs';
import { loadWebPilot } from '../fixtures/web-pilot.mjs';
import { buildPayload } from '../scripts/render.mjs';
import { buildArtifacts } from '../src/data-artifacts.mjs';
import { createReader } from '../src/data-reader.mjs';
import { buildShell, offeredStages } from '../src/web-shell.mjs';
import { chooseLayer, neutral, restoreView } from '../src/ui/catalog.mjs';
import { applyOffer, applyStages, atlas, commitState, dropEdition, getState, hasStage, initStore, isShell, replaceState, resources } from '../src/ui/store.mjs';
import { carryChanges, createWebView, switchView, viewStages } from '../src/ui/web-view.mjs';
import { setEdition } from '../src/ui/edition.mjs';
import { createStore } from '../src/web-entry.mjs';
import { readFailure } from '../src/ui/view-read.mjs';
import { enterStageCompare, setLayerScale, setSelectedCountry } from '../src/state.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const demo = buildPayload(await loadDemoData(root)), pilot = await loadWebPilot();
const [carbon, renewable, generation] = ['intensidade-carbono', 'renovaveis', 'geracao'].map(stage_id => ({ resource_id: 'eletricidade', stage_id }));
const layer = (stageId, role = 'primary') => ({ resourceId: 'eletricidade', stageId, role, scaleMode: 'absolute' });

// `hold` segura um arquivo até ser liberado, e `broken` o torna inacessível.
function setup(options = {}) {
  const files = buildArtifacts({ ...pilot, ...options }), shell = buildShell(demo, offeredStages(buildArtifacts(pilot)));
  initStore(structuredClone(shell), '', () => {});
  const broken = new Set(), hold = new Map(), requests = [], notices = [];
  const reader = createReader({ fetchText: async file => {
    requests.push(file);
    await hold.get(file)?.promise;
    if (broken.has(file)) throw new Error('rede');
    return files.get(file);
  } });
  const web = createWebView({ reader, notify: view => notices.push(view), onEdition: applyOffer });
  return { web, files, broken, hold, requests, notices };
}
const names = stages => stages.map(s => s.stage.id);
const observations = requests => requests.filter(f => f.includes('/observations/'));

test('a saída web é reconhecida, e a demonstração completa não', () => {
  assert.equal(isShell(buildShell(demo, offeredStages(buildArtifacts(pilot)))), true);
  assert.equal(isShell(demo), false);
});

test('abrir não pede observações e deixa em Temas só o que a edição ativa oferece', async () => {
  const { web, requests, notices } = setup({ active: 'piloto-a' });
  await web.load([], () => {});
  assert.deepEqual(requests, ['releases.json', 'releases.json', 'piloto-a/catalog.json']);
  assert.deepEqual(resources[0].stages.map(s => [s.id, s.unit, s.reference_period, 'values' in s]),
    [['intensidade-carbono', 'gCO₂e/kWh', '2025', false], ['renovaveis', '%', '2025', false]]);
  assert.equal(atlas.resources, resources);
  assert.deepEqual([notices[0].status, notices.at(-1), web.busy()], ['loading', null, false]);
});

test('a edição aberta chega com o nome, a data e o DOI do catálogo', async () => {
  const seen = [], read = releases => createReader({ fetchText: async file => buildArtifacts({ ...pilot, releases }).get(file) });
  let reader = read(pilot.releases);
  await createWebView({ reader, notify: () => {}, onEdition: (layers, edition) => seen.push([layers.length, edition]) }).load([], () => {});
  reader = read(pilot.releases.map(r => ({ ...r, doi: '10.1234/dados' })));
  await createWebView({ reader, notify: () => {}, onEdition: (layers, edition) => seen.push([layers.length, edition]) }).load([], () => {});
  assert.deepEqual(seen, [null, '10.1234/dados'].map(doi => [3, { release_id: 'piloto-b', date: '2026-12-23', doi }]));
});

test('duas camadas chegam juntas, em uma leitura, e só elas ficam com valores', async () => {
  const { web, requests } = setup();
  let got;
  await web.load([generation, carbon], stages => { got = stages; });
  assert.deepEqual(names(got), ['geracao', 'intensidade-carbono']);
  assert.equal(observations(requests).length, 2);
  applyStages([generation, carbon], got);
  assert.deepEqual([carbon, renewable, generation].map(hasStage), [true, false, true]);
  applyStages([carbon]);
  assert.deepEqual([carbon, renewable, generation].map(hasStage), [true, false, false]);
  assert.equal('source' in resources[0].stages.find(s => s.id === 'geracao'), false, 'nada da camada anterior sobra');
});

test('falha avisa sem aplicar nada, e a nova tentativa conclui o mesmo pedido', async () => {
  const { web, broken, notices } = setup(), file = 'piloto-b/observations/demo-geracao--demo-rede--ed-2026.json';
  const done = [];
  broken.add(file);
  await web.load([generation], stages => done.push(names(stages)));
  assert.deepEqual([notices.at(-1).code, done, web.busy()], ['UNAVAILABLE', [], true]);
  assert.equal(hasStage(generation), false);
  assert.equal(resources[0].stages.length, 3, 'Temas continua completo');
  broken.clear();
  await web.retry();
  assert.deepEqual([notices.at(-1), done], [null, [['geracao']]]);
});

test('falha ao abrir a edição também pode ser repetida', async () => {
  const { web, broken, notices } = setup();
  let opened = 0;
  broken.add('releases.json');
  await web.load([], () => { opened++; });
  assert.deepEqual([notices.at(-1).code, opened], ['UNAVAILABLE', 0]);
  broken.clear();
  await web.retry();
  assert.deepEqual([notices.at(-1), opened], [null, 1]);
});

test('resposta atrasada não aplica nada depois de outro pedido nem depois de cancelar', async () => {
  const { web, hold, notices } = setup(), file = 'piloto-b/observations/demo-geracao--demo-rede--ed-2026.json', done = [];
  await web.load([], () => {});
  hold.set(file, Promise.withResolvers());
  const slow = web.load([generation], () => done.push('lento'));
  await web.load([carbon], stages => done.push(...names(stages)));
  hold.get(file).resolve();
  await slow;
  assert.deepEqual(done, ['intensidade-carbono']);
  hold.set(file, Promise.withResolvers());
  const dropped = web.load([generation], () => done.push('cancelado'));
  web.cancel();
  const seen = notices.length;
  hold.get(file).resolve();
  await dropped;
  assert.deepEqual([done, notices.length, web.busy()], [['intensidade-carbono'], seen, false]);
  assert.equal(web.retry(), undefined);
});

test('escolher um tema enquanto a edição abre dispensa a vista do link', async () => {
  const { web, requests } = setup(), done = [];
  const first = web.load([], () => done.push('link')), second = web.load([carbon], stages => done.push(...names(stages)));
  await Promise.all([first, second]);
  assert.deepEqual(done, ['intensidade-carbono']);
  assert.equal(requests.filter(f => f.endsWith('catalog.json')).length, 2, 'uma abertura e uma leitura');
});

// Retira a edição aberta no índice. A outra continua disponível, e não pode entrar no lugar.
const withdraw = (files, id = 'piloto-b') => {
  const index = JSON.parse(files.get('releases.json'));
  files.set('releases.json', JSON.stringify({ active: 'piloto-a', releases: { ...index.releases, [id]: { withdrawn: '2027-01-10' } } }));
};
const views = {
  'uma camada': [{ ...neutral(), activeLayers: [layer('geracao')], selectedCountry: 'BRA' }, [generation], carbon],
  'duas camadas': [{ ...neutral(), activeLayers: [layer('geracao'), layer('intensidade-carbono', 'secondary')] }, [generation, carbon], renewable],
  'comparação': [enterStageCompare({ ...neutral(), activeLayers: [layer('geracao')] }, demo.resources, 'geracao', 'renovaveis'), [generation, renewable], carbon]
};
for (const [name, [view, items, wanted]] of Object.entries(views)) {
  test(`edição retirada some da vista aberta: ${name}`, async () => {
    const { files } = setup(), notices = [], order = [];
    const reader = createReader({ fetchText: async file => files.get(file) });
    const web = createWebView({ reader, onEdition: applyOffer, onWithdrawn: () => { order.push('sai'); dropEdition(); },
      notify: n => { notices.push(n); if (n?.status === 'error') order.push('avisa'); } });
    await web.load(items, stages => { applyStages(items, stages); commitState(view); });
    assert.ok(items.every(hasStage));
    withdraw(files);
    await web.load([wanted], () => assert.fail('nenhuma leitura pode dar certo'));
    assert.deepEqual(order, ['sai', 'avisa']);
    assert.deepEqual([notices.at(-1).code, notices.at(-1).ended, notices.at(-1).message], ['WITHDRAWN', true, 'Esta edição foi retirada em 10/01/2027.']);
    assert.deepEqual([resources, atlas.resources, getState()], [[], [], neutral()]);
    // Desfazer e a mesma escolha não encontram os valores, e não há nova tentativa que traga outra edição.
    assert.equal(items.some(hasStage), false);
    assert.throws(() => chooseLayer(getState(), resources, 'primary', 'eletricidade', 'geracao'));
    assert.deepEqual([web.busy(), web.retry()], [false, undefined]);
    const seen = notices.length;
    web.cancel();
    assert.equal(notices.length, seen);
  });
}

// Aba aberta antes da retirada (#47): sem leitura nova, quem descobre é o painel de citação ou a volta à aba.
const FIVE_MINUTES = 5 * 60 * 1000;
async function opened(items = [generation]) {
  const { files } = setup(), order = [], notices = [], requests = [], broken = new Set(), hold = new Map(), clock = { now: 10 * FIVE_MINUTES }, start = clock.now;
  const reader = createReader({ store: createStore(), fetchText: async file => {
    requests.push(file);
    await hold.get(file);
    if (broken.has(file)) throw new Error('rede');
    return files.get(file);
  } });
  const web = createWebView({ reader, now: () => clock.now, onEdition: applyOffer, onWithdrawn: ({ waiting }) => { order.push(waiting ? 'sai, com outra a caminho' : 'sai'); dropEdition(); },
    notify: n => { notices.push(n); if (n?.status === 'error') order.push('avisa'); } });
  await web.load(items, stages => { applyStages(items, stages); commitState({ ...neutral(), activeLayers: items.length ? [layer('geracao')] : [] }); });
  requests.length = notices.length = 0;
  return { web, files, order, notices, requests, broken, hold, clock, start };
}

for (const [name, items] of [['com tema', [generation]], ['no mapa neutro', []]]) {
  test(`o painel de citação encerra a edição retirada: ${name}`, async () => {
    const { web, files, order, notices } = await opened(items);
    assert.ok(await web.facts(items));
    withdraw(files);
    await assert.rejects(web.facts(items), { code: 'WITHDRAWN' });
    assert.deepEqual(order, ['sai', 'avisa']);
    assert.deepEqual([notices.at(-1).status, notices.at(-1).ended, notices.at(-1).message], ['error', true, 'Esta edição foi retirada em 10/01/2027.']);
    assert.deepEqual([resources, getState(), web.busy(), web.retry()], [[], neutral(), false, undefined]);
    assert.equal(await web.facts(items), null);
    assert.equal(order.length, 2, 'a retirada só é avisada uma vez');
  });
}

test('a volta à aba consulta só o índice, no máximo a cada cinco minutos, e encerra a edição retirada', async () => {
  const { web, files, order, notices, requests, clock, start } = await opened();
  clock.now = start + FIVE_MINUTES - 1;
  await web.recheck();
  assert.deepEqual(requests, [], 'a abertura também conta como consulta');
  clock.now = start + FIVE_MINUTES;
  await Promise.all([web.recheck(), web.recheck()]);
  assert.deepEqual([requests, notices, order], [['releases.json'], [], []]);
  withdraw(files);
  clock.now = start + 2 * FIVE_MINUTES - 1;
  await web.recheck();
  assert.deepEqual([requests.length, order], [1, []]);
  clock.now = start + 2 * FIVE_MINUTES;
  await web.recheck();
  assert.deepEqual([requests.length, order, resources, notices.at(-1).ended], [2, ['sai', 'avisa'], [], true]);
  clock.now = start + 3 * FIVE_MINUTES;
  await web.recheck();
  assert.equal(requests.length, 2, 'sem edição na tela não há o que consultar');
});

test('na volta à aba, falha que não é retirada não muda nada na tela', async () => {
  const { web, files, order, notices, requests, broken, clock } = await opened(), index = files.get('releases.json');
  for (const change of [() => broken.add('releases.json'), () => files.set('releases.json', '<html>'),
    () => files.set('releases.json', JSON.stringify({ active: null, releases: {} }))]) {
    change();
    clock.now += FIVE_MINUTES;
    await web.recheck();
    assert.deepEqual([order, notices, hasStage(generation), getState().activeLayers.length], [[], [], true, 1]);
    broken.clear();
    files.set('releases.json', index);
  }
  assert.equal(requests.length, 3);
});

test('a retirada achada durante uma leitura da mesma edição a interrompe, e a vista não volta', { timeout: 5000 }, async () => {
  const { web, files, order, hold, clock } = await opened();
  const slow = [...files.keys()].find(f => f.startsWith('piloto-b/observations/') && f.includes('intensidade'));
  let release;
  hold.set(slow, new Promise(done => { release = done; }));
  const pending = web.load([carbon], () => assert.fail('a edição já saiu'));
  await new Promise(done => setTimeout(done, 20));
  withdraw(files);
  clock.now += FIVE_MINUTES;
  await web.recheck();
  assert.deepEqual([order, web.busy()], [['sai', 'avisa'], false]);
  release();
  await pending;
  assert.deepEqual([order, resources], [['sai', 'avisa'], []]);
});

test('com outra edição a caminho, a retirada da que está na tela não interrompe a abertura', { timeout: 5000 }, async () => {
  const { web, files, order, notices, hold } = await opened();
  let release, arrived = false;
  hold.set('piloto-a/catalog.json', new Promise(done => { release = done; }));
  const pending = web.open('piloto-a', () => { arrived = true; });
  withdraw(files);
  await assert.rejects(web.facts([generation]), { code: 'WITHDRAWN' });
  assert.deepEqual([order, resources, web.busy()], [['sai, com outra a caminho'], [], true]);
  release();
  await pending;
  assert.deepEqual([arrived, order, resources[0].stages.length], [true, ['sai, com outra a caminho'], 2]);
  web.load([renewable], () => {});
  web.cancel();
  assert.equal(notices.at(-1), null, 'a retirada antiga não é avisada com outra edição na tela');
});

test('se a outra edição não abre, Cancelar diz por que a tela ficou vazia', { timeout: 5000 }, async () => {
  const { web, files, notices, broken } = await opened();
  broken.add('piloto-a/catalog.json');
  await web.open('piloto-a', () => assert.fail());
  assert.equal(notices.at(-1).code, 'UNAVAILABLE');
  withdraw(files);
  await assert.rejects(web.facts([generation]), { code: 'WITHDRAWN' });
  assert.equal(notices.at(-1).code, 'UNAVAILABLE', 'o aviso da abertura continua até a pessoa decidir');
  web.cancel();
  assert.deepEqual([notices.at(-1).message, notices.at(-1).ended, web.busy()], ['Esta edição foi retirada em 10/01/2027.', true, false]);
});

test('relógio que anda para trás não suspende a consulta', async () => {
  const { web, requests, clock } = await opened();
  clock.now -= 60 * 60 * 1000;
  await web.recheck();
  assert.equal(requests.length, 1);
  await web.recheck();
  assert.equal(requests.length, 1);
});

test('consulta atrasada não encerra a edição que entrou depois', { timeout: 5000 }, async () => {
  const { web, files, order, hold, clock } = await opened();
  let release;
  const held = new Promise(done => { release = done; });
  hold.set('releases.json', held);
  clock.now += FIVE_MINUTES;
  const check = web.recheck();
  hold.clear();
  await web.open('piloto-a', () => {});
  withdraw(files);
  release();
  await check;
  assert.deepEqual([order, resources[0].stages.length], [[], 2]);
});

test('as demais falhas preservam a vista, e outra edição só abre com um pedido novo', async () => {
  const { files } = setup(), broken = new Set();
  let dropped = 0;
  const reader = createReader({ fetchText: async file => { if (broken.has(file)) throw new Error('rede'); return files.get(file); } });
  const web = createWebView({ reader, notify: () => {}, onEdition: applyOffer, onWithdrawn: () => { dropped++; dropEdition(); } });
  await web.load([generation], stages => applyStages([generation], stages));
  const index = files.get('releases.json'), catalog = files.get('piloto-b/catalog.json');
  for (const change of [() => broken.add('releases.json'), () => files.set('releases.json', JSON.stringify({ active: 'piloto-a', releases: { 'piloto-a': JSON.parse(index).releases['piloto-a'] } })),
    () => files.set('piloto-b/catalog.json', catalog + ' ')]) {
    change();
    await web.load([carbon], () => assert.fail());
    assert.deepEqual([dropped, hasStage(generation), web.busy()], [0, true, true]);
    broken.clear();
    files.set('releases.json', index);
    files.set('piloto-b/catalog.json', catalog);
  }
  withdraw(files);
  await web.load([carbon], () => assert.fail());
  assert.equal(dropped, 1);
  assert.deepEqual(resources, []);
  await web.load([], () => {});
  assert.deepEqual(resources[0].stages.map(s => [s.id, 'values' in s]), [['intensidade-carbono', false], ['renovaveis', false]]);
});

// Edição pedida no endereço (#16).
test('abre a edição pedida, e não a ativa', async () => {
  const { files } = setup(), seen = [];
  const reader = createReader({ fetchText: async file => files.get(file) });
  const web = createWebView({ reader, notify: () => {}, onEdition: (layers, edition) => { applyOffer(layers); seen.push(edition.release_id); } });
  await web.open('piloto-a', () => seen.push('pronta'));
  assert.deepEqual(seen, ['piloto-a', 'pronta']);
  let got;
  await web.load([carbon], stages => { got = names(stages); });
  assert.deepEqual([got, seen.length], [['intensidade-carbono'], 2], 'as leituras seguintes continuam nela');
});

test('edição desconhecida ou retirada não abre outra no lugar sem escolha', async () => {
  for (const [asked, change, text] of [['piloto-z', () => {}, 'A edição piloto-z não foi encontrada.'], ['piloto-b', withdraw, 'A edição piloto-b foi retirada em 10/01/2027.']]) {
    const { files } = setup(), notices = [], opened = [], done = [];
    change(files);
    const reader = createReader({ fetchText: async file => files.get(file) });
    const web = createWebView({ reader, notify: n => notices.push(n), onEdition: (layers, e) => { applyOffer(layers); opened.push(e.release_id); } });
    await web.open(asked, () => done.push('link'));
    assert.deepEqual([notices.at(-1).message, notices.at(-1).current, opened, done], [text, true, [], []]);
    await web.retry();
    await web.load([carbon], () => done.push('tema'));
    assert.deepEqual([notices.at(-1).current, opened, done], [true, [], []], 'escolher um tema não basta');
    web.cancel();
    await web.load([carbon], () => done.push('tema'));
    assert.deepEqual([opened, done], [[], []], 'nem cancelar');
    await web.openActive();
    assert.deepEqual([opened.length, opened[0] !== asked, done, notices.at(-1)], [1, true, ['tema'], null]);
  }
});

test('falha de rede ao abrir a edição pedida só oferece nova tentativa', async () => {
  const { web, broken, notices } = setup(), done = [];
  broken.add('releases.json');
  await web.open('piloto-a', () => done.push('ok'));
  assert.deepEqual([notices.at(-1).code, 'current' in notices.at(-1)], ['UNAVAILABLE', false]);
  broken.clear();
  await web.retry();
  assert.deepEqual(done, ['ok']);
});

test('trocar de edição só vale quando a outra chega, e um pedido da vista atual a dispensa', { timeout: 5000 }, async () => {
  const { files } = setup(), opened = [], done = [], hold = new Map();
  const reader = createReader({ fetchText: async file => { await hold.get(file)?.promise; return files.get(file); } });
  const web = createWebView({ reader, notify: () => {}, onEdition: (layers, e) => { applyOffer(layers); opened.push(e.release_id); } });
  await web.open(null, () => {});
  await web.open('piloto-z', () => assert.fail());
  web.cancel();
  await web.load([generation], stages => done.push(...names(stages)));
  assert.deepEqual([opened, done], [['piloto-b'], ['geracao']], 'a edição da tela continua depois do aviso');
  hold.set('piloto-a/catalog.json', Promise.withResolvers());
  const slow = web.open('piloto-a', () => assert.fail('a troca foi dispensada'));
  await web.load([carbon], stages => done.push(...names(stages)));
  hold.get('piloto-a/catalog.json').resolve();
  await slow;
  assert.deepEqual([opened, done], [['piloto-b'], ['geracao', 'intensidade-carbono']]);
  hold.clear();
  await web.open('piloto-a', () => done.push('a'));
  assert.deepEqual([opened, done.at(-1), resources[0].stages.length], [['piloto-b', 'piloto-a'], 'a', 2]);
});

test('o endereço acompanha a edição aberta e dispensa a edição no mapa neutro', async () => {
  const urls = [], state = { ...neutral(), activeLayers: [layer('geracao')] };
  initStore(structuredClone(demo), '', url => urls.push(url));
  setEdition({ release_id: 'demo-x', date: null });
  commitState(state);
  commitState(neutral());
  setEdition(null);
  commitState(state);
  assert.deepEqual(urls, ['?release=demo-x&layers=eletricidade%3Ageracao%3Aabsolute', '', '?layers=eletricidade%3Ageracao%3Aabsolute']);
});

// Sem navegador nos testes, a limpeza da página é conferida no código.
test('a página limpa a tela e o que guardava quando a edição é retirada', () => {
  const main = readFileSync(root + 'src/ui/main.mjs', 'utf8').replaceAll('\r\n', '\n');
  const body = main.split('function clearWithdrawn() {')[1].split('\n}\n')[0];
  const steps = ['undo = previousView = lesson = null;', 'setEdition(null);', 'dropEdition();', 'setDrawerOpen(false);', 'dom.layerInfoDialog, dom.industrialSiteDialog',
    'dom.metaPanel, dom.industrialSiteContent, dom.countryContent, dom.activeCountrySummary, dom.tooltip', 'table = false;', "dom.intent.textContent = 'Escolha um tema';", "panel = 'legend';\n    heightMode = 'low';", 'resetMapZoom();', 'renderLessons();',
    '\n  commitState(neutral());', 'renderTable();', 'refreshTopics();', 'renderTopics(true);', 'dom.countryPanel.contains(held)', '.focus({ preventScroll: true })'];
  assert.deepEqual(steps.map(step => body.includes(step) ? null : step).filter(Boolean), []);
  const at = steps.map(step => body.indexOf(step));
  assert.deepEqual(at, at.toSorted((a, b) => a - b), 'a ordem conta: a vista neutra vem depois de a edição sair');
  assert.match(body, /if \(dialog\.open\) closeDialog\(dialog, \{ restoreFocus: false \}\);/);
  // O painel de citação cobriria o aviso. Ele fecha antes da limpeza, e o foco volta ao botão que o abriu.
  // Com outra edição a caminho, o endereço continua a ser o pedido.
  assert.match(main, /onWithdrawn: \(\{ waiting \}\) => \{[^}]*\} = location;[^}]*if \(dom\.shareDialog\.open\) closeDialog\(dom\.shareDialog\);\s*clearWithdrawn\(\);\s*if \(waiting\) writeAddress\(search\);/);
  assert.match(body, /if \(!dom\.shareDialog\.open\) forgetShare\(\);/);
  assert.match(main, /document\.addEventListener\('visibilitychange', \(\) => \{ if \(!document\.hidden\) web\?\.recheck\(\); \}\);/);
  assert.match(main, /if \(view\.ended\) message\(view\.message\);\n    else show\(view\.message, view\.current \? html`<button data-current>/);
  // As cópias do mapa não guardam os valores do mapa principal.
  const map = readFileSync(root + 'src/ui/map.mjs', 'utf8');
  for (const name of ['data-value', 'data-status']) assert.equal(map.split(`.removeAttribute('${name}')`).length - 1, 2, name);
  // Sem edição, Temas não sugere filtros.
  assert.match(readFileSync(root + 'src/ui/catalog.mjs', 'utf8'), /: resources\.length \? html`<p>Nenhum tema encontrado\.<\/p><button data-reset>Limpar filtros<\/button>` : html`<p>Nenhum tema disponível\.<\/p>`/);
});

test('edição retirada, sem edição ativa e camada fora da edição têm avisos próprios', async () => {
  const none = setup({ active: null, withdrawn: { 'piloto-a': '2027-01-10', 'piloto-b': '2027-01-10' } });
  await none.web.load([], () => assert.fail());
  assert.equal(none.notices.at(-1).code, 'NO_EDITION');
  const { web, files, notices } = setup();
  await web.load([], () => {});
  files.set('releases.json', JSON.stringify({ active: 'piloto-a', releases: { 'piloto-a': JSON.parse(files.get('releases.json')).releases['piloto-a'], 'piloto-b': { withdrawn: '2027-01-10' } } }));
  await web.load([generation], () => assert.fail('outra edição não pode entrar no lugar'));
  assert.deepEqual([notices.at(-1).code, notices.at(-1).message], ['WITHDRAWN', 'Esta edição foi retirada em 10/01/2027.']);
  const partial = setup({ active: 'piloto-a' });
  await partial.web.load([generation], () => assert.fail());
  assert.equal(partial.notices.at(-1).code, 'SERIES');
  assert.equal(readFailure({ code: 'WITHDRAWN', date: '<b>' }).message, 'Esta edição foi retirada.');
  assert.equal(readFailure(new Error('segredo')).code, 'FAILED');
});

test('a comparação lê as duas etapas comparadas, e o cruzamento, as duas camadas', () => {
  setup();
  const state = { ...neutral(), activeLayers: [layer('renovaveis', 'secondary'), layer('geracao')] };
  assert.deepEqual(viewStages(state), [generation, renewable]);
  assert.deepEqual(viewStages(enterStageCompare(state, resources, 'intensidade-carbono', 'renovaveis')), [carbon, renewable]);
  assert.deepEqual(viewStages(neutral()), []);
});

// Como main.mjs usa a troca, sem a página.
function show(web, next) {
  const seen = [];
  switchView(web, next, { ready: () => { commitState(next); seen.push('pronta'); }, wait: () => seen.push('espera'), arrive: state => { commitState(state); seen.push('chegou'); } });
  return seen;
}

test('a vista só muda quando as etapas chegam, e Desfazer não depende da rede', async () => {
  const { web, broken, requests } = setup(), file = 'piloto-b/observations/demo-geracao--demo-rede--ed-2026.json';
  await web.load([], () => {});
  replaceState(neutral());
  const next = chooseLayer(getState(), resources, 'primary', 'eletricidade', 'geracao');
  broken.add(file);
  const seen = show(web, next);
  await new Promise(r => setTimeout(r, 50));
  assert.deepEqual([seen, getState().activeLayers], [['espera'], []]);
  broken.clear();
  replaceState(setSelectedCountry(getState(), 'BRA'));
  await web.retry();
  assert.deepEqual([seen, getState().activeLayers.length, getState().selectedCountry], [['espera', 'chegou'], 1, 'BRA']);
  const before = requests.length;
  assert.deepEqual(show(web, neutral()), ['pronta']);
  assert.deepEqual(show(web, next), ['pronta']);
  assert.equal(requests.length, before);
});

test('na demonstração, a troca é imediata', () => {
  initStore(structuredClone(demo), '', () => {});
  assert.deepEqual(show(null, chooseLayer(neutral(), resources, 'primary', 'algodao', 'producao')), ['pronta']);
});

test('cancelar e trocar o pedido durante a abertura da edição', { timeout: 5000 }, async () => {
  const { web, hold, notices } = setup(), done = [];
  hold.set('releases.json', Promise.withResolvers());
  const stuck = web.load([], () => done.push('link'));
  web.cancel();
  assert.equal(notices.at(-1), null, 'o aviso sai ao cancelar');
  const { resolve } = hold.get('releases.json');
  hold.delete('releases.json');
  await web.load([carbon], stages => done.push(...names(stages)));
  assert.deepEqual(done, ['intensidade-carbono'], 'a abertura sem resposta não prende o pedido novo');
  const count = notices.length, offered = resources;
  resolve();
  await stuck;
  assert.deepEqual([done.length, notices.length], [1, count]);
  assert.equal(resources, offered, 'a abertura atrasada não refaz Temas');
});

test('Temas usa o nome do catálogo, os anos cobertos e só as camadas', async () => {
  const files = buildArtifacts(pilot), notices = [];
  initStore(buildShell(demo, offeredStages(files)), '', () => {});
  const selections = JSON.parse(files.get('piloto-b/catalog.json')).data.selections;
  selections[0].periods.push({ start: '2021-01-01', end: '2021-12-31' });
  selections[1].as = 'table';
  const reader = { releases: async () => ({ data: { active: 'piloto-b' } }), catalog: async () => ({ data: { selections } }) };
  await createWebView({ reader, notify: n => notices.push(n), onEdition: applyOffer }).load([], () => {});
  assert.deepEqual(resources[0].stages.map(s => s.id).sort(), ['geracao', 'intensidade-carbono']);
  const stage = resources[0].stages.find(s => s.id === 'intensidade-carbono');
  assert.deepEqual([stage.label, stage.reference_period], [selections[0].label, '2021 a 2025']);
});

test('a página abre a leitura na saída web, e Cancelar encerra o pedido', () => {
  const main = readFileSync(root + 'src/ui/main.mjs', 'utf8');
  assert.match(main, /if \(shell\) startWeb\(\);\n  dom\.loadFailure\.hidden = true;/);
  assert.match(main, /hasAttribute\('data-cancel'\)\) \{\n\s+if \(web\) web\.cancel\(\); else if \(accepted\) dropRefused\(\); else webNotice\(null\);/);
});

test('país e escala mudados durante a espera valem para a vista que chega', () => {
  setup();
  const base = chooseLayer(neutral(), resources, 'primary', 'eletricidade', 'geracao');
  const next = chooseLayer(base, resources, 'secondary', 'eletricidade', 'renovaveis');
  assert.equal(carryChanges(next, base, base), next);
  const now = setSelectedCountry(setLayerScale(base, 'primary', 'relative'), 'BRA'), carried = carryChanges(next, base, now);
  assert.equal(carried.selectedCountry, 'BRA');
  assert.deepEqual(carried.activeLayers.map(l => l.scaleMode), ['relative', 'absolute']);
  const linked = setSelectedCountry(next, 'URY');
  assert.equal(carryChanges(linked, base, setLayerScale(base, 'primary', 'relative')).selectedCountry, 'URY');
});

test('na saída web, os cards de Aprender não têm todas as etapas; na demonstração, têm', () => {
  setup();
  const views = [...readFileSync(root + 'src/index.template.html', 'utf8').matchAll(/data-view="([^"]+)"/g)].map(m => m[1].replaceAll('&amp;', '&'));
  assert.equal(views.length, 5);
  assert.ok(views.every(view => restoreView(view, atlas).partial));
  assert.ok(views.every(view => !restoreView(view, demo).partial));
});

test('só Cancelar interrompe a abertura da edição, e a seguinte começa de novo', { timeout: 5000 }, async () => {
  const signals = [], notices = [], files = buildArtifacts(pilot), real = createReader({ fetchText: async file => files.get(file) });
  let free = false;
  const releases = ({ signal }) => {
    signals.push(signal);
    return free ? real.releases({ signal }) : new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('cancelada'))));
  };
  const catalogs = [], catalog = (id, options) => { catalogs.push(options?.signal); return real.catalog(id, options); };
  const web = createWebView({ reader: { ...real, releases, catalog }, notify: view => notices.push(view), onEdition: () => {} });
  const link = web.load([], () => {}), theme = web.load([carbon], () => {});
  assert.deepEqual(signals.map(s => s.aborted), [false], 'um tema escolhido aproveita a abertura em curso');
  web.cancel();
  await Promise.all([link, theme]);
  assert.equal(signals[0].aborted, true);
  assert.ok(notices.every(n => n?.status !== 'error'), 'cancelar não vira aviso de falha');
  free = true;
  const done = [];
  await web.load([carbon], stages => done.push(...names(stages)));
  assert.deepEqual(catalogs, [signals[1]], 'o catálogo da abertura usa o mesmo sinal');
  assert.deepEqual([done, signals.map(s => s.aborted)], [['intensidade-carbono'], [true, false]]);
});
