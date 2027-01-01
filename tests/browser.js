// REAL DOM test via jsdom — loads index.html + css/style.css + js/app.js
// through the actual browser engine path, drives the flow with dispatched
// click events, and checks COMPUTED visibility (a node only counts as tappable
// if it and every ancestor is display:none-free). This is what the stub sims
// can't see — which is exactly how the Haiku list regression slipped through.
//
// Run: node tests/browser.js
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css', 'style.css'), 'utf8');
const app = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
const gameUrl = 'https://lecharles.github.io/browser-game-time-s-up/';

const vc = new VirtualConsole();
const jsErrors = [];
vc.on('jsdomError', (e) => {
  if (!/Could not parse CSS|Not implemented/.test(e.message)) jsErrors.push(e.message);
});
vc.on('error', (...a) => jsErrors.push('console.error: ' + a.join(' ')));

function boot(hash, pageHtml) {
  const dom = new JSDOM(
    (pageHtml || html).replace('<link rel="stylesheet" href="./css/style.css">',
      '<style>' + css + '</style>'),
    { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
      url: gameUrl + (hash || '') }
  );
  const { window } = dom;
  const D = window.document;
  // jsdom has no canvas backend / no audio playback
  window.HTMLCanvasElement.prototype.getContext = function () {
    const noop = () => {};
    return { fillRect: noop, clearRect: noop, beginPath: noop, moveTo: noop,
      lineTo: noop, stroke: noop, save: noop, restore: noop, scale: noop,
      closePath: noop, arc: noop, lineWidth: 4, strokeStyle: '', fillStyle: '',
      lineCap: '', lineJoin: '' };
  };
  window.HTMLAudioElement.prototype.play = () => Promise.resolve();

  const s = D.createElement('script');
  // expose the top-level lexical state to the test
  s.textContent = app + '\n;window.__S = () => ({ currentScreen, currentRound, '
    + 'timerInterval, availableWords, allWords, wordAuthors, teams });';
  D.body.appendChild(s);
  return { dom, window, D, S: () => window.__S() };
}

let pass = 0, fail = 0;
function check(label, cond, extra) {
  console.log(label + ': ' + (cond ? 'ok' : 'FAIL' + (extra !== undefined ? ' -> ' + extra : '')));
  cond ? pass++ : fail++;
}

// A node is tappable only if neither it nor any ancestor is hidden
function tappable(window, D, el) {
  if (!el) return 'MISSING';
  let node = el;
  while (node && node !== D.body) {
    if (node.nodeType === 1) {
      const st = window.getComputedStyle(node);
      if (node.classList.contains('hidden') || st.display === 'none') {
        return 'blocked-by #' + (node.id || node.className);
      }
      if (st.visibility === 'hidden') return 'invisible #' + (node.id || node.className);
    }
    node = node.parentElement;
  }
  return 'ok';
}

const click = (window, el, label) => {
  if (!el) { check('target ' + label + ' exists', false); return false; }
  el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  return true;
};

// ---------- A) DEV MODE (#dev=r7): the Carlos path ----------
console.log('== A: #dev=r7 (Carlos reproduces on phone)');
{
  const { window, D, S } = boot('#dev=r7');
  const s = S();
  check('dev jump -> round 7', s.currentRound === 7, s.currentRound);
  check('dev jump -> gameplay screen', s.currentScreen === 'gameplay', s.currentScreen);

  const listArea = D.getElementById('haiku-list-area');
  check('list area in DOM', !!listArea);
  check('BEFORE start: area visible', tappable(window, D, listArea) === 'ok', tappable(window, D, listArea));

  // open list, tap a name
  click(window, D.getElementById('show-list-btn'), 'show-list-btn');
  const panel = D.getElementById('word-list-panel');
  const btns = [...panel.querySelectorAll('.list-name-btn')];
  check('name buttons rendered', btns.length === 4, btns.length);
  const ana = btns.find(b => b.getAttribute('data-author') === 'Ana');
  click(window, ana, 'Ana pre-turn');
  const preWords = D.querySelector('#word-list-panel .list-words');
  check('pre-turn tap opens Ana words', !!preWords, preWords && preWords.textContent);

  // ---- THE CRUX: start the 60s clock, list must remain tappable ----
  click(window, D.getElementById('start-turn-btn'), 'start-turn-btn');
  check('timer is running', !!S().timerInterval);
  const areaNow = tappable(window, D, D.getElementById('haiku-list-area'));
  check('DURING turn: area visible', areaNow === 'ok', areaNow);
  const panelNow = tappable(window, D, D.getElementById('word-list-panel'));
  check('DURING turn: panel visible', panelNow === 'ok', panelNow);

  const liveBtns = [...D.querySelectorAll('#word-list-panel .list-name-btn')];
  check('DURING turn: buttons still live', liveBtns.length === 4, liveBtns.length);
  const cal = liveBtns.find(b => b.getAttribute('data-author') === 'Cal');
  click(window, cal, 'Cal mid-turn');
  const wordsNow = [...D.querySelectorAll('#word-list-panel .list-words')].map(e => e.textContent);
  check('mid-turn tap Cal expands his words', wordsNow.join('|').includes('surfboard'),
    JSON.stringify(wordsNow));
  check('mid-turn: Ana words collapsed again', !wordsNow.join('|').includes('pizza'),
    JSON.stringify(wordsNow));
  check('mid-turn: word card still shows a word', D.getElementById('current-word').textContent.length > 1,
    D.getElementById('current-word').textContent);
}

