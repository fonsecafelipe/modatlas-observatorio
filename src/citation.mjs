// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
// #16: citações de software, edição de dados, vista e fontes, nos modelos de docs/CITATION-POLICY.md.
// Não acessa a página. Cada citação sai como { text, title, csl } ou { missing }, com os campos que faltam.
// title é o trecho de text que a ABNT pede em destaque. csl traz os campos com os nomes do CSL-JSON, para outros estilos no futuro.
// As fontes saem com o crédito aprovado, em { texts }.
import { requestedRelease } from './view-address.mjs';

const AUTHOR = { family: 'Fonseca', given: 'Felipe' };
const NAME = 'ModAtlas', SUBTITLE = 'observatório para ensino e pesquisa em Moda', PLACE = 'São Paulo';
const MONTHS = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
const CITED_DAY = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

const filled = x => typeof x === 'string' && x.trim() !== '';
const isWeb = x => { try { return /^https?:$/.test(new URL(x).protocol); } catch { return false; } };
const clean = x => (filled(x) ? x.trim() : null);
// Data do calendário, em números, ou null.
function parts(day) {
  const [y, m, d] = CITED_DAY.exec(day ?? '')?.slice(1).map(Number) ?? [];
  return y && d <= new Date(Date.UTC(y, m, 0)).getUTCDate() ? [y, m, d] : null;
}
const dateParts = day => ({ 'date-parts': [parts(day)] });
const longDay = day => { const [y, m, d] = parts(day); return `${d} ${MONTHS[m - 1]} ${y}`; };
const unique = list => [...new Set(list)];
// Inicial minúscula no meio do título, menos em siglas. Não reconhece nome próprio nem símbolo químico: o rótulo não deve começar por eles.
const inner = text => text.trim().replace(/^\p{Lu}(?=\p{Ll}|\s)/u, c => c.toLowerCase());
const bare = text => text.trim().replace(/\.$/, '');

// Dia da cópia, no fuso de quem copia.
export const localDay = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');

// Do menor início ao maior fim. Anos inteiros saem só com o ano, e os demais, com o mês.
export function periodText(periods) {
  const start = periods.map(p => p.start).sort()[0], end = periods.map(p => p.end).sort().at(-1);
  const whole = start.endsWith('-01-01') && end.endsWith('-12-31');
  const name = day => { const [y, m] = parts(day); return whole ? String(y) : `${MONTHS[m - 1]} ${y}`; };
  const span = unique([name(start), name(end)]).join(' a ');
  return periods.length > 1 ? `${span}, com períodos diferentes por país` : span;
}

// Reúne o que a edição registra sobre uma camada: selection vem do catálogo, e credits, dos metadados da série.
export const citationLayer = ({ theme, selection, credits, scaleMode }) =>
  ({ theme, indicator: selection?.label, unit: selection?.unit, periods: selection?.periods, credits, relative: scaleMode === 'relative' });

const build = (required, write) => {
  const missing = required.filter(([, ok]) => !ok).map(([name]) => name);
  return missing.length ? { missing } : write();
};
const online = (doi, url, accessed) => `${doi ? ` DOI: ${doi}.` : ''} Disponível em: ${url}. Acesso em: ${longDay(accessed)}.`;
const linked = (doi, url, accessed) => ({ ...(doi ? { DOI: doi } : {}), URL: url, accessed: dateParts(accessed) });

// Sem released true, a versão ainda não foi lançada, e vale o ano do copyright.
function software({ version, year, released, doi: id, url }, accessed) {
  const doi = clean(id), launched = released === true;
  return build([['versão do software', filled(version)], ['ano da versão', /^\d{4}$/.test(year ?? '')], ['endereço do ModAtlas', isWeb(url)]], () => ({
    title: NAME,
    text: `FONSECA, Felipe. ${NAME}: ${SUBTITLE}. Versão ${version}. ${PLACE}, ${launched ? year : `c${year}`}. Software.${online(doi, url, accessed)}`,
    csl: { id: `modatlas-${version}`, type: 'software', title: `${NAME}: ${SUBTITLE}`, author: [AUTHOR], version, issued: { 'date-parts': [[Number(year)]] },
      ...(launched ? {} : { note: 'Versão ainda não lançada.' }), 'publisher-place': PLACE, ...linked(doi, url, accessed) }
  }));
}

