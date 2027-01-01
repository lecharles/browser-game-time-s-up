// Regression sim #4: playtest-feedback features.
// A: Replay word-bank mode — pool never depletes, per-turn lock, full-minute turns
// B: Hide Word toggle + pad auto-clear + The List + author stats + named rounds on finals
// C: gameMode survives a refresh/resume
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

const SETUP = `
  team1NameInput.value = 'Devils';
  team2NameInput.value = 'Angels';
  playerNameInputs[0].value = 'Bea'; playerNameInputs[1].value = 'Cal';
  playerNameInputs[2].value = 'Dee'; playerNameInputs[3].value = 'Ale';
  startGameBtn._onclick();
  for (let p = 0; p < 4; p++) {
    wordInputs[0].value = 'w' + p + 'a'; wordInputs[1].value = 'w' + p + 'b'; wordInputs[2].value = 'w' + p + 'c';
    submitWordsBtn._onclick();
  }
`;

// ---------- A: Replay mode ----------
{
  const env = makeEnv();
  env.load(`
;(function(){
  const say = (m) => __emit(m);
  document.getElementById('mode-replay-btn')._onclick();
  say('mode selected: ' + gameMode);
  ${SETUP}

  // Turn 1: score the first word — pool must NOT shrink
  startTurnBtn._onclick();
  const w1 = currentWord;
  gotItBtn._onclick();
  say('replay got-it: pool stayed=' + (availableWords.length === 12) + ' scored word still in pool=' + availableWords.includes(w1) + ' score=' + teams[0].score);

  // Score every word this turn; showRandomWord should auto-end turn when
  // everything is locked, not crash or repeat
  let guard = 0;
  while (timesUpMessage.classList.contains('hidden') && guard++ < 50) gotItBtn._onclick();
  say('turn1 exhausted via lock (not depletion): pool=' + availableWords.length + ' guard=' + guard);

  // Turn 2: same words available again
  nextTurnBtn._onclick();
  startTurnBtn._onclick();
  const s2 = teams[1].score;
  gotItBtn._onclick();
  say('turn2 re-scores rotated words: gained=' + (teams[1].score === s2 + 1) + ' turnScored reset=' + (turnScored.size === 1));
})();
`);
}

// ---------- B: hide word, auto-clear, list, stats, named finals ----------
{
  const env = makeEnv();
  env.load(`
;(function(){
  const say = (m) => __emit(m);
  ${SETUP}

  let listChecked = false, statsChecked = false, hideChecked = false, clearChecked = false;
  let guard = 0;
  while (currentScreen !== 'final-results' && guard++ < 4000) {
    if (currentScreen === 'gameplay') {
      const timesUp = !timesUpMessage.classList.contains('hidden');
      const active = !wordDisplayContainer.classList.contains('hidden');
      const reveal = !authorReveal.classList.contains('hidden');

      if (timesUp) { nextTurnBtn._onclick(); continue; }
      if (reveal) { revealCorrectBtn._onclick(); continue; }
      if (!active) {
        // Draw round: hide-word toggle test
        if (currentRound === 5 && !hideChecked) {
          startTurnBtn._onclick();
          document.getElementById('hide-word-btn')._onclick();
          const hidden = wordCard.classList.contains('word-hidden') && hideWordBtn.textContent.includes('Show');
          document.getElementById('hide-word-btn')._onclick();
          const shown = !wordCard.classList.contains('word-hidden');
          say('hide-word toggle: hides=' + hidden + ' re-shows=' + shown);
          hideChecked = true;
          // auto-clear test: fake a stroke, then score
          sketchStrokes.push([{x:0,y:0},{x:1,y:1}]);
          gotItBtn._onclick();
          say('pad auto-cleared after Got It: strokes=' + sketchStrokes.length);
          clearChecked = true;
          continue;
        }
        // Haiku round: The List — tap-your-name accordion
        if (currentRound === 7 && !listChecked) {
          const visible = !document.getElementById('haiku-list-area').classList.contains('hidden');
          document.getElementById('show-list-btn')._onclick();
          const hasButtons = wordListPanel.innerHTML.includes('data-author="Bea"')
              && wordListPanel.innerHTML.includes('data-author="Cal"');
          const startCollapsed = !wordListPanel.innerHTML.includes('class="list-words"');
          listOpenAuthor = 'Bea';
          renderWordList();
          const opened = wordListPanel.innerHTML.includes('list-words');
          // Expanding one name must not expose another author's words
          const byA = {}; (allWords||[]).forEach(w => { byA[wordAuthors[w]] = byA[wordAuthors[w]]||[]; byA[wordAuthors[w]].push(w); });
          const calWord = (byA['Cal']||[])[0];
          const section = wordListPanel.innerHTML.split('list-words')[1] || '';
          const leaks = calWord ? section.includes(calWord) : false;
          say('the list: button visible on R7=' + visible + ' name buttons=' + hasButtons
              + ' start collapsed=' + startCollapsed + ' tap opens=' + opened + ' no leak=' + !leaks);
          listOpenAuthor = null;
          renderWordList();
          document.getElementById('show-list-btn')._onclick();
          listChecked = true;
        }
        startTurnBtn._onclick();
        continue;
      }
      gotItBtn._onclick();
    } else if (currentScreen === 'round-results') {
      if (currentRound === 7) {
        // Just finished round 6 -> stats shown? (currentRound incremented past 6)
      }
      if (completedRoundNumber.textContent === '6' && !statsChecked) {
        const s = document.getElementById('author-stats').innerHTML;
        say('R6 results author stats: ' + (s.includes('guessed by teams') ? 'shown -> ' + s.replace(/<[^>]+>/g, ' ').trim().slice(0, 90) : '*** MISSING ***'));
        statsChecked = true;
      }
      if (completedRoundNumber.textContent === '7') {
        document.getElementById('skip-bonus-btn')._onclick();
        continue;
      }
      nextRoundBtn._onclick();
    } else if (currentScreen === 'word-entry') { break; }
  }

  say('final: screen=' + currentScreen);
  say('named rounds on finals: ' + (finalScoresBreakdown.innerHTML.includes('Describe It') && finalScoresBreakdown.innerHTML.includes('Haiku Time')));
  say('authors identified report on finals: ' + finalScoresBreakdown.innerHTML.includes('authors identified'));
})();
`);
}

// ---------- C: mode survives refresh ----------
{
  const env = makeEnv();
  env.load(`
;(function(){
  const say = (m) => __emit(m);
  document.getElementById('mode-replay-btn')._onclick();
  ${SETUP}
  startTurnBtn._onclick();
  gotItBtn._onclick();
  nextTurnBtn._onclick();
  say('phase1 mode=' + gameMode);
})();
`);
  env.load(`
;(function(){
  const say = (m) => __emit(m);
  document.getElementById('resume-btn')._onclick();
  say('after resume: mode=' + gameMode + ' replayBtnSelected=' + document.getElementById('mode-replay-btn').classList.contains('mode-selected') + ' pool=' + availableWords.length);
})();
`);
}