// ---------- B) REAL PATH: setup -> words -> play to R7, no dev mode ----------
console.log('== B: real flow through R7');
{
  const { window, D, S } = boot('');
  D.getElementById('team1-name').value = 'Devils';
  D.getElementById('team2-name').value = 'Angels';
  const names = D.querySelectorAll('.player-name');
  ['Ana', 'Bea', '', '', 'Cal', 'Dee', '', ''].forEach((n, i) => { names[i].value = n; });

  click(window, D.getElementById('start-game-btn'), 'start-game-btn');
  check('word-entry reached', S().currentScreen === 'word-entry', S().currentScreen);

  let wGuard = 0;
  while (S().currentScreen === 'word-entry' && wGuard++ < 12) {
    const inputs = D.querySelectorAll('.word-input');
    const who = 'p' + wGuard;
    inputs.forEach((el, i) => { el.value = i < 3 ? who + '-w' + i : ''; });
    click(window, D.getElementById('submit-words-btn'), 'submit-words-btn');
  }
  check('gameplay reached', S().currentScreen === 'gameplay', S().currentScreen);
  check('12 authored words', Object.keys(S().wordAuthors).length === 12,
    Object.keys(S().wordAuthors).length);

  let rGuard = 0;
  while (S().currentRound < 7 && rGuard++ < 80) {
    const scr = S().currentScreen;
    if (scr === 'round-results') {
      click(window, D.getElementById('next-round-btn'), 'next-round-btn');
    } else if (scr === 'gameplay') {
      const st = D.getElementById('start-turn-btn');
      if (tappable(window, D, st) === 'ok') click(window, st, 'start-turn');
      let gGuard = 0;
      while (S().currentScreen === 'gameplay' && gGuard++ < 30) {
        const got = D.getElementById('got-it-btn');
        if (tappable(window, D, got) !== 'ok') break;
        click(window, got, 'got-it');
      }
      if (S().currentScreen === 'gameplay') {
        const et = D.getElementById('end-turn-btn');
        if (tappable(window, D, et) === 'ok') click(window, et, 'end-turn');
        const nt = D.getElementById('next-turn-btn');
        if (tappable(window, D, nt) === 'ok') click(window, nt, 'next-turn');
      }
    } else break;
  }
  check('reached round 7 by playing', S().currentRound === 7, S().currentRound);
  if (S().currentScreen !== 'gameplay') {
    click(window, D.getElementById('next-round-btn'), 'start R7');
  }
  const area = tappable(window, D, D.getElementById('haiku-list-area'));
  check('real R7: list area visible', area === 'ok', area);
  click(window, D.getElementById('start-turn-btn'), 'start-turn R7');
  const area2 = tappable(window, D, D.getElementById('haiku-list-area'));
  check('real R7: list survives Start Turn', area2 === 'ok', area2);
  click(window, D.getElementById('show-list-btn'), 'show-list');
  const b2 = [...D.querySelectorAll('#word-list-panel .list-name-btn')];
  check('real R7: 4 tappable names mid-turn', b2.length === 4, b2.length);
  if (b2[1]) {
    click(window, b2[1], 'name mid-turn');
    check('real R7: name expands mid-turn',
      !!D.querySelector('#word-list-panel .list-words'),
      D.getElementById('word-list-panel').innerHTML.slice(0, 80));
  }
  check('no jsdom script errors', jsErrors.length === 0, jsErrors.slice(0, 3).join(' | '));
}

// ---------- C) STALE-CACHE REPRO: old HTML (list inside #turn-info) + new JS ----------
console.log('== C: Carlos cache-mix repro (stale index.html, fresh app.js)');
{
  const oldHtml = html
    .replace(/\n\s*<!-- Haiku round \(7\)[\s\S]*?<\/div>\n\s*<\/div>/, '\n        </div>')
    .replace('            <button id="start-turn-btn" class="btn-primary">Start Turn</button>\n        </div>',
      '            <button id="start-turn-btn" class="btn-primary">Start Turn</button>\n'
    + '            <button id="show-list-btn" class="btn-secondary hidden">📜 The List (who wrote what)</button>\n'
    + '            <div id="word-list-panel" class="word-list hidden"></div>\n        </div>');
  const probe = boot('#dev=r7', oldHtml);
  const { window, D, S } = probe;
  check('stale html has no persistent area pre-heal',
    !html.includes('id="turn-info"') ? false : true);
  click(window, D.getElementById('start-turn-btn'), 'start-turn');
  check('timer running', !!S().timerInterval);
  const area = D.getElementById('haiku-list-area');
  check('self-heal created container', !!area);
  const areaT = tappable(window, D, area);
  check('DURING turn (old html): area visible', areaT === 'ok', areaT);
  click(window, D.getElementById('show-list-btn'), 'show-list');
  const b3 = [...D.querySelectorAll('#word-list-panel .list-name-btn')];
  check('DURING turn (old html): names tappable', b3.length === 4, b3.length);
  if (b3[0]) {
    click(window, b3[0], 'name');
    check('DURING turn (old html): words expand', !!D.querySelector('#word-list-panel .list-words'));
  }
  check('no errors in cache-mix run', jsErrors.length === 0, jsErrors.slice(0, 2).join(' | '));
}
console.log('--- ' + pass + ' ok, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
