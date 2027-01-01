console.log('app.js connected');

/*-------------------------------- Constants --------------------------------*/
// Timer duration in seconds
const TIMER_DURATION = 60; // temporaryly set to 12s for testing

// Team constraints
const MIN_TEAMS = 2;
const MAX_TEAMS = 2; // MVP: locked at 2 teams

// Player constraints
const MIN_PLAYERS_PER_TEAM = 2;
const MAX_PLAYERS_PER_TEAM = 4;

// Word constraints
const MIN_WORDS_PER_PLAYER = 3;
const MAX_WORDS_PER_PLAYER = 5;

// Word bank modes (setup choice)
// deplete: guessed words leave the pool — fast games, turns may end early
// replay:  guessed words rotate back to the pool — every turn gets its
//          full 60s; a word can only score once per turn to prevent farming
const MODE_DEPLETE = 'deplete';
const MODE_REPLAY = 'replay';

// Round definitions
// Optional flags per round:
//   drawPad:      show the on-screen sketch pad during the turn (drawing round)
//   revealAuthor: "Got It" reveals the word's author and asks for confirmation
//   optional:     bonus round — game may end before it (skip button on results)
const ROUNDS = [
    {
        number: 1,
        name: "Describe It",
        instructions: "Describe the word without saying it",
        icon: "💬"
    },
    {
        number: 2,
        name: "One Word",
        instructions: "Say only ONE keyword (not the word itself)",
        icon: "🔤"
    },
    {
        number: 3,
        name: "Charades",
        instructions: "Act it out in SILENCE — no sounds, no talking!",
        icon: "🤫"
    },
    {
        number: 4,
        name: "Sound It Out",
        instructions: "Make only SOUNDS (no words!) — hum, beep, animal noises…",
        icon: "🔊"
    },
    {
        number: 5,
        name: "Draw It",
        instructions: "Draw the word on the pad below — no letters! Use 🔄 Flip to face your team",
        icon: "🎨",
        drawPad: true
    },
    {
        number: 6,
        name: "Who Wrote It?",
        instructions: "You're the HOST! Read each word aloud and ask: WHO wrote this? First teammate to name the author wins it. \"Got It!\" reveals the author — confirm ✓, or Skip ✗",
        icon: "🕵️",
        revealAuthor: true
    },
    {
        number: 7,
        name: "Haiku Time",
        instructions: "FORK! First go around: tap 📜 the list, tap YOUR name, recall your words (+1 each you remember). Then clue as haiku, rhyme or lyrics!",
        icon: "🌸"
    },
    {
        number: 8,
        name: "Telepathic",
        instructions: "BONUS JOKE ROUND: mouth the word in total silence — team reads your lips! 🤣",
        icon: "🧠",
        optional: true
    }
];

// Screen states
const SCREENS = {
    SETUP: 'setup',
    WORD_ENTRY: 'word-entry',
    GAMEPLAY: 'gameplay',
    ROUND_RESULTS: 'round-results',
    FINAL_RESULTS: 'final-results'
};

console.log('Constants loaded:', { TIMER_DURATION, ROUNDS, SCREENS });

/*---------------------------- Variables (state) ----------------------------*/
/*
STATE VARIABLES
These track the current state of the game at any moment
*/

// Screen management - which screen is currently showing
let currentScreen;

// Team data - array of team objects
let teams;
/*
Structure: [
  { 
    name: "Team 1", 
    players: ["Alex", "Blake"], 
    score: 0, 
    roundScores: [] 
  },
  { 
    name: "Team 2", 
    players: ["Casey", "Dana"], 
    score: 0, 
    roundScores: [] 
  }
]
*/

// Word management
let allWords; // Master array of ALL submitted words (never modified)
let availableWords; // Words still in play for current round (modified during gameplay)
let wordAuthors; // Map of word -> name of the player who entered it (for "Who Wrote It?" round)

// Current game state
let currentRound; // 1 or 2 (which round we're in)
let currentTeamIndex; // 0 or 1 (which team's turn)
let currentPlayerIndex; // 0-3 (which player within that team)
let currentWord; // The word currently being described
let currentWordIndex; // Index of current word in availableWords array

// Timer state
let timerInterval; // Reference to setInterval for the countdown timer
let timeRemaining; // Seconds left in current turn (starts at 60)
let timerRunning; // Boolean - is timer currently active?

// Word entry tracking (for setup phase)
let currentWordEntryPlayerIndex; // Which player is currently entering words (0 to total players - 1)
let allPlayersList; // Flat array of all players from both teams for word entry phase

// Turn tracking for round completion
let totalTurnsInRound; // Total number of turns per round (equal to total players)
let turnsCompletedInRound; // How many turns have been completed so far

// Audio state
let isMuted = false; // Sound on/off state

// Word bank mode: 'deplete' (fast) or 'replay' (full minutes)
let gameMode = MODE_DEPLETE;

// Words already scored this turn (Replay mode: no farming same word twice in one turn)
let turnScored;

// Who Wrote It? round stats: { playerName: { total, correct } }
let authorStats;

console.log('State variables initialized');

/*------------------------ Cached Element References ------------------------*/
/*
CACHED ELEMENT REFERENCES
Store references to DOM elements so we can access them quickly
Instead of searching the DOM every time, we search once and save the result
*/

// Setup screen elements
const setupScreen = document.getElementById('setup-screen');
const team1NameInput = document.getElementById('team1-name');
const team2NameInput = document.getElementById('team2-name');
const playerNameInputs = document.querySelectorAll('.player-name');
const startGameBtn = document.getElementById('start-game-btn');
const setupError = document.getElementById('setup-error');

// Resume banner elements (localStorage session persistence)
const resumeBanner = document.getElementById('resume-banner');
const resumeBtn = document.getElementById('resume-btn');
const discardBtn = document.getElementById('discard-btn');

// Key used to persist the in-progress game on this device
const SAVE_KEY = 'timesUpSave';

// Word-bank mode selectors (setup screen)
const modeDepleteBtn = document.getElementById('mode-deplete-btn');
const modeReplayBtn = document.getElementById('mode-replay-btn');

// Verify elements were found
console.log('Setup screen elements cached:', {
    setupScreen,
    team1NameInput,
    team2NameInput,
    playerNameInputs,
    startGameBtn,
    setupError
});

// Word entry screen elements
const wordEntryScreen = document.getElementById('word-entry-screen');
const currentPlayerPrompt = document.getElementById('current-player-prompt');
const wordInputs = document.querySelectorAll('.word-input');
const submitWordsBtn = document.getElementById('submit-words-btn');
const wordEntryError = document.getElementById('word-entry-error');
const wordEntryProgress = document.getElementById('word-entry-progress');

// Verify word entry elements were found
console.log('Word entry screen elements cached:', {
    wordEntryScreen,
    currentPlayerPrompt,
    wordInputs,
    submitWordsBtn,
    wordEntryError,
    wordEntryProgress
});

// Gameplay screen elements
const gameplayScreen = document.getElementById('gameplay-screen');
const roundDisplay = document.getElementById('round-display');
const roundInstructions = document.getElementById('round-instructions');
const team1ScoreDisplay = document.getElementById('team1-score');
const team2ScoreDisplay = document.getElementById('team2-score');
const team1NameDisplay = document.getElementById('team1-name-display');
const team2NameDisplay = document.getElementById('team2-name-display');
const turnInfo = document.getElementById('turn-info');
const currentTurnDisplay = document.getElementById('current-turn-display');
const startTurnBtn = document.getElementById('start-turn-btn');
const wordDisplayContainer = document.getElementById('word-display-container');
const timerDisplay = document.getElementById('timer');
const currentWordDisplay = document.getElementById('current-word');
const gotItBtn = document.getElementById('got-it-btn');
const skipBtn = document.getElementById('skip-btn');
const wordsRemainingDisplay = document.getElementById('words-remaining');
const timesUpMessage = document.getElementById('times-up-message');
const nextTurnBtn = document.getElementById('next-turn-btn');
const endTurnBtn = document.getElementById('end-turn-btn');

// Author-reveal elements (Who Wrote It? round)
const authorReveal = document.getElementById('author-reveal');
const authorRevealText = document.getElementById('author-reveal-text');
const revealCorrectBtn = document.getElementById('reveal-correct-btn');
const revealWrongBtn = document.getElementById('reveal-wrong-btn');

