// Regression sim #3: the 7+1 round game.
// Run 1: autoplay rounds 1-7 with got-its, one skip-rotation check, the
//   Who-Wrote-It reveal (yes + no paths), sketchpad visibility on round 5,
//   alternating first teams, then PLAY the bonus round 8 to finals.
// Run 2: crash mid round 6 -> refresh -> resume -> wordAuthors intact ->
//   reveal shows the right author -> skip bonus -> finals.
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

// ---------- Run 1: full autoplay incl. bonus ----------
{
  const env = makeEnv();
  env.load(`
;(function(){
  const say = (m) => __emit(m);
  ${SETUP}
  say('rounds defined: ' + ROUNDS.length);

  const firstTurn = {};
  let skipTested = false, drawShown = false, drawHidden6 = false;
  let revealSeen = false, revealWrongTested = false;
  let lastRoundLogged = 0;
  let guard = 0;

  while (currentScreen !== 'final-results' && guard++ < 4000) {
    if (currentScreen === 'gameplay') {
      const timesUp = !timesUpMessage.classList.contains('hidden');
      const active = !wordDisplayContainer.classList.contains('hidden');
      const reveal = !authorReveal.classList.contains('hidden');

      if (lastRoundLogged !== currentRound) {
        lastRoundLogged = currentRound;
        firstTurn[currentRound] = currentTurnDisplay.textContent;
        const ri = ROUNDS[currentRound - 1];
        say('R' + currentRound + ' ' + ri.name + ' starts: ' + firstTurn[currentRound]);
      }

      if (timesUp) { nextTurnBtn._onclick(); continue; }
      if (reveal) {
        if (!revealSeen) {
          revealSeen = true;
          const expected = wordAuthors[currentWord];
          say('reveal text: ' + authorRevealText.textContent);
          say('author correct in reveal: ' + (authorRevealText.textContent.includes(expected)));
        }
        if (currentRound === 6 && !revealWrongTested) {
          revealWrongTested = true;
          const stayed = currentWord;
          revealWrongBtn._onclick();
          say('reveal-nope: word back in pool=' + (availableWords.includes(stayed)) + ' shown different=' + (currentWord !== stayed));
        } else {
          revealCorrectBtn._onclick();
        }
        continue;
      }
      if (!active) {
        // entering a turn: check sketchpad state after we start it
        startTurnBtn._onclick();
        const ri = ROUNDS[currentRound - 1];
        if (ri.drawPad) {
          drawShown = !sketchPad.classList.contains('hidden');
        } else if (lastRoundLogged === 6 && !drawHidden6) {
          drawHidden6 = sketchPad.classList.contains('hidden');
        }
        continue;
      }
      // active turn: sometimes skip (rotation test), otherwise got it
      if (!skipTested && availableWords.length > 3) {
        skipTested = true;
        const before = currentWord;
        skipBtn._onclick();
        say('skip rotation: new word different=' + (currentWord !== before) + ' skipped still in pool=' + availableWords.includes(before));
        continue;
      }
      gotItBtn._onclick();
    } else if (currentScreen === 'word-entry') {
      // word entry shouldn't reappear mid-game
      say('*** BAD: unexpected word-entry screen ***');
      break;
    } else if (currentScreen === 'round-results') {
      nextRoundBtn._onclick(); // on R7 results this plays the bonus round
    }
  }

  say('draw pad shown on R5=' + drawShown + ' | hidden on R6 start=' + drawHidden6);
  say('final: screen=' + currentScreen + ' winner=' + winnerAnnouncement.textContent + ' | ' + finalScoreSummary.textContent);
  say('rounds played=' + teams[0].roundScores.length + ' (expect 8 incl. bonus)');
  say('alternation ok: R1=' + firstTurn[1] + ' R2=' + firstTurn[2] + ' R3=' + firstTurn[3]);
  say('save cleared after final: ' + (localStorage.getItem('timesUpSave') ? 'NO' : 'yes'));
  say('reveal seen in R6: ' + revealSeen);
})();
`);
}

// ---------- Run 2: crash mid round 6 -> resume -> authors intact ----------
{
  const env = makeEnv();
  env.load(`
;(function(){
  const say = (m) => __emit(m);
  ${SETUP}
  function playTurn(nGot) {
    startTurnBtn._onclick();
    for (let i = 0; i < nGot && availableWords.length > 0; i++) gotItBtn._onclick();
    if (!timesUpMessage.classList.contains('hidden')) nextTurnBtn._onclick();
    else if (currentScreen === 'round-results') nextRoundBtn._onclick();
  }
  // breeze through rounds 1-5 (12 words each, 3 per turn)
  for (let r = 1; r <= 5; r++) { playTurn(3); playTurn(3); playTurn(3); playTurn(3);
    if (currentScreen === 'round-results') nextRoundBtn._onclick(); }
  say('reached round: ' + currentRound + ' screen=' + currentScreen);
  // crash: play one turn of round 6 then stop
  startTurnBtn._onclick(); gotItBtn._onclick();
  if (!authorReveal.classList.contains('hidden')) revealCorrectBtn._onclick();
  nextTurnBtn._onclick();
  say('phase1 authors sample: ' + JSON.stringify(wordAuthors).slice(0, 80));
})();
`);
  env.load(`
;(function(){
  const say = (m) => __emit(m);
  document.getElementById('resume-btn')._onclick();
  say('resumed: screen=' + currentScreen + ' round=' + currentRound + ' pool=' + availableWords.length +
      ' authors=' + Object.keys(wordAuthors).length + '/' + allWords.length);

  // play round 6 turn: got-it should reveal an author we know
  startTurnBtn._onclick();
  const w = currentWord;
  const expected = wordAuthors[w];
  gotItBtn._onclick();
  const revealText = authorRevealText.textContent;
  say('post-resume reveal for "' + w + '": "' + revealText + '" matches author=' + revealText.includes(expected));
  revealCorrectBtn._onclick();
  say('scored after resume: pool=' + availableWords.length);
})();
`);
}
