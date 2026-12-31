// Headless regression sim #2:
// Scenario A: skip-only game (pool never exhausts) -> rounds end on turn
//   count, all-zero scores -> tie -> save cleared at finals.
// Scenario B: crash mid word-entry -> refresh -> banner -> resume shows the
//   right player prompt; then discard wipes the save.
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');

function makeEnv() {
  function makeEl(id) {
    const el = {
      id,
      attributes: {},
      setAttribute(k, v) { this.attributes[k] = v; },
      getAttribute(k) { return this.attributes[k] ?? null; },
      addEventListener(ev, fn) { this['_on' + ev] = fn; },
      textContent: '', innerHTML: '', value: '', style: {}, play() {},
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
  const playerInputs = [makeEl('p0'), makeEl('p1'), makeEl('p2'), makeEl('p3')];
  playerInputs[0].setAttribute('data-team', '1');
  playerInputs[1].setAttribute('data-team', '2');
  playerInputs[2].setAttribute('data-team', '1');
  playerInputs[3].setAttribute('data-team', '2');
  const wordInputs = [makeEl('w0'), makeEl('w1'), makeEl('w2'), makeEl('w3'), makeEl('w4')];
  const document = {
    getElementById: getEl,
    querySelectorAll: (sel) => sel === '.player-name' ? playerInputs : sel === '.word-input' ? wordInputs : [],
  };
  const store = new Map();
  const localStorageStub = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const load = (harness) => {
    const sandbox = {
      console: { log() {} },
      __emit: (s) => process.stdout.write(s + '\n'),
      document, localStorage: localStorageStub,
      setInterval: () => 1, clearInterval: () => {},
      Math, JSON, Set, Array, Object, String, Number, Boolean,
    };
    vm.createContext(sandbox);
    vm.runInContext(src + harness, sandbox);
  };
  return { load, els, playerInputs, wordInputs, store };
}

// ============ Scenario A: skip-only full game -> tie ============
{
  const env = makeEnv();
  env.load(`
;(function(){
  const say = (m) => __emit(m);
  team1NameInput.value = 'Devils';
  team2NameInput.value = 'Angels';
  playerNameInputs[0].value = 'Bea'; playerNameInputs[1].value = 'Cal';
  playerNameInputs[2].value = 'Dee'; playerNameInputs[3].value = 'Ale';
  startGameBtn._onclick();
  for (let p = 0; p < 4; p++) {
    wordInputs[0].value = 'w' + p + 'a'; wordInputs[1].value = 'w' + p + 'b'; wordInputs[2].value = 'w' + p + 'c';
    submitWordsBtn._onclick();
  }
  function playTurnSkipping() {
    startTurnBtn._onclick();
    skipBtn._onclick();
    skipBtn._onclick();
    endTurn();          // what the timer does when 60s elapse
    nextTurnBtn._onclick();
  }
  const firstTeamByRound = {};
  for (let r = 1; r <= 7; r++) {
    firstTeamByRound[r] = currentTurnDisplay.textContent;
    playTurnSkipping(); playTurnSkipping(); playTurnSkipping(); playTurnSkipping();
    if (currentScreen !== 'round-results') { say('*** BAD: round ' + r + ' ended on ' + currentScreen + ' ***'); break; }
    if (r < 7) nextRoundBtn._onclick();
  }
  say('A round1 first team=' + firstTeamByRound[1] + ' | round2 first team=' + firstTeamByRound[2] + ' (must alternate)');
  say('A after round7: screen=' + currentScreen + ' nextBtn="' + nextRoundBtn.textContent + '" skipBonusVisible=' + !document.getElementById('skip-bonus-btn').classList.contains('hidden'));
  document.getElementById('skip-bonus-btn')._onclick();
  say('A final: screen=' + currentScreen + ' winner=' + winnerAnnouncement.textContent + ' | ' + finalScoreSummary.textContent + ' rounds=' + teams[0].roundScores.length);
  say('A save cleared: ' + (localStorage.getItem('timesUpSave') ? 'NO' : 'yes'));
})();
`);
}

// ============ Scenario B: resume mid word-entry + discard ============
{
  const env = makeEnv();
  const part1 = `
;(function(){
  const say = (m) => __emit(m);
  team1NameInput.value = 'Devils';
  team2NameInput.value = 'Angels';
  playerNameInputs[0].value = 'Bea'; playerNameInputs[1].value = 'Cal';
  playerNameInputs[2].value = 'Dee'; playerNameInputs[3].value = 'Ale';
  startGameBtn._onclick();
  wordInputs[0].value = 'x0a'; wordInputs[1].value = 'x0b'; wordInputs[2].value = 'x0c';
  submitWordsBtn._onclick();
  wordInputs[0].value = 'x1a'; wordInputs[1].value = 'x1b'; wordInputs[2].value = 'x1c';
  submitWordsBtn._onclick();
  say('B phase1: mid-entry playerIndex=' + currentWordEntryPlayerIndex + ' saved=' + (localStorage.getItem('timesUpSave') ? 'yes' : 'NO'));
})();
`;
  env.load(part1);
  env.load(`
;(function(){
  const say = (m) => __emit(m);
  const banner = document.getElementById('resume-banner');
  say('B after refresh: bannerShown=' + !banner.classList.contains('hidden'));
  document.getElementById('resume-btn')._onclick();
  say('B resumed: screen=' + currentScreen + ' prompt=' + currentPlayerPrompt.textContent + ' progress=' + wordEntryProgress.textContent);
  // finish entry for remaining 2 players then verify game can start
  wordInputs[0].value = 'x2a'; wordInputs[1].value = 'x2b'; wordInputs[2].value = 'x2c';
  submitWordsBtn._onclick();
  wordInputs[0].value = 'x3a'; wordInputs[1].value = 'x3b'; wordInputs[2].value = 'x3c';
  submitWordsBtn._onclick();
  say('B game continues: screen=' + currentScreen + ' turn=' + currentTurnDisplay.textContent + ' pool=' + availableWords.length);
})();
`);
  // discard path
  env.load(`
;(function(){
  const say = (m) => __emit(m);
  const banner = document.getElementById('resume-banner');
  say('B2 reload banner: ' + !banner.classList.contains('hidden'));
  document.getElementById('discard-btn')._onclick();
  say('B2 discarded: bannerShown=' + !banner.classList.contains('hidden') + ' save=' + (localStorage.getItem('timesUpSave') ? 'still there' : 'gone') + ' screen=' + currentScreen);
})();
`);
}