function dataset({ release_id, date, doi: id }, { url }, accessed) {
  const doi = clean(id);
  return build([['edição dos dados', filled(release_id)], ['data da edição', parts(date)], ['endereço do ModAtlas', isWeb(url)]], () => {
    const address = new URL(url);
    address.search = `?release=${encodeURIComponent(release_id)}`;
    address.hash = '';
    return {
      title: NAME,
      text: `FONSECA, Felipe. ${NAME}: edição de dados ${release_id}. ${PLACE}, ${parts(date)[0]}. Conjunto de dados.${online(doi, address.href, accessed)}`,
      csl: { id: `modatlas-dados-${release_id}`, type: 'dataset', title: `${NAME}: edição de dados ${release_id}`, author: [AUTHOR], version: release_id,
        issued: dateParts(date), 'publisher-place': PLACE, ...linked(doi, address.href, accessed) }
    };
  });
}

const credited = layer => layer?.credits?.some(c => c?.component === 'values' && filled(c.text)) && layer.credits.every(c => filled(c?.text) && (c.note === undefined || filled(c.note)));
const layerFields = layers => [['camada', layers.length > 0], ['tema e indicador', layers.every(l => filled(l?.theme) && filled(l?.indicator))],
  ['unidade', layers.every(l => filled(l?.unit))],
  ['período', layers.every(l => l?.periods?.length && l.periods.every(p => parts(p?.start) && parts(p?.end)))]];
const ended = text => (/[.!?…]$/.test(text) ? text : `${text}.`);
// O texto comum da fonte sai uma vez, seguido das notas dos indicadores na tela.
export function creditTexts(layers) {
  const notes = new Map();
  for (const { text, note } of layers.flatMap(l => l.credits)) {
    const common = text.trim();
    notes.set(common, [...(notes.get(common) ?? []), ...(note === undefined ? [] : [note.trim()])]);
  }
  return [...notes].map(([common, own]) => (own.length ? [common, ...unique(own)].map(ended).join(' ') : common));
}

// url vem de serializeAtlasState sobre o mesmo estado de layers, compared e country. Aqui só a edição é conferida.
function mapView({ layers = [], compared, country, url }, { release_id, date }, { version }, accessed) {
  return build([...layerFields(layers), ['crédito da fonte', layers.every(credited)], ['edição dos dados', filled(release_id)], ['data da edição', parts(date)],
    ['versão do software', filled(version)], ['endereço da vista com a edição', isWeb(url) && requestedRelease(new URL(url).search) === release_id]], () => {
    const themes = unique(layers.map(l => l.theme.trim()));
    const title = themes.map((t, i) => (i ? inner(t) : t)).join(' e ');
    // Com dois temas, cada indicador leva o seu: os dois podem ter o mesmo nome.
    const subtitle = layers.map(l => `${themes.length > 1 ? `${inner(l.theme)}, ` : ''}${inner(l.indicator)} (${l.unit}), ${periodText(l.periods)}${l.relative ? ', escala relativa' : ''}`).join('; ');
    const state = `${compared ? ' Comparação de etapas.' : ''}${filled(country) ? ` País selecionado: ${country}.` : ''}`;
    const credits = creditTexts(layers), sources = `${credits.length > 1 ? 'Fontes' : 'Fonte'} dos dados: ${credits.map(bare).join('; ')}`;
    return {
      title,
      text: `FONSECA, Felipe. ${title}: ${subtitle}. ${PLACE}: ${NAME}, ${parts(date)[0]}. ${compared ? '2 mapas' : '1 mapa'}, color.${state} Edição de dados ${release_id}, versão ${version}. ${sources}.${online(null, url, accessed)}`,
      csl: { id: url, type: 'map', title: `${title}: ${subtitle}`, author: [AUTHOR], publisher: NAME, 'publisher-place': PLACE,
        version: `${release_id}, ${version}`, issued: dateParts(date),
        note: `${state} ${sources}.`.trim(), ...linked(null, url, accessed) }
    };
  });
}

// O crédito aprovado é a citação da fonte: aqui só se juntam o texto comum e as notas.
const sourcesOf = ({ layers = [] }) => build([['camada', layers.length > 0], ['crédito da fonte', layers.every(credited)]], () => ({ texts: creditTexts(layers) }));

// scientific precisa ser true. Sem isso, dados, vista e fontes ficam nulos, e a página mostra o aviso de dados fictícios.
// accessed é o dia da cópia (AAAA-MM-DD). app: { version, year, released, doi, url }. view: { layers, compared, country, url }.
export function citations({ app, edition, view, accessed, scientific }) {
  if (!parts(accessed)) throw new Error('Informe o dia de acesso.');
  const own = scientific === true, open = edition ?? {}, shown = view ?? {};
  return { software: software(app, accessed), data: own ? dataset(open, app, accessed) : null,
    view: own ? mapView(shown, open, app, accessed) : null, sources: own ? sourcesOf(shown) : null };
}
