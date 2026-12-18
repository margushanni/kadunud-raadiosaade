import { schema, seed } from './data.js';

const byId = id => document.getElementById(id);
const query = byId('query');
const storageKey = 'kadunud-saadetis-radio-v2';
let state = { history: [], finished: false, query: '' };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Array.isArray(saved.history) && saved.history.length <= 4) {
    state = { history: saved.history, finished: Boolean(saved.finished), query: saved.query || '' };
  }
} catch {}
query.value = state.query;
let snapshot;
let pending;
let busy = false;

function save() {
  state.query = query.value;
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
}

function message(text, kind = '') {
  byId('query-status').textContent = text;
  byId('query-status').dataset.kind = kind;
}

function request(action, sql = '') {
  return new Promise((resolve, reject) => {
    const worker = new Worker('./worker.js');
    const timeout = setTimeout(() => {
      worker.terminate();
      reject(new Error('Päring võttis liiga kaua aega.'));
    }, 5000);
    const stop = () => { clearTimeout(timeout); worker.terminate(); };
    worker.onmessage = ({ data }) => {
      stop();
      if (data.error) reject(new Error(data.error));
      else resolve(data);
    };
    worker.onerror = () => { stop(); reject(new Error('SQL-mootor ei käivitunud.')); };
    worker.postMessage({ action, query: sql, seed, history: state.history });
  });
}

function clearDecision() {
  pending = null;
  byId('decision').hidden = true;
}

function renderSummary() {
  const remaining = 75 - snapshot.elapsed;
  byId('progress').textContent = snapshot.count + ' / 4 edastust';
  const metrics = [
    ['Aega järel', remaining + ' min'],
    ['Punkte', snapshot.points + ' / 180'],
    ['Heliliike', snapshot.genres + ' / 3']
  ];
  byId('metrics').replaceChildren(...metrics.map(([label, value]) => {
    const item = document.createElement('div');
    const title = document.createElement('span');
    const number = document.createElement('strong');
    title.textContent = label;
    number.textContent = value;
    item.append(title, number);
    return item;
  }));
  const log = byId('log');
  log.replaceChildren();
  if (!snapshot.log.length) log.textContent = 'Ühtegi salvestist pole veel edastatud.';
  for (const choice of state.history) {
    const entry = snapshot.log.find(item => item.reel_id === choice.reel_id);
    const line = document.createElement('p');
    line.textContent = entry.title + ' · ' + entry.channel + ' · ' + entry.minutes +
      ' min · kvaliteet ' + entry.quality + ' · ' + entry.points + ' p';
    log.append(line);
  }
  byId('finish').disabled = state.finished || snapshot.count === 0;
  if (snapshot.count === 4 || !snapshot.available.some(option => option.quality >= 65)) state.finished = true;
  if (state.finished) {
    const success = snapshot.genres >= 3 && snapshot.points >= 180;
    byId('ending').textContent = success
      ? 'Saade jõudis eetrisse tervikuna.'
      : snapshot.genres >= 2 && snapshot.points >= 120
        ? 'Saade jõudis eetrisse osaliselt. Mõni helikiht jäi puudu.'
        : 'Eetrisse jõudis vaid katkendlik salvestis. Proovi teistsugust edastusplaani.';
    if (success) byId('ending').textContent = 'Saade jõudis eetrisse tervikuna. Taastasid vähemalt kolm heliliiki ja piisava kvaliteedi.';
    byId('finish').disabled = true;
    clearDecision();
  } else {
    byId('ending').textContent = '';
  }
}

async function refresh() {
  snapshot = (await request('summary')).summary;
  renderSummary();
  save();
}

function choose(reelId, channelId) {
  if (state.finished || busy) return;
  const option = snapshot.available.find(item => item.reel_id === reelId && item.channel_id === channelId);
  if (!option) { message('See edastus pole enam võimalik. Käivita päring uuesti.', 'error'); return; }
  if (option.quality < 65) { message('Heli kvaliteet jääb alla 65. Vali teine ühendus ja proovi uuesti.', 'error'); return; }
  pending = option;
  byId('decision-detail').textContent = option.title + ' · ' + option.channel + ' · ' +
    option.minutes + ' min · kvaliteet ' + option.quality + ' · ' + option.points + ' punkti. ' +
    (option.quality < 65 ? 'See kvaliteet ei anna punkte.' : 'Edastus lisatakse eetriplaani.');
  byId('decision').hidden = false;
  byId('confirm').focus();
}