// Sketch pad elements (Draw It round)
const sketchPad = document.getElementById('sketch-pad');
const sketchCanvas = document.getElementById('sketch-canvas');
const sketchUndoBtn = document.getElementById('sketch-undo-btn');
const sketchClearBtn = document.getElementById('sketch-clear-btn');
const hideWordBtn = document.getElementById('hide-word-btn');
const wordCard = document.getElementById('word-card');

// Word list panel (Haiku round recall ritual)
// Self-heal for stale cached index.html (pre-bc41c2b shipped the list INSIDE
// #turn-info, which Start Turn hides). If the persistent container is absent,
// build it at runtime so new JS + old HTML still works mid-turn.
let haikuListArea = document.getElementById('haiku-list-area');
const showListBtn = document.getElementById('show-list-btn');
const wordListPanel = document.getElementById('word-list-panel');
if (!haikuListArea && showListBtn && wordListPanel) {
    haikuListArea = document.createElement('div');
    haikuListArea.id = 'haiku-list-area';
    const turnInfo = document.getElementById('turn-info');
    if (turnInfo && turnInfo.parentNode) {
        turnInfo.parentNode.insertBefore(haikuListArea, turnInfo.nextSibling);
    } else {
        document.body.appendChild(haikuListArea);
    }
    haikuListArea.appendChild(showListBtn);
    haikuListArea.appendChild(wordListPanel);
    showListBtn.classList.remove('hidden');
}

// Who Wrote It? stats box (round results screen)
const authorStatsBox = document.getElementById('author-stats');

// Verify gameplay elements were found
console.log('Gameplay screen elements cached:', {
    gameplayScreen,
    roundDisplay,
    startTurnBtn,
    gotItBtn,
    skipBtn
});

// Round results screen elements
const roundResultsScreen = document.getElementById('round-results-screen');
const completedRoundNumber = document.getElementById('completed-round-number');
const roundTeam1Name = document.getElementById('round-team1-name');
const roundTeam2Name = document.getElementById('round-team2-name');
const roundTeam1Score = document.getElementById('round-team1-score');
const roundTeam2Score = document.getElementById('round-team2-score');
const totalTeam1Name = document.getElementById('total-team1-name');
const totalTeam2Name = document.getElementById('total-team2-name');
const totalTeam1Score = document.getElementById('total-team1-score');
const totalTeam2Score = document.getElementById('total-team2-score');
const nextRoundBtn = document.getElementById('next-round-btn');
const skipBonusBtn = document.getElementById('skip-bonus-btn');

console.log('Round results elements cached');

// Final results screen elements
const finalResultsScreen = document.getElementById('final-results-screen');
const winnerAnnouncement = document.getElementById('winner-announcement');
const finalScoreSummary = document.getElementById('final-score-summary');
const finalScoresBreakdown = document.getElementById('final-scores-breakdown');
const playAgainBtn = document.getElementById('play-again-btn');

console.log('Final results elements cached');

// Audio elements
const bellSound = document.getElementById('bell-sound');
const muteBtn = document.getElementById('mute-btn');

console.log('Audio elements cached:', { bellSound, muteBtn });

// Instructions elements
const toggleInstructionsBtn = document.getElementById('toggle-instructions');
const instructionsContent = document.getElementById('instructions-content');

console.log('Instructions elements cached:', { toggleInstructionsBtn, instructionsContent });

/*-------------------------------- Functions --------------------------------*/
/*
PERSISTENCE FUNCTIONS
Autosave the in-progress game to localStorage so a refresh or crash
on the shared device does not lose the game. No backend needed.
*/

function saveState() {
    // Only persist in-progress game states
    if (currentScreen !== SCREENS.WORD_ENTRY &&
        currentScreen !== SCREENS.GAMEPLAY &&
        currentScreen !== SCREENS.ROUND_RESULTS) {
        return;
    }

    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({
            currentScreen: currentScreen,
            teams: teams,
            allWords: allWords,
            availableWords: availableWords,
            currentRound: currentRound,
            currentTeamIndex: currentTeamIndex,
            currentPlayerIndex: currentPlayerIndex,
            turnsCompletedInRound: turnsCompletedInRound,
            totalTurnsInRound: totalTurnsInRound,
            currentWordEntryPlayerIndex: currentWordEntryPlayerIndex,
            allPlayersList: allPlayersList,
            wordAuthors: wordAuthors,
            gameMode: gameMode,
            authorStats: authorStats,
            isMuted: isMuted
        }));
        console.log('Game state saved');
    } catch (err) {
        console.log('Could not save game state:', err);
    }
}

function clearSave() {
    try {
        localStorage.removeItem(SAVE_KEY);
        console.log('Saved game cleared');
    } catch (err) {
        console.log('Could not clear save:', err);
    }
}

function hasSavedGame() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return false;

        const saved = JSON.parse(raw);
        // Sanity check shape before offering to resume
        return !!(saved &&
            Array.isArray(saved.teams) && saved.teams.length === 2 &&
            Array.isArray(saved.allWords) && saved.allWords.length > 0 &&
            Array.isArray(saved.allPlayersList));
    } catch (err) {
        return false;
    }
}

function showResumeBanner() {
    resumeBanner.classList.remove('hidden');
}

function hideResumeBanner() {
    resumeBanner.classList.add('hidden');
}

function resumeGame() {
    try {
        const saved = JSON.parse(localStorage.getItem(SAVE_KEY));

        teams = saved.teams;
        allWords = saved.allWords;
        availableWords = saved.availableWords || [...allWords];
        currentRound = saved.currentRound;
        currentTeamIndex = saved.currentTeamIndex || 0;
        currentPlayerIndex = saved.currentPlayerIndex || 0;
        turnsCompletedInRound = saved.turnsCompletedInRound || 0;
        totalTurnsInRound = saved.totalTurnsInRound || (teams[0].players.length + teams[1].players.length);
        currentWordEntryPlayerIndex = saved.currentWordEntryPlayerIndex || 0;
        allPlayersList = saved.allPlayersList;
        wordAuthors = saved.wordAuthors || {};
        gameMode = saved.gameMode || MODE_DEPLETE;
        authorStats = saved.authorStats || {};
        turnScored = new Set();
        if (gameMode === MODE_REPLAY) {
            modeReplayBtn.classList.add('mode-selected');
            modeDepleteBtn.classList.remove('mode-selected');
        } else {
            modeDepleteBtn.classList.add('mode-selected');
            modeReplayBtn.classList.remove('mode-selected');
        }
        isMuted = !!saved.isMuted;
        muteBtn.textContent = isMuted ? '🔇' : '🔊';

        // Timer never resumes mid-turn; the turn restarts from its Start Turn card
        stopTimer();
        timeRemaining = TIMER_DURATION;

        currentScreen = saved.currentScreen;
        hideResumeBanner();
        render();

        console.log('Game resumed. Screen:', currentScreen, 'Round:', currentRound);
    } catch (err) {
        console.log('Could not resume game:', err);
        clearSave();
        hideResumeBanner();
        init();
    }
}

/*
INIT FUNCTION
Initialize the game when page loads or when "Play Again" is clicked
Resets all state variables to starting values
Shows the setup screen
*/

function init() {
    console.log('Initializing game...');

    // Set initial screen
    currentScreen = SCREENS.SETUP;

    // Initialize empty game state
    teams = [];
    allWords = [];
    availableWords = [];
    wordAuthors = {};
    turnScored = new Set();
    authorStats = {};

    // Reset word-bank mode selector to default
    gameMode = MODE_DEPLETE;
    if (modeDepleteBtn && modeReplayBtn) {
        modeDepleteBtn.classList.add('mode-selected');
        modeReplayBtn.classList.remove('mode-selected');
    }

    // Hide turn-dependent UI (author reveal, sketch pad, word list, stats)
    authorReveal.classList.add('hidden');
    sketchPad.classList.add('hidden');
    sketchPad.classList.remove('flipped');
    skipBonusBtn.classList.add('hidden');
    wordListPanel.classList.add('hidden');
    haikuListArea.classList.add('hidden');
    showListBtn.classList.add('hidden');
    wordCard.classList.remove('word-hidden');
    authorStatsBox.innerHTML = '';

    // Reset game position
    currentRound = 1;
    currentTeamIndex = 0;
    currentPlayerIndex = 0;
    currentWord = '';
    currentWordIndex = -1;

    // Reset timer state
    timerInterval = null;
    timeRemaining = TIMER_DURATION;
    timerRunning = false;

    // Reset word entry tracking
    currentWordEntryPlayerIndex = 0;
    allPlayersList = [];

    // Clear any error messages
    setupError.textContent = '';
    wordEntryError.textContent = '';

    // Clear setup form inputs
    team1NameInput.value = '';
    team2NameInput.value = '';
    playerNameInputs.forEach(input => input.value = '');

    // Clear word entry inputs
    wordInputs.forEach(input => input.value = '');

    // Show setup screen
    render();

    console.log('Game initialized. Current screen:', currentScreen);
}

