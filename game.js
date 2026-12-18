import { schema, tasks } from './data.js?v=12';
import { attachSqlCompletion } from './assets/sql-complete.js?v=12';
const el = id => document.getElementById(id);
const key = 'kadunud-raadiosaade-sql-v3';
const skills = ['SELECT','FROM','DISTINCT','WHERE','võrdlused','AND','OR','IN','LIKE','ORDER BY','LIMIT','INNER JOIN','COUNT','SUM','GROUP BY','INSERT','UPDATE','DELETE'];
let state = { stage: 0, finished: false, query: '' };
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved && Number.isInteger(saved.stage) && saved.stage >= 0 && saved.stage <= tasks.length) {
    state = { stage: saved.stage, finished: saved.stage === tasks.length && Boolean(saved.finished), query: saved.query || '' };
  }
} catch {}
let solved = false, busy = false, summary;
el('query').value = state.query;
attachSqlCompletion(el('query'), el('sql-suggestions'), el('completion-status'), schema.map(([name]) => name));
function save() {
  state.query = el('query').value;
  try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
}
function request(action, query = '') {
  return new Promise((resolve, reject) => {
    const worker = new Worker('./worker.js?v=12');
    const timer = setTimeout(() => { worker.terminate(); reject(new Error('SQL-käsk võttis liiga kaua aega.')); }, 5000);
    const stop = () => { clearTimeout(timer); worker.terminate(); };
    worker.onmessage = ({ data }) => { stop(); data.error ? reject(new Error(data.error)) : resolve(data); };
    worker.onerror = () => { stop(); reject(new Error('SQL-mootor ei käivitunud.')); };
    worker.postMessage({ action, query, stage: state.stage });
  });
}
function status(text, kind = '') {
  el('query-status').textContent = text;
  el('query-status').dataset.kind = kind;
}
function render() {
  if (!summary) return;
  el('progress').textContent = state.stage + ' / ' + tasks.length + ' ülesannet';
  const metrics = [['Aega järel', (75 - summary.minutes) + ' min'], ['Punkte', summary.points + ' / 180'], ['Heliliike', summary.genres + ' / 3']];
  el('metrics').replaceChildren(...metrics.map(([label, value]) => {
    const item = document.createElement('div'), title = document.createElement('span'), number = document.createElement('strong');
    title.textContent = label; number.textContent = value; item.append(title, number); return item;
  }));
  el('task-list').replaceChildren(...tasks.map((task, i) => {
    const item = document.createElement('li');
    item.textContent = (i < state.stage ? '✓ ' : '') + task.title;
    return item;
  }));
  el('log').replaceChildren(...summary.log.map(entry => {
    const p = document.createElement('p');
    p.textContent = entry.title + ' · ' + entry.channel + ' · ' + entry.minutes + ' min · ' + entry.points + ' p';
    return p;
  }));
  const index = solved ? state.stage - 1 : state.stage;
  const task = tasks[index];
  el('current-task').hidden = !task || state.finished;
  if (task) {
    el('task-number').textContent = 'Ülesanne ' + (index + 1) + ' / ' + tasks.length;
    el('task-title').textContent = task.title;
    el('task-goal').textContent = task.goal;
    el('task-skills').textContent = 'SQL: ' + task.skills.map(i => skills[i - 1]).join(', ');
  }
  el('next').hidden = !solved || state.stage === tasks.length;
  el('finish').hidden = state.stage !== tasks.length || state.finished;
  el('ending').textContent = state.finished
    ? 'Saade on taastatud! Kõik ülesanded on lahendatud ja eetriplaan vastab eesmärgile.'
    : state.stage === tasks.length ? 'Eetriplaan on valmis. Lõpeta saade.' : '';
}
function output(result) {
  const root = el('output'); root.replaceChildren();
  if (!result.columns.length) return;
  const table = document.createElement('table'), head = table.createTHead().insertRow();
  for (const name of result.columns) { const th = document.createElement('th'); th.textContent = name; head.append(th); }
  const body = table.createTBody();
  for (const row of result.rows) {
    const line = body.insertRow();
    for (const value of row) line.insertCell().textContent = value ?? 'NULL';
  }
  root.append(table);
}
el('query-form').onsubmit = async event => {
  event.preventDefault();
  if (busy || solved || state.finished) return;
  busy = true; el('run').disabled = true;
  status('Käivitan SQL-i…'); el('output').replaceChildren();
  try {
    const result = await request('query', el('query').value);
    output(result);
    if (result.correct) {
      state.stage++; solved = true; summary = result.summary;
      status('Õige! Ülesanne on täidetud.' + (result.changed ? ' Eetriplaan salvestati.' : ' Ridu: ' + result.rows.length + '.'), 'success');
      render(); save();
    } else {
      status(result.changed ? 'Muudatus ei vasta ülesandele ja seda ei salvestatud.' : 'Päring käivitus. Kontrolli tulemust ülesande eesmärgi järgi.', 'error');
    }
  } catch (error) { status(error.message, 'error'); }
  finally { busy = false; el('run').disabled = solved || state.finished; }
};
el('next').onclick = () => {
  solved = false; el('query').value = ''; el('run').disabled = false;
  el('output').replaceChildren(); status(''); render(); save(); el('query').focus();
};
el('finish').onclick = () => { state.finished = true; solved = false; el('run').disabled = true; render(); save(); };
el('restart').onclick = () => {
  if (busy || !confirm('Kas alustada uut eetriplaani?')) return;
  state = { stage: 0, finished: false, query: '' }; solved = false;
  el('query').value = ''; el('run').disabled = false; el('output').replaceChildren(); status(''); save(); refresh();
};
el('query').oninput = save;
el('query').onkeydown = event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); el('query-form').requestSubmit(); }
};
for (const [table, columns] of schema) {
  const line = document.createElement('p'), title = document.createElement('strong');
  title.textContent = table + ' '; line.append(title, document.createTextNode(columns)); el('tables').append(line);
}
async function refresh() {
  try { summary = (await request('summary')).summary; render(); el('run').disabled = state.finished; }
  catch (error) { status(error.message, 'error'); }
}
refresh();