function renderResult(result) {
  const root = byId('output');
  root.replaceChildren();
  const reelIndex = result.columns.findIndex(column => column.toLowerCase() === 'reel_id');
  const channelIndex = result.columns.findIndex(column => column.toLowerCase() === 'channel_id');
  const table = document.createElement('table');
  const head = table.createTHead().insertRow();
  for (const column of result.columns) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = column;
    head.append(cell);
  }
  const selectable = reelIndex >= 0 && channelIndex >= 0;
  if (selectable) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = 'Edastus';
    head.append(cell);
  }
  const body = table.createTBody();
  let eligible = 0;
  for (const values of result.rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value ?? 'NULL';
    if (selectable) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'secondary';
      button.textContent = 'Vali';
      const option = snapshot.available.find(item =>
        item.reel_id === values[reelIndex] && item.channel_id === values[channelIndex]);
      const valid = option && option.quality >= 65;
      if (valid) eligible += 1;
      button.disabled = state.finished || !valid;
      if (!valid) button.title = option ? 'Kvaliteet jääb alla 65.' : 'Edastus pole praegu võimalik.';
      button.onclick = () => choose(values[reelIndex], values[channelIndex]);
      row.insertCell().append(button);
    }
  }
  root.append(table);
  if (selectable && !state.finished && eligible === 0) {
    message('Tulemus ei sisalda sobivat edastust. Vali päringuga võimalus, mille kvaliteet on vähemalt 65.', 'error');
    return;
  }
  message((result.truncated ? 'Kuvatud 100 esimest rida.' : 'Ridu: ' + result.rows.length + '.') +
    (selectable ? '' : ' Edastamiseks lisa tulemusse reel_id ja channel_id.'));
}

async function perform(action) {
  if (busy) return;
  busy = true;
  byId('run').disabled = true;
  byId('confirm').disabled = true;
  try { await action(); }
  catch (error) { message(error.message, 'error'); }
  finally { busy = false; byId('run').disabled = false; byId('confirm').disabled = false; }
}

byId('query-form').onsubmit = event => {
  event.preventDefault();
  perform(async () => {
    clearDecision();
    byId('output').replaceChildren();
    message('Käivitan päringut…');
    const result = await request('query', query.value);
    renderResult(result);
  });
};

byId('confirm').onclick = () => {
  if (!pending || state.finished) return;
  const choice = pending;
  perform(async () => {
    const previous = state.history;
    state.history = [...previous, { reel_id: choice.reel_id, channel_id: choice.channel_id }];
    try { await refresh(); }
    catch (error) { state.history = previous; throw error; }
    clearDecision();
    byId('output').replaceChildren();
    message('Edastus on päevikus. Uuri järgmisi võimalusi.');
  });
};
byId('cancel').onclick = clearDecision;
byId('finish').onclick = () => {
  if (busy || !snapshot || !snapshot.count) return;
  state.finished = true;
  renderSummary();
  save();
};
function insertExample(sql) {
  if (query.value.trim() && !confirm('Kas asendada praegune päring?')) return;
  query.value = sql;
  save();
  query.focus();
}
byId('example').onclick = () => insertExample('SELECT *\nFROM options\nORDER BY points DESC;');

const optionalExamples = [
  ['case', `SELECT reel_id, channel_id, title, channel, quality,
  CASE WHEN quality >= 65 THEN 'Sobib' ELSE 'Liiga mürarikas' END AS hinnang
FROM options
ORDER BY quality DESC;`],
  ['rank', `WITH jarjestatud AS (
  SELECT reel_id, channel_id, title, channel, quality, minutes,
    row_number() OVER (
      PARTITION BY reel_id ORDER BY quality DESC, minutes, channel_id
    ) AS koht
  FROM options
  WHERE quality >= 65
)
SELECT reel_id, channel_id, title, channel, quality, minutes
FROM jarjestatud
WHERE koht = 1
ORDER BY quality DESC;`]
];
for (const [name, sql] of optionalExamples) {
  byId(name + '-query').textContent = sql;
  byId('use-' + name).onclick = () => insertExample(sql);
}
query.oninput = save;
query.onkeydown = event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    byId('query-form').requestSubmit();
  }
};
byId('restart').onclick = () => {
  if (busy || !confirm('Kas alustada uut eetriplaani?')) return;
  perform(async () => {
    const previous = state;
    state = { history: [], finished: false, query: '' };
    try { await refresh(); }
    catch (error) { state = previous; throw error; }
    query.value = '';
    save();
    clearDecision();
    byId('output').replaceChildren();
    message('Uus eetriplaan on valmis.');
  });
};

for (const [table, columns] of schema) {
  const line = document.createElement('p');
  const title = document.createElement('strong');
  title.textContent = table + ' ';
  line.append(title, document.createTextNode(columns));
  byId('tables').append(line);
}

perform(async () => {
  try { await refresh(); }
  catch (error) {
    state = { history: [], finished: false, query: state.query };
    await refresh();
    message('Eelmist mänguseisu ei saanud taastada. Alustati uut plaani.', 'error');
  }
});