/*
RENDER FUNCTION
Master render function that shows the correct screen
Hides all screens, then shows only the current one
*/

function render() {
    console.log('Rendering screen:', currentScreen);

    // Hide all screens first
    setupScreen.classList.add('hidden');
    wordEntryScreen.classList.add('hidden');
    gameplayScreen.classList.add('hidden');
    roundResultsScreen.classList.add('hidden');
    finalResultsScreen.classList.add('hidden');

    // Show the appropriate screen based on currentScreen
    if (currentScreen === SCREENS.SETUP) {
        setupScreen.classList.remove('hidden');
    }
    else if (currentScreen === SCREENS.WORD_ENTRY) {
        wordEntryScreen.classList.remove('hidden');
        renderWordEntry(); // Show word entry for current player
    }
    else if (currentScreen === SCREENS.GAMEPLAY) {
        gameplayScreen.classList.remove('hidden');
        renderGameplay();
    }
    else if (currentScreen === SCREENS.ROUND_RESULTS) {
        roundResultsScreen.classList.remove('hidden');
        renderRoundResults();
    }
    else if (currentScreen === SCREENS.FINAL_RESULTS) {
        finalResultsScreen.classList.remove('hidden');
        renderFinalResults();
    }

    // Autosave whenever we land on an in-progress screen
    saveState();
}

/*
RENDER WORD ENTRY FUNCTION
Updates the word entry screen to show current player's prompt
Clears previous inputs and updates progress
*/

function renderWordEntry() {
    console.log('Rendering word entry for player:', currentWordEntryPlayerIndex);

    // Get current player info
    const currentPlayerInfo = allPlayersList[currentWordEntryPlayerIndex];
    const playerName = currentPlayerInfo.playerName;
    const teamIndex = currentPlayerInfo.teamIndex;
    const teamName = teams[teamIndex].name;

    // Update prompt to show current player
    currentPlayerPrompt.textContent = `${playerName} (${teamName}), enter ${MIN_WORDS_PER_PLAYER}-${MAX_WORDS_PER_PLAYER} words:`;

    // Clear all word inputs from previous player
    wordInputs.forEach(input => input.value = '');

    // Clear any error message
    wordEntryError.textContent = '';

    // Update progress indicator
    const totalPlayers = allPlayersList.length;
    wordEntryProgress.textContent = `Player ${currentWordEntryPlayerIndex + 1} of ${totalPlayers}`;

    // Persist word-entry progress (also called directly, outside render())
    saveState();

    console.log('Word entry rendered for:', playerName, 'from', teamName);
}

/*
VALIDATE WORDS FUNCTION
Checks if current player entered 3-5 words
Returns true if valid, false if not
Displays error message if validation fails
*/

function validateWords() {
    console.log('Validating words...');

    // Clear any previous error
    wordEntryError.textContent = '';

    // Collect all non-empty words
    const enteredWords = [];

    wordInputs.forEach(input => {
        const word = input.value.trim();
        if (word) {
            enteredWords.push(word);
        }
    });

    console.log('Words entered:', enteredWords);

    // Check minimum words
    if (enteredWords.length < MIN_WORDS_PER_PLAYER) {
        wordEntryError.textContent = `Please enter at least ${MIN_WORDS_PER_PLAYER} words`;
        console.log('Validation failed: Not enough words');
        return false;
    }

    // Check maximum words
    if (enteredWords.length > MAX_WORDS_PER_PLAYER) {
        wordEntryError.textContent = `Please enter no more than ${MAX_WORDS_PER_PLAYER} words`;
        console.log('Validation failed: Too many words');
        return false;
    }

    // Check for duplicate words (case-insensitive)
    const lowercaseWords = enteredWords.map(word => word.toLowerCase());
    const uniqueWords = new Set(lowercaseWords);

    if (uniqueWords.size !== enteredWords.length) {
        wordEntryError.textContent = 'Please enter unique words (no duplicates)';
        console.log('Validation failed: Duplicate words');
        return false;
    }

    console.log('Validation passed for words:', enteredWords);
    return true;
}

/*
HANDLE WORD SUBMIT FUNCTION
Called when "Submit Words" button is clicked
Validates words, adds them to allWords array
Moves to next player or starts game if all players done
*/

function handleWordSubmit() {
    console.log('Words submitted by player:', currentWordEntryPlayerIndex);

    // Validate words first
    if (!validateWords()) {
        console.log('Word validation failed, stopping');
        return; // Stop if validation fails
    }

    // If validation passed, collect the words
    const enteredWords = [];

    wordInputs.forEach(input => {
        const word = input.value.trim();
        if (word) {
            enteredWords.push(word);
        }
    });

    // Add these words to the master allWords array
    // Also remember WHO wrote each word (for the "Who Wrote It?" round)
    const submittingPlayer = allPlayersList[currentWordEntryPlayerIndex];
    enteredWords.forEach(word => {
        if (!wordAuthors[word]) {
            wordAuthors[word] = submittingPlayer.playerName;
        }
    });
    allWords.push(...enteredWords);

    console.log('Words added. Total words now:', allWords.length);
    console.log('All words so far:', allWords);

    // Move to next player
    currentWordEntryPlayerIndex++;

    // Check if all players have entered words
    if (currentWordEntryPlayerIndex >= allPlayersList.length) {
        // All players done! Time to start the game
        console.log('All players have entered words!');
        console.log('Final word pool:', allWords);

        // Shuffle the word pool
        shuffleArray(allWords);
        console.log('Words shuffled:', allWords);

        // Copy all words to availableWords for first round
        availableWords = [...allWords];

        // Transition to gameplay
        currentScreen = SCREENS.GAMEPLAY;
        
        // Start the first round
        startRound();
        
        console.log('Transitioning to gameplay');
    } else {
        // More players need to enter words
        console.log('Moving to next player:', currentWordEntryPlayerIndex);
        renderWordEntry(); // Show word entry for next player
    }
}

/*
SHUFFLE ARRAY FUNCTION
Used to randomize the word pool
*/

function shuffleArray(array) {
    console.log('Shuffling array...');

    // Start from the end and swap with random earlier position
    for (let i = array.length - 1; i > 0; i--) {
        // Pick random index from 0 to i
        const randomIndex = Math.floor(Math.random() * (i + 1));

        // Swap elements at i and randomIndex
        [array[i], array[randomIndex]] = [array[randomIndex], array[i]];
    }

    console.log('Array shuffled');
    return array;
}

/*
START ROUND FUNCTION
Initializes a new round
Resets availableWords to full pool
Updates round display
Shows whose turn it is
*/

function startRound() {
    console.log('Starting round:', currentRound);

    // Reset availableWords to full word pool for this round
    availableWords = [...allWords];
    console.log('Available words for round:', availableWords.length);

    // Reset turn tracking to start of round
    // Fairness: alternate which team goes first each round, so when the
    // shared pool runs dry the trailing team isn't always the one that
    // loses its last turns.
    currentTeamIndex = (currentRound % 2 === 0) ? 1 : 0;
    currentPlayerIndex = 0;

    // Reset turn-dependent UI for the new round
    authorReveal.classList.add('hidden');
    sketchPad.classList.add('hidden');
    sketchPad.classList.remove('flipped');
    wordListPanel.classList.add('hidden');
    haikuListArea.classList.add('hidden');
    listOpenAuthor = null;
    wordCard.classList.remove('word-hidden');

    // Fresh author stats whenever the Who Wrote It? round begins
    if (currentRound === 6) {
        authorStats = {};
    }

    // Calculate total turns for this round
    // Each player from each team goes once = team1 players + team2 players
    totalTurnsInRound = teams[0].players.length + teams[1].players.length;
    turnsCompletedInRound = 0;

    console.log('Total turns in round:', totalTurnsInRound);

    // Update current screen and render
    // Ensure we're on gameplay screen
    currentScreen = SCREENS.GAMEPLAY;
    render();

    console.log('Round started. First turn:', teams[currentTeamIndex].players[currentPlayerIndex]);
}

