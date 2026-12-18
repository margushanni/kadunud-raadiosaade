// Tokenize enough SQL to identify the current clause without changing the query.
const tokens = /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*(?:'|$)|"(?:""|[^"])*(?:"|$)|`(?:``|[^`])*(?:`|$)|\[[^\]]*(?:\]|$)|[A-Za-z_][A-Za-z_0-9]*|[^\s]/g;

export function suggestSql(sql, cursor, tableNames = []) {
  const matches = [...sql.matchAll(tokens)];
  const word = matches.find(m => /^[A-Za-z_][A-Za-z_0-9]*$/.test(m[0]) &&
    m.index < cursor && cursor <= m.index + m[0].length);
  const inside = matches.find(m => {
    const token = m[0], end = m.index + token.length;
    const quoted = /^['"`\[]|^--|^\/\*/.test(token);
    const unfinished = token.startsWith('--') ||
      (token.startsWith('/*') && !token.endsWith('*/')) ||
      (token.startsWith("'") && !token.endsWith("'")) ||
      (token.startsWith('"') && !token.endsWith('"'));
    return quoted && m.index < cursor && (cursor < end || (cursor === end && unfinished));
  });
  if (inside) return { start: cursor, end: cursor, items: [] };
  const start = word ? word.index : cursor;
  const end = word ? word.index + word[0].length : cursor;
  const prefix = sql.slice(start, cursor).toUpperCase();
  const stack = [];
  let scope = [];
  for (const match of matches) {
    if (match.index >= start) break;
    const token = match[0].toUpperCase();
    if (token.startsWith('--') || token.startsWith('/*')) continue;
    if (token === '(') { stack.push(scope); scope = []; }
    else if (token === ')') { scope = [...(stack.pop() || []), ')']; }
    else if (token === ';') { scope = []; stack.length = 0; }
    else scope.push(token);
  }
  const last = scope.at(-1);
  const clauses = ['SELECT','FROM','WHERE','GROUP','HAVING','ORDER','LIMIT','SET','VALUES','JOIN','ON','RETURNING'];
  const clause = [...scope].reverse().find(t => clauses.includes(t));
  const command = scope.find(t => ['SELECT','INSERT','UPDATE','DELETE','WITH'].includes(t));
  const expressions = ['CASE','NULL','COUNT','SUM','AVG','MIN','MAX','COALESCE'];
  let choices;
  if (!command) choices = ['SELECT','WITH','INSERT','UPDATE','DELETE'];
  else if (last === 'ORDER' || last === 'GROUP') choices = ['BY'];
  else if (last === 'INNER' || last === 'LEFT' || last === 'CROSS') choices = ['JOIN'];
  else if (last === 'IS') choices = ['NULL','NOT'];
  else if (last === 'NOT') choices = ['NULL','IN','LIKE','EXISTS'];
  else if (last === 'FROM' || last === 'JOIN' || last === 'UPDATE' || last === 'INTO') choices = tableNames;
  else if (clause === 'SELECT') {
    const selectIndex = scope.lastIndexOf('SELECT');
    choices = scope.length === selectIndex + 1
      ? ['DISTINCT', ...expressions] : ['FROM','AS', ...expressions];
  } else if (clause === 'FROM' || clause === 'JOIN' || clause === 'ON') {
    choices = ['WHERE','INNER','LEFT','CROSS','JOIN','ON','GROUP','ORDER','LIMIT','AS'];
  } else if (clause === 'WHERE' || clause === 'HAVING') {
    choices = ['AND','OR','IN','LIKE','IS','NOT','BETWEEN','GROUP','HAVING','ORDER','LIMIT', ...expressions];
  } else if (clause === 'GROUP') choices = ['HAVING','ORDER','LIMIT','ASC','DESC'];
  else if (clause === 'ORDER') choices = ['ASC','DESC','LIMIT','OFFSET'];
  else if (clause === 'LIMIT') choices = ['OFFSET'];
  else if (clause === 'SET') choices = ['WHERE','RETURNING'];
  else if (clause === 'VALUES') choices = ['RETURNING'];
  else if (command === 'INSERT') choices = ['INTO','VALUES','SELECT'];
  else if (command === 'UPDATE') choices = ['SET'];
  else if (command === 'DELETE') choices = ['FROM'];
  else choices = ['SELECT','WITH'];
  const items = [...new Set(choices)].filter(item => item.toUpperCase().startsWith(prefix));
  return { start, end, items };
}

// Measure the word in a mirror with the same wrapping and scroll position as the textarea.
function wordRect(input, start, end) {
  const box = input.getBoundingClientRect();
  const style = getComputedStyle(input);
  const mirror = document.createElement('div');
  for (const property of ['fontFamily','fontSize','fontWeight','fontStyle','lineHeight',
    'letterSpacing','textAlign','textIndent','textTransform','tabSize','wordSpacing',
    'paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth',
    'borderRightWidth','borderBottomWidth','borderLeftWidth','borderStyle']) {
    mirror.style[property] = style[property];
  }
  Object.assign(mirror.style, {
    position:'fixed', visibility:'hidden', pointerEvents:'none', boxSizing:'border-box',
    whiteSpace:'pre-wrap', overflowWrap:'break-word', wordBreak:style.wordBreak,
    left:(box.left - input.scrollLeft) + 'px', top:(box.top - input.scrollTop) + 'px',
    width:(input.clientWidth + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)) + 'px'
  });
  const word = document.createElement('span');
  word.textContent = input.value.slice(start, end) || '\u200b';
  mirror.append(document.createTextNode(input.value.slice(0, start)), word,
    document.createTextNode(input.value.slice(end)));
  document.body.append(mirror);
  const rect = word.getClientRects()[0];
  const result = rect && { left:rect.left, top:rect.top, bottom:rect.bottom };
  mirror.remove();
  return result;
}

export function attachSqlCompletion(input, list, hint, tableNames) {
  let current = null, selected = 0;
  // The popup lives outside the card so its edges cannot be clipped.
  document.body.append(list);
  function position() {
    if (!current || list.hidden) return;
    const rect = wordRect(input, current.start, current.end);
    const field = input.getBoundingClientRect();
    if (!rect || rect.bottom < field.top || rect.top > field.bottom) {
      list.style.visibility = 'hidden';
      return;
    }
    list.style.visibility = 'visible';
    const bounds = list.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - bounds.width - 8));
    const above = rect.top - bounds.height - 4;
    const top = above >= 8 ? above : Math.min(rect.bottom + 4, window.innerHeight - bounds.height - 8);
    list.style.left = left + 'px';
    list.style.top = Math.max(8, top) + 'px';
  }
  input.addEventListener('scroll', position);
  window.addEventListener('scroll', position, true);
  window.addEventListener('resize', position);
  function close() {
    current = null;
    list.hidden = true;
    list.replaceChildren();
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded', 'false');
  }
  function highlight() {
    [...list.children].forEach((item, index) => {
      item.setAttribute('aria-selected', String(index === selected));
    });
    const item = list.children[selected];
    input.setAttribute('aria-activedescendant', item.id);
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight;
  }
  function show(force = false) {
    if (input.selectionStart !== input.selectionEnd) return close();
    const result = suggestSql(input.value, input.selectionStart, tableNames);
    if ((!force && result.start === result.end) || !result.items.length) return close();
    current = result;
    selected = 0;
    list.replaceChildren(...result.items.map((word, index) => {
      const option = document.createElement('li');
      option.id = 'sql-option-' + index;
      option.setAttribute('role', 'option');
      option.textContent = word;
      option.addEventListener('pointerdown', event => { event.preventDefault(); accept(index); });
      return option;
    }));
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    highlight();
    position();
  }
  function accept(index) {
    if (!current) return;
    const word = current.items[index];
    const after = input.value.slice(current.end);
    const space = !after || !/^[\s,;)]/.test(after) ? ' ' : '';
    input.setRangeText(word + space, current.start, current.end, 'end');
    input.focus();
    close();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    hint.textContent = 'Lisatud ' + word + '.';
  }
  input.addEventListener('input', () => show());
  input.addEventListener('click', () => show());
  input.addEventListener('blur', close);
  input.addEventListener('keydown', event => {
    if (event.ctrlKey && event.code === 'Space') {
      event.preventDefault(); show(true); return;
    }
    if (!current || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      selected = (selected + (event.key === 'ArrowDown' ? 1 : -1) + current.items.length) % current.items.length;
      highlight();
    } else if (event.key === 'Tab' || event.key === 'Enter') {
      event.preventDefault(); accept(selected);
    } else if (['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) close();
  });
  close();
}
