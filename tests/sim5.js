// Regression sim #5: DEV MODE (#dev=rN hash jump).
// Verifies seeded state, direct round entry, the tap-your-name list on R7,
// the sketch pad on R5, bonus via #dev=bonus, and that a plain load (no
// hash) is untouched.
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
const say = (m) => console.log(m);

function makeEnv(hash) {
  function makeEl(id) {
    const el = {
      id,
      attributes: {},
      setAttribute(k, v) { this.attributes[k] = v; },
      getAttribute(k) { return this.attributes[k] ?? null; },
      addEventListener(ev, fn) { this['_on' + ev] = fn; },
      textContent: '', innerHTML: '', value: '', style: {}, play() {},
      querySelectorAll: () => [],
    };
    el.classList = {
      _s: new Set(),
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
      contains(c) { return this._s.has(c); },
    };
    return el;
  }
  const els = {};
  const getEl = (id) => { if (!els[id]) els[id] = makeEl(id); return els[id]; };
  const document = {
    getElementById: getEl,
    querySelectorAll: () => [],
  };
  const store = new Map();
  const localStorageStub = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const sandbox = {
    console: { log() {} },
    __emit: (s) => process.stdout.write(s + '\n'),
    document, localStorage: localStorageStub,
    location: { hash: hash || '' },
    setInterval: () => 1, clearInterval: () => {},
    Math, JSON, Set, Array, Object, String, Number, Boolean,
  };
  const ctx = vm.createContext(sandbox);
  vm.runInContext(src, ctx);
  // top-level let/const live in the context's lexical scope, not on sandbox
  const read = (expr) => vm.runInContext('(' + expr + ')', ctx);
  return { ctx, read, els, store };
}

// ---------- A: #dev=r7 lands in Haiku with a working tap-your-name list ----------
{
  const { ctx, read, els } = makeEnv('#dev=r7');
  const a = (cond, label) => say('R7 ' + label + ': ' + (cond ? 'ok' : 'FAIL'));
  a(read('currentRound') === 7, 'currentRound=7');
  a(read('currentScreen') === 'gameplay', 'screen=gameplay');
  a(read('availableWords.length') === 12, 'pool=12');
  a(read('wordAuthors["pizza"]') === 'Ana', 'authors seeded');
  a(read('teams.length') === 2 && read('teams[1].players[0]') === 'Cal', 'teams seeded');
  a(els['resume-banner'].classList.contains('hidden'), 'no resume banner shown');
  a(!els['haiku-list-area'].classList.contains('hidden'), 'list area visible on R7');

  els['show-list-btn']._onclick(); // toggleWordList
  const p = els['word-list-panel'];
  a(p.innerHTML.includes('data-author="Ana"') && p.innerHTML.includes('data-author="Cal"'),
    'list renders name buttons');
  vm.runInContext("listOpenAuthor = 'Ana'; renderWordList();", ctx);
  const section = p.innerHTML.split('list-words')[1] || '';
  a(p.innerHTML.includes('list-words') && section.includes('pizza'), 'tap Ana opens her words');
  a(!section.includes('surfboard') && !section.includes('kangaroo'), 'Ana view hides other words');

  // THE FIX: list must still be visible and usable AFTER Start Turn
  els['start-turn-btn']._onclick();
  a(!els['haiku-list-area'].classList.contains('hidden'), 'list survives Start Turn');
  a(!p.classList.contains('hidden'), 'open panel survives Start Turn');
  vm.runInContext("listOpenAuthor = 'Cal'; renderWordList();", ctx);
  a(p.innerHTML.split('list-words')[1].includes('surfboard'), 'mid-turn tap Cal opens his words');

  // A later real game save must not resurrect after a dev jump refresh
  a(read('typeof devJump') === 'function', 'devJump defined');
}

// ---------- B: #dev=r5 shows the sketch pad ----------
{
  const { read, els } = makeEnv('#dev=r5');
  const a = (cond, label) => say('R5 ' + label + ': ' + (cond ? 'ok' : 'FAIL'));
  a(read('currentRound') === 5, 'currentRound=5');
  els['start-turn-btn']._onclick(); // startTurn toggles pad for drawing round
  a(!els['sketch-pad'].classList.contains('hidden'), 'sketch pad shown on turn start');
}

// ---------- C: #dev=bonus and #dev=r8 map to round 8 ----------
{
  const { read } = makeEnv('#dev=bonus');
  say('bonus currentRound=8: ' + (read('currentRound') === 8 ? 'ok' : 'FAIL'));
  const r8 = makeEnv('#dev=r8');
  say('r8 currentRound=8: ' + (r8.read('currentRound') === 8 ? 'ok' : 'FAIL'));
}

// ---------- D: plain load without hash = untouched setup screen ----------
{
  const { read } = makeEnv('');
  const a = (cond, label) => say('plain ' + label + ': ' + (cond ? 'ok' : 'FAIL'));
  a(read('currentRound') === 1 && read('currentScreen') === 'setup', 'setup screen intact');
  a(read('teams.length') === 0, 'no phantom teams');
}