/*
RENDER GAMEPLAY FUNCTION
Updates the gameplay screen with current game state
Shows round info, scores, whose turn it is
*/

function renderGameplay() {
    console.log('Rendering gameplay screen');

    // Update round display
    const currentRoundInfo = ROUNDS[currentRound - 1]; // Arrays are 0-indexed
    roundDisplay.textContent = `Round ${currentRoundInfo.number}: ${currentRoundInfo.name} ${currentRoundInfo.icon}`;
    roundInstructions.textContent = currentRoundInfo.instructions;

    // Update team names and scores
    team1NameDisplay.textContent = teams[0].name;
    team2NameDisplay.textContent = teams[1].name;
    team1ScoreDisplay.textContent = teams[0].score;
    team2ScoreDisplay.textContent = teams[1].score;

    // Update whose turn it is
    const currentTeam = teams[currentTeamIndex];
    const currentPlayer = currentTeam.players[currentPlayerIndex];
    currentTurnDisplay.textContent = `${currentPlayer} (${currentTeam.name})'s turn`;

    // Show turn info, hide word display and time's up message
    turnInfo.classList.remove('hidden');
    wordDisplayContainer.classList.add('hidden');
    timesUpMessage.classList.add('hidden');

    // Haiku round (7): offer the word-list recall ritual — the whole area
    // stays visible through the turn (players tap their name mid-clock)
    if (currentRound === 7) {
        haikuListArea.classList.remove('hidden');
    } else {
        haikuListArea.classList.add('hidden');
        wordListPanel.classList.add('hidden');
    }

    // Persist the new turn pointer (renderGameplay is also called directly,
    // outside render(), right after the turn advances)
    saveState();

    console.log('Gameplay rendered. Current player:', currentPlayer);
}

/*
START TURN FUNCTION
Called when player clicks "Start Turn" button
Starts the 60-second timer
Shows the first word
Enables action buttons
*/

function startTurn() {
    console.log('Starting turn for:', teams[currentTeamIndex].players[currentPlayerIndex]);

    // Guard: only start turns from the gameplay screen
    if (currentScreen !== SCREENS.GAMEPLAY) {
        console.log('Ignoring start turn outside gameplay');
        return;
    }

    // Check if there are words available
    if (availableWords.length === 0) {
        console.log('No words left! Ending round...');
        endRound();
        return;
    }

    // Reset timer
    timeRemaining = TIMER_DURATION;
    timerRunning = true;

    // Fresh turn: in Replay mode, words scored in previous turns can score again
    if (!turnScored) turnScored = new Set();
    turnScored.clear();

    // Word visible again (drawing round hide-toggle resets each turn)
    wordCard.classList.remove('word-hidden');
    if (hideWordBtn) hideWordBtn.textContent = '🙈 Hide Word';

    // Start countdown
    startTimer();

    // Show first word
    showRandomWord();

    // Hide turn info, show word display
    turnInfo.classList.add('hidden');
    wordDisplayContainer.classList.remove('hidden');
    timesUpMessage.classList.add('hidden');

    // Reset per-turn UI: author reveal always hidden; sketch pad only
    // for rounds that draw
    authorReveal.classList.add('hidden');
    const roundInfo = ROUNDS[currentRound - 1];
    if (roundInfo && roundInfo.drawPad) {
        sketchPad.classList.remove('hidden');
        sketchPad.classList.remove('flipped');
        sketchClear();
    } else {
        sketchPad.classList.add('hidden');
    }

    console.log('Turn started. Timer running.');
}

/*
START TIMER FUNCTION
Starts the countdown timer using setInterval
Updates display every second
Calls endTurn when time reaches 0
*/

function startTimer() {
    console.log('Timer started at', TIMER_DURATION, 'seconds');

    // Update display immediately
    updateTimerDisplay();

    // Set up interval to count down every second
    timerInterval = setInterval(() => {
        // Decrease time remaining
        timeRemaining--;

        // Update display
        updateTimerDisplay();

        // Check if time is up
        if (timeRemaining <= 0) {
            console.log('Time is up!');
            endTurn();
        }
    }, 1000); // Run every 1000ms = 1 second
}

/*
UPDATE TIMER DISPLAY FUNCTION
Formats time remaining as MM:SS and updates display
*/

function updateTimerDisplay() {
    // Convert seconds to MM:SS format
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;

    // Add leading zero to seconds if needed (e.g., 1:05 not 1:5)
    const formattedTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    timerDisplay.textContent = formattedTime;

    // Change color when time is running low
    if (timeRemaining <= 10) {
        timerDisplay.style.color = 'red';
    } else {
        timerDisplay.style.color = 'black';
    }
}

/*
STOP TIMER FUNCTION
Stops the countdown timer
*/

function stopTimer() {
    console.log('Timer stopped');

    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    timerRunning = false;
}

/*
SHOW RANDOM WORD FUNCTION
Picks a random word from availableWords
Displays it on screen
Updates words remaining count
*/

function showRandomWord() {
    console.log('Showing random word. Available words:', availableWords.length);

    // Check if any words left
    if (availableWords.length === 0) {
        console.log('No words left to show!');
        currentWordDisplay.textContent = 'NO MORE WORDS!';
        wordsRemainingDisplay.textContent = 'Words left: 0';
        // Could auto-end turn here
        return;
    }

    // Replay mode: prefer words not already scored this turn.
    // If every remaining word was already scored, this turn has nothing
    // left to earn — end it (the minute is honestly spent).
    let pool = availableWords;
    if (gameMode === MODE_REPLAY && turnScored && turnScored.size > 0) {
        pool = availableWords.filter(word => !turnScored.has(word));
        if (pool.length === 0) {
            console.log('All pool words scored this turn already. Ending turn.');
            endTurn();
            return;
        }
    }

    // Pick random index within the eligible pool
    const pickIndex = Math.floor(Math.random() * pool.length);
    currentWord = pool[pickIndex];
    currentWordIndex = availableWords.indexOf(currentWord);

    // Display the word (uppercase for emphasis)
    currentWordDisplay.textContent = currentWord.toUpperCase();

    // Update words remaining
    if (gameMode === MODE_REPLAY) {
        wordsRemainingDisplay.textContent = `Pool: ${availableWords.length} ♻️ (${pool.length} fresh this turn)`;
    } else {
        wordsRemainingDisplay.textContent = `Words left: ${availableWords.length}`;
    }

    console.log('Showing word:', currentWord, 'at index:', currentWordIndex);
}

/*
END TURN FUNCTION
Called when timer reaches 0
Stops timer, shows "Time's Up" message
Prepares for next turn
*/

function endTurn() {
    console.log('Ending turn');

    // Stop the timer
    stopTimer();

    // Play bell sound - ADD THIS LINE!
    if (!isMuted) bellSound.play();

    // Hide word display, show time's up message
    wordDisplayContainer.classList.add('hidden');
    timesUpMessage.classList.remove('hidden');

    // Stow turn-dependent UI
    authorReveal.classList.add('hidden');
    sketchPad.classList.add('hidden');

    // Persist the "between turns" state
    saveState();

    console.log('Turn ended. Waiting for next turn button click.');
}

/*
HANDLE MUTE TOGGLE FUNCTION
Toggles sound on/off when mute button is clicked
*/
function handleMuteToggle() {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';
    console.log('Sound', isMuted ? 'muted' : 'unmuted');
}

/*
TOGGLE INSTRUCTIONS FUNCTION
Shows/hides the instructions section when button is clicked
*/
function toggleInstructions() {
    const isExpanded = toggleInstructionsBtn.getAttribute('aria-expanded') === 'true';

    if (isExpanded) {
        // Collapse instructions
        toggleInstructionsBtn.setAttribute('aria-expanded', 'false');
        instructionsContent.classList.remove('show');
        instructionsContent.classList.add('hidden');
    } else {
        // Expand instructions
        toggleInstructionsBtn.setAttribute('aria-expanded', 'true');
        instructionsContent.classList.remove('hidden');
        instructionsContent.classList.add('show');
    }

    console.log('Instructions toggled. Expanded:', !isExpanded);
}

/*
RENDER ROUND RESULTS FUNCTION
Shows the scores for the completed round
Shows cumulative totals
*/

