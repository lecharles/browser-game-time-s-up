// Headless regression sim for Time's Up: freeze fix + localStorage resume.
// Replays Carlos's scenario (2x2 teams, 3 words each, pool exhausted late in
// round 1), plus a mid-game refresh: reloads app.js in a fresh VM sharing the
// same DOM stub + localStorage, asserts the resume banner appears, resumes,
// and plays through to final results.
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');

// ---- persistent DOM stub (survives "refresh" like a real browser page) ----
function makeEl(id) {
  const el = {
    id,
    attributes: {},
    setAttribute(k, v) { this.attributes[k] = v; },
    getAttribute(k) { return this.attributes[k] ?? null; },
    addEventListener(ev, fn) { this['_on' + ev] = fn; },
    textContent: '',
    innerHTML: '',
    value: '',
    style: {},
    play() {},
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
function getEl(id) { if (!els[id]) els[id] = makeEl(id); return els[id]; }

const playerInputs = [makeEl('p0'), makeEl('p1'), makeEl('p2'), makeEl('p3')];
playerInputs[0].setAttribute('data-team', '1');
playerInputs[1].setAttribute('data-team', '2');
playerInputs[2].setAttribute('data-team', '1');
playerInputs[3].setAttribute('data-team', '2');
const wordInputs = [makeEl('w0'), makeEl('w1'), makeEl('w2'), makeEl('w3'), makeEl('w4')];

const document = {
  getElementById: getEl,
  querySelectorAll(sel) {
    if (sel === '.player-name') return playerInputs;
    if (sel === '.word-input') return wordInputs;
    return [];
  },
};

// ---- shared localStorage (survives "refresh") ----
const store = new Map();
const localStorageStub = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

function loadApp(harness) {
  const sandbox = {
    console: { log() {} },
    __emit: (s) => process.stdout.write(s + '\n'),
    document,
    localStorage: localStorageStub,
    setInterval: () => 1,
    clearInterval: () => {},
    Math, JSON, Set, Array, Object, String, Number, Boolean,
  };
  vm.createContext(sandbox);
  vm.runInContext(src + harness, sandbox);
}

// =================== PHASE 1: start game, play 2 turns ===================
loadApp(`
;(function(){
  const say = (m) => __emit(m);

  team1NameInput.value = 'Devils';
  team2NameInput.value = 'Angels';
  playerNameInputs[0].value = 'Bea';
  playerNameInputs[1].value = 'Cal';
  playerNameInputs[2].value = 'Dee';
  playerNameInputs[3].value = 'Ale';
  startGameBtn._onclick();

  for (let p = 0; p < 4; p++) {
    wordInputs[0].value = 'w' + p + 'a';
    wordInputs[1].value = 'w' + p + 'b';
    wordInputs[2].value = 'w' + p + 'c';
    submitWordsBtn._onclick();
  }
  say('phase1 setup ok: screen=' + currentScreen + ' words=' + allWords.length);

  function playTurn(nGot) {
    startTurnBtn._onclick();
    for (let i = 0; i < nGot && availableWords.length > 0; i++) gotItBtn._onclick();
    nextTurnBtn._onclick();
  }
  playTurn(4); // Bea (Devils)
  playTurn(5); // Cal (Angels)
  say('phase1 played 2 turns: pool=' + availableWords.length + ' saved=' + (localStorage.getItem(SAVE_KEY) ? 'yes' : 'NO'));
})();
`);

// =================== PHASE 2: "refresh" -> resume -> finish ==============
loadApp(`
;(function(){
  const say = (m) => __emit(m);

  const bannerHidden = document.getElementById('resume-banner').classList.contains('hidden');
  say('phase2 after refresh: bannerShown=' + (!bannerHidden));

  document.getElementById('resume-btn')._onclick();
  say('after resume: screen=' + currentScreen + ' turn=' + currentTurnDisplay.textContent +
      ' scores=' + team1ScoreDisplay.textContent + '-' + team2ScoreDisplay.textContent +
      ' pool=' + availableWords.length);

  function playTurn(nGot) {
    startTurnBtn._onclick();
    for (let i = 0; i < nGot && availableWords.length > 0; i++) gotItBtn._onclick();
    nextTurnBtn._onclick();
  }

  playTurn(3); // Dee: consumes last 3 words -> pool empty mid-round
  say('round1 end check: screen=' + currentScreen + ' (expect round-results; freeze bug = gameplay)');
  if (currentScreen === 'gameplay') say('*** STUCK: freeze bug still present ***');

  say('round-results: r1 ' + roundTeam1Score.textContent + '-' + roundTeam2Score.textContent + ' totals ' + totalTeam1Score.textContent + '-' + totalTeam2Score.textContent);
  nextRoundBtn._onclick();
  say('round 2: screen=' + currentScreen + ' pool=' + availableWords.length + ' scoreDisplays=' + team1ScoreDisplay.textContent + '-' + team2ScoreDisplay.textContent);
  playTurn(3); playTurn(3); playTurn(3); playTurn(3);
  say('final: screen=' + currentScreen + ' winner=' + winnerAnnouncement.textContent + ' | ' + finalScoreSummary.textContent);
  say('breakdown: ' + finalScoresBreakdown.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim());
  say('save cleared after final: ' + (localStorage.getItem('timesUpSave') ? 'NO' : 'yes'));

  // Play Again resets to setup with no stale banner state
  document.getElementById('play-again-btn')._onclick();
  say('play again: screen=' + currentScreen);
})();
`);
