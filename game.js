import { missions, schema, seed } from './data.js';

const byId = id => document.getElementById(id);
const query = byId('query');
const answer = byId('answer');
const storageKey = 'kadunud-saadetis-v1';
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
let solved = Number.isInteger(saved?.solved) ? Math.min(missions.length, Math.max(0, saved.solved)) : 0;
let stage = Math.min(solved, missions.length - 1);
query.value = typeof saved?.query === 'string' ? saved.query : '';
let worker;
let timer;

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ solved, query: query.value })); } catch {}
}

function status(id, message, kind = '') {
  const element = byId(id);
  element.textContent = message;
  element.dataset.kind = kind;
}

function renderStage() {
  const mission = missions[stage];
  const complete = stage < solved;
  byId('progress').textContent = solved + ' / ' + missions.length + ' lahendatud';
  byId('mission-title').textContent = mission.title;
  byId('mission-detail').textContent = mission.detail;
  byId('hint').open = false;
  byId('hint-text').textContent = mission.hint;
  byId('answer-label').textContent = mission.label;
  answer.value = '';
  byId('answer-form').hidden = complete;
  byId('next').hidden = !complete || stage === missions.length - 1;
  status('answer-status', complete ? mission.success : '', complete ? 'success' : '');
  const buttons = missions.map((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'step';
    button.textContent = (index + 1) + '. ' + item.title + (index < solved ? ' ✓' : '');
    button.disabled = index > solved;
    if (index === stage) button.setAttribute('aria-current', 'step');
    button.onclick = () => { stage = index; renderStage(); };
    return button;
  });
  byId('steps').replaceChildren(...buttons);
}

const normalize = value => value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('et');

byId('answer-form').addEventListener('submit', event => {
  event.preventDefault();
  if (normalize(answer.value) !== normalize(missions[stage].answer)) {
    status('answer-status', 'See vastus ei klapi logidega. Vaata päringu tulemus üle.', 'error');
    return;
  }
  solved = Math.max(solved, stage + 1);
  save();
  renderStage();
  if (!byId('next').hidden) byId('next').focus();
});

byId('next').onclick = () => { stage += 1; renderStage(); answer.focus(); };

for (const [table, columns] of Object.entries(schema)) {
  const row = document.createElement('p');
  const label = document.createElement('strong');
  const code = document.createElement('code');
  label.textContent = table + ' ';
  code.textContent = columns;
  row.append(label, code);
  byId('tables').append(row);
}

query.addEventListener('input', save);
byId('example').onclick = () => {
  if (query.value.trim() && !confirm('Kas asendada praegune päring näidispäringuga?')) return;
  query.value = missions[stage].example;
  save();
  query.focus();
};

function stopQuery() {
  clearTimeout(timer);
  worker?.terminate();
  worker = null;
  byId('run').disabled = false;
}

function renderResult({ columns, rows, truncated }) {
  const table = document.createElement('table');
  const headers = table.createTHead().insertRow();
  for (const column of columns) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = column;
    headers.append(cell);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const target = body.insertRow();
    for (const value of row) target.insertCell().textContent = value === null ? 'NULL' : String(value);
  }
  byId('output').replaceChildren(table);
  status('query-status', truncated ? 'Kuvatud 100 esimest rida.' : 'Ridu: ' + rows.length + '.');
}

byId('query-form').addEventListener('submit', event => {
  event.preventDefault();
  if (worker) return;
  byId('output').replaceChildren();
  const sql = query.value.trim();
  if (!/^(select|with)\b/i.test(sql)) {
    status('query-status', 'Sisesta SELECT- või WITH-päring.', 'error');
    return;
  }
  byId('run').disabled = true;
  status('query-status', 'Käivitan päringut…');
  worker = new Worker('./worker.js');
  worker.onmessage = ({ data }) => {
    stopQuery();
    if (data.error) status('query-status', 'SQLite: ' + data.error, 'error');
    else renderResult(data);
  };
  worker.onerror = () => {
    stopQuery();
    status('query-status', 'SQLite ei käivitunud. Proovi leht uuesti laadida.', 'error');
  };
  timer = setTimeout(() => {
    stopQuery();
    status('query-status', 'Päring ületas ajapiirangu. Proovi väiksemat päringut.', 'error');
  }, 4500);
  worker.postMessage({ seed, query: sql });
});

query.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    byId('query-form').requestSubmit();
  }
});

byId('restart').onclick = () => {
  if (!confirm('Kas kustutada selle mängu edenemine ja praegune päring?')) return;
  stopQuery();
  solved = 0;
  stage = 0;
  query.value = '';
  byId('output').replaceChildren();
  status('query-status', 'Käivita päring, et näha andmeid.');
  save();
  renderStage();
};

renderStage();
status('query-status', 'Käivita päring, et näha andmeid.');