function renderRoundResults() {
    console.log('Rendering round results');
    console.log('Team 0 roundScores array:', teams[0].roundScores);
    console.log('Team 1 roundScores array:', teams[1].roundScores);

    // Show which round just completed (currentRound was already incremented)
    completedRoundNumber.textContent = currentRound - 1;

    // Show team names
    roundTeam1Name.textContent = teams[0].name;
    roundTeam2Name.textContent = teams[1].name;
    totalTeam1Name.textContent = teams[0].name;
    totalTeam2Name.textContent = teams[1].name;

    // Show round scores (last scores in roundScores array)
    const lastRoundIndex = teams[0].roundScores.length - 1;
    const team1RoundScore = teams[0].roundScores[lastRoundIndex];
    const team2RoundScore = teams[1].roundScores[lastRoundIndex];

    console.log('Last round index:', lastRoundIndex);
    console.log('Team 1 round score:', team1RoundScore);
    console.log('Team 2 round score:', team2RoundScore);

    roundTeam1Score.textContent = team1RoundScore;
    roundTeam2Score.textContent = team2RoundScore;

    // Calculate and show total scores
    const team1Total = teams[0].roundScores.reduce((sum, score) => sum + score, 0);
    const team2Total = teams[1].roundScores.reduce((sum, score) => sum + score, 0);

    console.log('Team 1 TOTAL calculated:', team1Total);
    console.log('Team 2 TOTAL calculated:', team2Total);
    console.log('Updating element totalTeam1Score to:', team1Total);
    console.log('Updating element totalTeam2Score to:', team2Total);

    totalTeam1Score.textContent = team1Total;
    totalTeam2Score.textContent = team2Total;

    console.log('Round results rendered. Round', currentRound - 1);
    console.log('Verify - totalTeam1Score.textContent is now:', totalTeam1Score.textContent);
    console.log('Verify - totalTeam2Score.textContent is now:', totalTeam2Score.textContent);

    // If the NEXT round is the optional bonus, offer a skip-to-finals button
    const nextRoundInfo = ROUNDS[currentRound - 1]; // currentRound was incremented
    if (nextRoundInfo && nextRoundInfo.optional) {
        nextRoundBtn.textContent = 'Play Bonus Round 🧠 (optional)';
        skipBonusBtn.classList.remove('hidden');
    } else {
        nextRoundBtn.textContent = 'Start Next Round ▶️';
        skipBonusBtn.classList.add('hidden');
    }

    // Who Wrote It? round (6) just finished: show per-player guess stats
    if (currentRound - 1 === 6) {
        renderAuthorStats(authorStatsBox);
    } else {
        authorStatsBox.innerHTML = '';
    }
}

/*
HANDLE NEXT ROUND FUNCTION
Called when "Start Next Round" button is clicked
Resets scores and starts the next round
*/

function handleNextRound() {
    console.log('Starting next round:', currentRound);

    // Reset scores for next round (keep roundScores)
    teams[0].score = 0;
    teams[1].score = 0;

    // Start the next round
    startRound();
}

/*
CALCULATE WINNER FUNCTION
Determines which team won based on total scores
Returns object with winner info
*/

function calculateWinner() {
    console.log('Calculating winner...');

    // Calculate total scores for each team
    const team1Total = teams[0].roundScores.reduce((sum, score) => sum + score, 0);
    const team2Total = teams[1].roundScores.reduce((sum, score) => sum + score, 0);

    console.log('Total scores:', teams[0].name, team1Total, 'vs', teams[1].name, team2Total);

    // Determine winner
    let winnerName;
    let isTie = false;

    if (team1Total > team2Total) {
        winnerName = teams[0].name;
    } else if (team2Total > team1Total) {
        winnerName = teams[1].name;
    } else {
        isTie = true;
        winnerName = 'Tie';
    }

    console.log('Winner:', winnerName);

    return {
        winnerName: winnerName,
        isTie: isTie,
        team1Total: team1Total,
        team2Total: team2Total
    };
}

/*
RENDER FINAL RESULTS FUNCTION
Shows final winner announcement and round-by-round breakdown
*/

function renderFinalResults() {
    console.log('Rendering final results');

    // Calculate winner
    const result = calculateWinner();

    // Display winner announcement
    if (result.isTie) {
        winnerAnnouncement.textContent = "It's a Tie! 🤝";
        finalScoreSummary.textContent = `Final Score: ${result.team1Total} - ${result.team2Total}`;
    } else {
        winnerAnnouncement.textContent = `${result.winnerName} Wins! 🎉`;
        finalScoreSummary.textContent = `Final Score: ${result.team1Total} - ${result.team2Total}`;
    }

    // Build round-by-round breakdown
    let breakdownHTML = '<table style="width: 100%; text-align: center;">';
    breakdownHTML += '<tr><th>Round</th><th>' + teams[0].name + '</th><th>' + teams[1].name + '</th></tr>';

    // Add row for each round (with the round's name and icon)
    for (let i = 0; i < teams[0].roundScores.length; i++) {
        const roundInfo = ROUNDS[i];
        const label = roundInfo
            ? `Round ${i + 1}: ${roundInfo.name} ${roundInfo.icon}`
            : 'Round ' + (i + 1);
        breakdownHTML += '<tr>';
        breakdownHTML += '<td style="text-align: left;">' + label + '</td>';
        breakdownHTML += '<td>' + teams[0].roundScores[i] + '</td>';
        breakdownHTML += '<td>' + teams[1].roundScores[i] + '</td>';
        breakdownHTML += '</tr>';
    }

    // Add total row
    breakdownHTML += '<tr style="font-weight: bold; border-top: 2px solid black;">';
    breakdownHTML += '<td>Total</td>';
    breakdownHTML += '<td>' + result.team1Total + '</td>';
    breakdownHTML += '<td>' + result.team2Total + '</td>';
    breakdownHTML += '</tr>';

    breakdownHTML += '</table>';

    finalScoresBreakdown.innerHTML = breakdownHTML;

    // Who Wrote It? recap on the finals dashboard
    if (authorStats && Object.keys(authorStats).length > 0) {
        let statsHTML = '<h3 style="margin-top: 16px;">🕵️ Who Wrote It? — authors identified</h3>';
        Object.keys(authorStats).forEach(name => {
            const s = authorStats[name];
            statsHTML += `<p>${name}'s words guessed by teams: <strong>${s.correct} / ${s.total}</strong></p>`;
        });
        finalScoresBreakdown.innerHTML += statsHTML;
    }

    console.log('Final results rendered');
}

/*
HANDLE GOT IT FUNCTION
Called when "Got It!" button is clicked
Standard rounds: team guessed the word -> +1, remove word, next word
"Who Wrote It?" round: first press reveals the author, then the team
confirms whether their guessed name was right
*/

function handleGotIt() {
    const roundInfo = ROUNDS[currentRound - 1];

    // In reveal rounds: first "Got It" press shows the author
    if (roundInfo && roundInfo.revealAuthor && authorReveal.classList.contains('hidden')) {
        const author = wordAuthors[currentWord] || 'Unknown';
        authorRevealText.textContent = `"${currentWord}" was written by ${author} — did anyone on your team name them?`;
        authorReveal.classList.remove('hidden');
        console.log('Author revealed:', author, 'for word:', currentWord);
        return;
    }

    scoreCurrentWord();
}

/*
SCORE CURRENT WORD FUNCTION
A confirmed correct guess: +1 point, remove word from pool, advance
*/

function scoreCurrentWord() {
    console.log('Got It! Word scored:', currentWord);

    authorReveal.classList.add('hidden');

    // Who Wrote It? round: credit the author's stat line
    const roundInfo = ROUNDS[currentRound - 1];
    if (roundInfo && roundInfo.revealAuthor) {
        recordAuthorResult(true);
    }

    // Add point to current team
    teams[currentTeamIndex].score++;
    console.log(`${teams[currentTeamIndex].name} score is now:`, teams[currentTeamIndex].score);

    // Update score display
    updateScores();

    // Drawing round: the moment a word resolves, wipe the pad for the
    // next artist — no manual clearing needed
    if (roundInfo && roundInfo.drawPad) {
        sketchClear();
    }

    if (gameMode === MODE_REPLAY) {
        // Replay mode: word rotates to the back of the pool and can score
        // again on a LATER turn, but not twice in this same turn.
        turnScored.add(currentWord);
        const scoredWord = availableWords.splice(currentWordIndex, 1)[0];
        availableWords.push(scoredWord);
    } else {
        // Depleting mode: word leaves the pool for the rest of the round
        availableWords.splice(currentWordIndex, 1);
    }
    console.log('Word scored. Pool now:', availableWords.length);

    // Persist score + pool change immediately
    saveState();

    // Check if any words left
    if (availableWords.length === 0) {
        console.log('No more words! Ending turn...');
        endTurn();
        return;
    }

    // Show next word
    showRandomWord();
}

/*
HANDLE AUTHOR REVEAL ANSWERS (Who Wrote It? round)
*/

function handleRevealWrong() {
    console.log('Team did not name the author. Word stays in pool.');
    recordAuthorResult(false);
    authorReveal.classList.add('hidden');
    rotateSkippedWord();
    showNextWordAvoidingSkipped();
}

/*
AUTHOR STATS (Who Wrote It? round)
Tracks, per word-author, how often the guessing team correctly named
them. Shown on the round-6 results and on the final dashboard.
*/

function recordAuthorResult(correct) {
    const author = wordAuthors[currentWord];
    if (!author) return;
    if (!authorStats) authorStats = {};
    if (!authorStats[author]) authorStats[author] = { total: 0, correct: 0 };
    authorStats[author].total++;
    if (correct) authorStats[author].correct++;
    console.log('Author stat:', author, authorStats[author]);
}

function renderAuthorStats(box) {
    let html = '';
    Object.keys(authorStats || {}).forEach(name => {
        const s = authorStats[name];
        html += `<p>🕵️ <strong>${name}</strong>'s words guessed by teams: ${s.correct} / ${s.total}</p>`;
    });
    box.innerHTML = html;
}

/*
WORD LIST PANEL (Haiku round fork-of-road ritual)
Reveals every word with its author so players can go around, recall
the words they submitted (+1 each they remember), and then compose
their verses from that list.
*/

/*
HAIKU "THE LIST" — tap-your-name accordion (playtest Dec 31 redesign)
One long dump of everybody's words was unusable on a shared phone during
the go-around. New flow: the panel shows one big button per player.
Tap your name → YOUR words expand large; tap again (or another name) to
switch. Each person recalls their words aloud (+1 each remembered),
then the pitcher taps their name again for their verse clues.
*/

let listOpenAuthor = null;

function toggleWordList() {
    if (!wordListPanel.classList.contains('hidden')) {
        wordListPanel.classList.add('hidden');
        listOpenAuthor = null;
        return;
    }
    listOpenAuthor = null;
    renderWordList();
    wordListPanel.classList.remove('hidden');
}

function renderWordList() {
    // Group words by author, preserving team order (team1 players, then team2)
    const byAuthor = {};
    (allWords || []).forEach(word => {
        const author = wordAuthors[word] || 'Unknown';
        if (!byAuthor[author]) byAuthor[author] = [];
        byAuthor[author].push(word);
    });

    const orderedAuthors = [];
    if (teams) {
        teams.forEach(team => {
            (team.players || []).forEach(name => {
                if (byAuthor[name] && orderedAuthors.indexOf(name) === -1) {
                    orderedAuthors.push(name);
                }
            });
        });
    }
    Object.keys(byAuthor).forEach(a => {
        if (orderedAuthors.indexOf(a) === -1) orderedAuthors.push(a);
    });

    let html = '<h3>📜 Tap your name — recall YOUR words aloud (+1 each you remember!)</h3>';
    orderedAuthors.forEach(author => {
        const open = listOpenAuthor === author;
        html += `<button class="list-name-btn${open ? ' open' : ''}" data-author="${author}">👉 ${author} <span class="list-count">${byAuthor[author].length} words</span></button>`;
        if (open) {
            html += `<div class="list-words">${byAuthor[author].map(w => `<span class="list-word">${w}</span>`).join('')}</div>`;
        }
    });
    wordListPanel.innerHTML = html;

    const btns = wordListPanel.querySelectorAll
        ? wordListPanel.querySelectorAll('.list-name-btn') : [];
    btns.forEach(btn => {
        btn.addEventListener('click', function () {
            const author = this.getAttribute('data-author');
            listOpenAuthor = (listOpenAuthor === author) ? null : author;
            renderWordList();
        });
    });
}

/*
UPDATE SCORES FUNCTION
Updates the score displays for both teams
*/

function updateScores() {
    team1ScoreDisplay.textContent = teams[0].score;
    team2ScoreDisplay.textContent = teams[1].score;

    console.log('Scores updated:', teams[0].name, teams[0].score, 'vs', teams[1].name, teams[1].score);
}

/*
HANDLE SKIP FUNCTION
Called when "Skip" button is clicked
Means the team couldn't guess the word
- Word stays in availableWords pool (not removed)
- Shows next word
- No points awarded
*/

function handleSkip() {
    console.log('Skip! Word skipped:', currentWord);
    console.log('Word stays in pool for later');

    // If an author reveal is open, "Nope ✗" is the right button — ignore
    if (!authorReveal.classList.contains('hidden')) {
        handleRevealWrong();
        return;
    }

    // Check if any words left to show
    if (availableWords.length === 0) {
        console.log('No more words! Ending turn...');
        endTurn();
        return;
    }

    // Drawing round: wipe the canvas for the next word too
    const roundInfo = ROUNDS[currentRound - 1];
    if (roundInfo && roundInfo.drawPad) {
        sketchClear();
        wordCard.classList.remove('word-hidden');
        if (hideWordBtn) hideWordBtn.textContent = '🙈 Hide Word';
    }

    // Rotate the skipped word to the END of the pool and show a
    // different word (previously the same word could immediately come
    // back up, which looked like a broken Skip button)
    rotateSkippedWord();
    showNextWordAvoidingSkipped();
}

/*
SKIP ROTATION HELPERS
rotateSkippedWord: move the current word to the back of the pool
showNextWordAvoidingSkipped: show any word except the just-skipped one
when other options exist; when it's the ONLY word left, tell the team
*/

function rotateSkippedWord() {
    if (availableWords.length === 0) return;
    const skipped = availableWords.splice(currentWordIndex, 1)[0];
    availableWords.push(skipped);
    saveState();
}

function showNextWordAvoidingSkipped() {
    const n = availableWords.length;
    if (n === 0) {
        endTurn();
        return;
    }

    // Pick a random index that is NOT the last position (the skipped word),
    // unless it's the only word left
    const pick = n > 1 ? Math.floor(Math.random() * (n - 1)) : 0;
    currentWord = availableWords[pick];
    currentWordIndex = pick;
    currentWordDisplay.textContent = currentWord.toUpperCase();

    if (n > 1) {
        wordsRemainingDisplay.textContent = `Words left: ${n}`;
    } else {
        wordsRemainingDisplay.textContent =
            'Last word! Skip can\'t pass it — guess it, or End Turn 🏁';
    }
}

/*
MOVE TO NEXT PLAYER FUNCTION
Switches to the next player's turn
Alternates between teams
*/

function moveToNextPlayer() {
    console.log('Moving to next player...');
    console.log('Current:', teams[currentTeamIndex].name, teams[currentTeamIndex].players[currentPlayerIndex]);

    // Switch to the other team
    currentTeamIndex = currentTeamIndex === 0 ? 1 : 0;

    // Advance the player index only when we wrap back to the team that
    // STARTED this round (rounds alternate starting team for fairness)
    const startingTeam = (currentRound % 2 === 0) ? 1 : 0;
    if (currentTeamIndex === startingTeam) {
        currentPlayerIndex++;
    }

    console.log('Next player:', teams[currentTeamIndex].name, teams[currentTeamIndex].players[currentPlayerIndex]);
}

/*
HANDLE NEXT TURN FUNCTION
Called when "Next Turn" button is clicked after time's up
Moves to next player and checks if round is over
*/

function handleNextTurn() {
    console.log('Next turn button clicked');

    // Increment turns completed
    turnsCompletedInRound++;
    console.log('Turns completed:', turnsCompletedInRound, 'of', totalTurnsInRound);

    // Check if round is complete: all players have gone, OR the shared
    // word pool has run dry (words are only removed on "Got It", so a
    // round can exhaust before every player has taken a turn).
    if (turnsCompletedInRound >= totalTurnsInRound || availableWords.length === 0) {
        console.log('Round complete!');
        endRound();
        return;
    }

    // Move to next player
    moveToNextPlayer();

    // Re-render gameplay for next player's turn
    renderGameplay();

    console.log('Ready for next turn');
}

/*
END ROUND FUNCTION
Called when all players have completed their turns
Saves round scores and transitions to next round or final results
*/

function endRound() {
    console.log('Ending round:', currentRound);

    // Save scores for this round
    teams[0].roundScores.push(teams[0].score);
    teams[1].roundScores.push(teams[1].score);

    console.log('Round scores saved:');
    console.log(teams[0].name, 'scored', teams[0].score, 'in round', currentRound);
    console.log(teams[1].name, 'scored', teams[1].score, 'in round', currentRound);

    // Check if more rounds to play
    if (currentRound < ROUNDS.length) {
        console.log('More rounds to play. Will show results then move to round', currentRound + 1);

        // Move to next round number NOW (before showing results)
        currentRound++;

        // Show round results screen
        currentScreen = SCREENS.ROUND_RESULTS;
        render();

    } else {
        console.log('All rounds complete! Showing final results.');

        // Game over — drop the autosave
        clearSave();

        // All rounds done - show final results
        currentScreen = SCREENS.FINAL_RESULTS;
        render();
    }
}

/*
VALIDATE SETUP FUNCTION
Checks if setup form is filled out correctly
Returns true if valid, false if not
Displays error message if validation fails
*/

function validateSetup() {
    console.log('Validating setup...');

    // Clear any previous error message
    setupError.textContent = '';

    // Check team names
    const team1Name = team1NameInput.value.trim();
    const team2Name = team2NameInput.value.trim();

    if (!team1Name || !team2Name) {
        setupError.textContent = 'Please enter names for both teams';
        console.log('Validation failed: Missing team name(s)');
        return false;
    }

    // Collect player names for each team
    const team1Players = [];
    const team2Players = [];

    playerNameInputs.forEach(input => {
        const playerName = input.value.trim();
        const teamNum = input.getAttribute('data-team');

        // Only add non-empty player names
        if (playerName) {
            if (teamNum === '1') {
                team1Players.push(playerName);
            } else if (teamNum === '2') {
                team2Players.push(playerName);
            }
        }
    });

    // Check each team has minimum players (2)
    if (team1Players.length < MIN_PLAYERS_PER_TEAM) {
        setupError.textContent = `Team 1 needs at least ${MIN_PLAYERS_PER_TEAM} players`;
        console.log('Validation failed: Team 1 needs more players');
        return false;
    }

    if (team2Players.length < MIN_PLAYERS_PER_TEAM) {
        setupError.textContent = `Team 2 needs at least ${MIN_PLAYERS_PER_TEAM} players`;
        console.log('Validation failed: Team 2 needs more players');
        return false;
    }

    // Check teams have equal number of players
    if (team1Players.length !== team2Players.length) {
        setupError.textContent = 'Both teams must have the same number of players';
        console.log('Validation failed: Unequal team sizes');
        return false;
    }

    console.log('Validation passed', { team1Name, team2Name, team1Players, team2Players });

    // If we get here -> validation passed
    return true;
}

/*
HANDLE SETUP SUBMIT FUNCTION
Called when "Start Game" button is clicked
Validates form, creates team objects, transitions to word entry
*/

function handleSetupSubmit() {
    console.log('Setup submitted');

    // Validate form first
    if (!validateSetup()) {
        console.log('Setup validation failed, stopping');
        return; // Stop if validation fails
    }

    // If validation passed, collect the data
    const team1Name = team1NameInput.value.trim();
    const team2Name = team2NameInput.value.trim();

    // Collect player names for each team
    const team1Players = [];
    const team2Players = [];

    playerNameInputs.forEach(input => {
        const playerName = input.value.trim();
        const teamNum = input.getAttribute('data-team');

        if (playerName) {
            if (teamNum === '1') {
                team1Players.push(playerName);
            } else if (teamNum === '2') {
                team2Players.push(playerName);
            }
        }
    });

    // Create team objects
    teams = [
        {
            name: team1Name,
            players: team1Players,
            score: 0,
            roundScores: []
        },
        {
            name: team2Name,
            players: team2Players,
            score: 0,
            roundScores: []
        }
    ];

    console.log('Teams created:', teams);

    // Create flat list of all players for word entry phase
    // We'll alternate between teams when collecting words
    allPlayersList = [];
    const maxPlayers = Math.max(team1Players.length, team2Players.length);

    for (let i = 0; i < maxPlayers; i++) {
        if (i < teams[0].players.length) {
            allPlayersList.push({ teamIndex: 0, playerName: teams[0].players[i] });
        }
        if (i < teams[1].players.length) {
            allPlayersList.push({ teamIndex: 1, playerName: teams[1].players[i] });
        }
    }

    console.log('All players list for word entry:', allPlayersList);

    // Reset word entry tracking
    currentWordEntryPlayerIndex = 0;

    // Transition to word entry screen
    currentScreen = SCREENS.WORD_ENTRY;
    render();

    // NOTE: We'll add word entry screen and its functions next
    console.log('Transitioning to word entry screen');
}

/*
SKETCH PAD (Draw It round)
Simple finger-drawing canvas. Undo clears the last stroke, Clear resets,
Flip rotates the canvas 180 degrees so the drawer can turn the phone to
their team without the picture changing orientation for them.
*/

let sketchStrokes = []; // array of strokes; each stroke is an array of {x, y} points
let sketchCtx = null;
let sketchDrawing = false;

function sketchReady() {
    // Works only in a real browser (canvas + 2d context)
    return !!(sketchCanvas && typeof sketchCanvas.getContext === 'function');
}

function sketchSetup() {
    if (!sketchReady()) return;

    const rect = sketchCanvas.getBoundingClientRect();
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const cssWidth = rect.width || 320;
    const cssHeight = 240;

    // Size the backing store to device pixels for crisp lines
    sketchCanvas.width = Math.round(cssWidth * dpr);
    sketchCanvas.height = Math.round(cssHeight * dpr);

    sketchCtx = sketchCanvas.getContext('2d');
    if (sketchCtx) {
        sketchCtx.lineWidth = 4 * dpr;
        sketchCtx.lineCap = 'round';
        sketchCtx.lineJoin = 'round';
        sketchCtx.strokeStyle = '#1f2937';
        sketchCtx.fillStyle = '#ffffff';
        sketchCtx.fillRect(0, 0, sketchCanvas.width, sketchCanvas.height);
    }
}

function sketchPointFromEvent(e) {
    const rect = sketchCanvas.getBoundingClientRect();
    const sx = sketchCanvas.width / (rect.width || 1);
    const sy = sketchCanvas.height / (rect.height || 1);
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
}

function sketchDrawSegment(from, to) {
    if (!sketchCtx) return;
    sketchCtx.beginPath();
    sketchCtx.moveTo(from.x, from.y);
    sketchCtx.lineTo(to.x, to.y);
    sketchCtx.stroke();
}

function sketchRedraw() {
    if (!sketchCtx) return;
    sketchCtx.fillStyle = '#ffffff';
    sketchCtx.fillRect(0, 0, sketchCanvas.width, sketchCanvas.height);
    sketchStrokes.forEach(stroke => {
        for (let i = 1; i < stroke.length; i++) {
            sketchDrawSegment(stroke[i - 1], stroke[i]);
        }
    });
}

function sketchUndo() {
    sketchStrokes.pop();
    sketchRedraw();
}

function sketchClear() {
    sketchStrokes = [];
    sketchSetup();
}

function sketchPointerDown(e) {
    if (!sketchCtx || availableWords === undefined) return;
    if (e.pointerType === 'touch') return; // touch path handles fingers
    sketchDrawing = true;
    const point = sketchPointFromEvent(e);
    sketchStrokes.push([point]);
    if (e.preventDefault) e.preventDefault();
}

function sketchPointerMove(e) {
    if (e.pointerType === 'touch') return;
    if (!sketchDrawing) return;
    const stroke = sketchStrokes[sketchStrokes.length - 1];
    if (!stroke) return;
    const point = sketchPointFromEvent(e);
    sketchDrawSegment(stroke[stroke.length - 1], point);
    stroke.push(point);
    if (e.preventDefault) e.preventDefault();
}

function sketchPointerUp(e) {
    if (e && e.pointerType === 'touch') return;
    sketchDrawing = false;
}

/*
Touch drawing path (iPhones/iPads): drawing straight from touch events and
canceling their default guarantees BOTH ink on the canvas AND zero page
scroll mid-stroke — pointer+preventDefault interplay is flaky on iOS.
*/
function sketchTouchStart(e) {
    if (!sketchCtx || availableWords === undefined) return;
    sketchDrawing = true;
    const point = sketchPointFromEvent(e.touches[0]);
    sketchStrokes.push([point]);
    if (e.cancelable) e.preventDefault();
}

function sketchTouchMove(e) {
    if (e.cancelable) e.preventDefault(); // hard scroll/zoom block, always
    if (!sketchDrawing) return;
    const stroke = sketchStrokes[sketchStrokes.length - 1];
    if (!stroke) return;
    const point = sketchPointFromEvent(e.touches[0]);
    sketchDrawSegment(stroke[stroke.length - 1], point);
    stroke.push(point);
}

function sketchTouchEnd(e) {
    if (e && e.cancelable) e.preventDefault();
    sketchDrawing = false;
}

/*
HANDLE END TURN (manual time's up)
Lets the host end a turn without waiting for the 60s timer, e.g. when
only un-guessable words are left in the pool.
*/

function handleEndTurn() {
    if (currentScreen !== SCREENS.GAMEPLAY || !timerRunning) {
        console.log('Ignoring End Turn outside an active turn');
        return;
    }
    console.log('Host ended the turn manually');
    endTurn();
}

/*
HANDLE SKIP BONUS
On the round-7 results screen: jump straight to final results and leave
the Telepathic bonus round unplayed.
*/

function handleSkipBonus() {
    console.log('Bonus round skipped. Showing final results.');
    clearSave();
    currentScreen = SCREENS.FINAL_RESULTS;
    render();
}

// Call init when page loads
init();

/*
DEV MODE — #dev=rN jumps straight into round N (1-7, r8 or "bonus" for the
Telepathic round) with a seeded 2-team / 2-player-per-team game and authored
word pool. For Carlos + Hermes testing only; regular players never use the
hash, so normal resume behavior is untouched. Refreshing the same URL re-seeds
a fresh session for that round.

  https://lecharles.github.io/browser-game-time-s-up/#dev=r7
*/
function devJump(roundNum) {
    const devils = ['Ana', 'Bea'];
    const angels = ['Cal', 'Dee'];
    teams = [
        { name: 'Devils', players: devils, score: 0, roundScores: [] },
        { name: 'Angels', players: angels, score: 0, roundScores: [] }
    ];
    allPlayersList = [];
    devils.forEach(n => allPlayersList.push({ teamIndex: 0, playerName: n }));
    angels.forEach(n => allPlayersList.push({ teamIndex: 1, playerName: n }));

    // Distinct, memorable words so R6 attribution and the R7 tap-your-name
    // list actually exercise the code we just changed.
    const wordsByAuthor = {
        'Ana': ['pizza', 'volcano', 'tuba'],
        'Bea': ['kangaroo', 'lighthouse', 'pyramid'],
        'Cal': ['surfboard', 'tsunami', 'booger'],
        'Dee': ['pinata', 'grandma', 'black hole']
    };
    allWords = [];
    wordAuthors = {};
    Object.keys(wordsByAuthor).forEach(author => {
        wordsByAuthor[author].forEach(word => {
            allWords.push(word);
            wordAuthors[word] = author;
        });
    });

    availableWords = [...allWords];
    authorStats = {};
    turnScored = new Set();
    gameMode = MODE_DEPLETE;
    currentRound = roundNum;

    clearSave();          // a dev seed must never collide with a real party
    hideResumeBanner();
    startRound();
    console.log('DEV JUMP: dropped into round', roundNum, 'pool:', availableWords.length);
}

const devHash = (typeof location !== 'undefined' && location.hash) ? location.hash : '';
const devMatch = devHash.match(/dev=(?:r(\d+)|bonus)/i);
if (devMatch) {
    const n = devMatch[1] ? parseInt(devMatch[1], 10) : 8;
    if (n >= 1 && n <= ROUNDS.length) {
        devJump(n);
    }
} else if (hasSavedGame()) {
    showResumeBanner();
    console.log('Saved game found. Resume banner shown.');
}

/*----------------------------- Event Listeners -----------------------------*/
/*
SETUP SCREEN EVENT LISTENERS
*/

// Start Game button - validates and submits setup
startGameBtn.addEventListener('click', handleSetupSubmit);

console.log('Event listeners conected');

/*
WORD ENTRY SCREEN EVENT LISTENERS
*/

// Submit Words button - validates and submits words
submitWordsBtn.addEventListener('click', handleWordSubmit);

/*
GAMEPLAY SCREEN EVENT LISTENERS
*/

// Start Turn button - begins the timer and shows words
startTurnBtn.addEventListener('click', startTurn);

// Got It button - correct guess, add point and remove word
gotItBtn.addEventListener('click', handleGotIt);

// Skip button - word not guessed, show next word but keep in pool
skipBtn.addEventListener('click', handleSkip);

// Next Turn button - move to next player after time's up
nextTurnBtn.addEventListener('click', handleNextTurn);

// Next Round button - starts next round from results screen
nextRoundBtn.addEventListener('click', handleNextRound);

// Skip Bonus button - jump from round-7 results straight to finals
skipBonusBtn.addEventListener('click', handleSkipBonus);

// End Turn button - manual time's up without waiting for the timer
endTurnBtn.addEventListener('click', handleEndTurn);

// Author reveal answers (Who Wrote It? round)
revealCorrectBtn.addEventListener('click', scoreCurrentWord);
revealWrongBtn.addEventListener('click', handleRevealWrong);

// Sketch pad controls (Draw It round)
sketchUndoBtn.addEventListener('click', sketchUndo);
sketchClearBtn.addEventListener('click', sketchClear);

// Hide Word toggle (Draw It round): hides the word card so the whole
// screen can face the guessing team while the artist keeps drawing live
hideWordBtn.addEventListener('click', function () {
    if (wordCard.classList.contains('word-hidden')) {
        wordCard.classList.remove('word-hidden');
        hideWordBtn.textContent = '🙈 Hide Word';
    } else {
        wordCard.classList.add('word-hidden');
        hideWordBtn.textContent = '👀 Show Word';
    }
});

// Word list panel (Haiku round recall ritual)
showListBtn.addEventListener('click', toggleWordList);

// Word-bank mode selector (setup screen)
modeDepleteBtn.addEventListener('click', function () {
    gameMode = MODE_DEPLETE;
    modeDepleteBtn.classList.add('mode-selected');
    modeReplayBtn.classList.remove('mode-selected');
});
modeReplayBtn.addEventListener('click', function () {
    gameMode = MODE_REPLAY;
    modeReplayBtn.classList.add('mode-selected');
    modeDepleteBtn.classList.remove('mode-selected');
});

if (sketchReady()) {
    sketchCanvas.addEventListener('pointerdown', sketchPointerDown);
    sketchCanvas.addEventListener('pointermove', sketchPointerMove);
    sketchCanvas.addEventListener('pointerup', sketchPointerUp);
    sketchCanvas.addEventListener('pointerleave', sketchPointerUp);
    sketchCanvas.addEventListener('pointercancel', sketchPointerUp);
    // iOS Safari: draw straight from touch events and cancel their defaults.
    // This gives ink on the canvas AND zero page scroll/rubber-band mid-stroke.
    // (A touch-only guard on top of pointer events blanked the canvas for the
    // Dec 31 evening test — pointer handlers now skip pointerType 'touch'.)
    sketchCanvas.addEventListener('touchstart', sketchTouchStart, { passive: false });
    sketchCanvas.addEventListener('touchmove', sketchTouchMove, { passive: false });
    sketchCanvas.addEventListener('touchend', sketchTouchEnd, { passive: false });
    sketchCanvas.addEventListener('touchcancel', sketchTouchEnd, { passive: false });
}

// Play Again button - resets game to setup screen
playAgainBtn.addEventListener('click', init);

// Resume button - restore autosaved in-progress game
resumeBtn.addEventListener('click', resumeGame);

// Discard button - clear autosave and start fresh
discardBtn.addEventListener('click', () => {
    clearSave();
    hideResumeBanner();
});

// Mute button - toggles sound on/off
muteBtn.addEventListener('click', handleMuteToggle);

console.log('Audio event listener connected');

// Instructions toggle button - shows/hides instructions
toggleInstructionsBtn.addEventListener('click', toggleInstructions);

console.log('Instructions toggle listener connected');