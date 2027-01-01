# ⏰ Time's Up! - Browser Word Guessing Game

![Time's Up Gameplay](img/browser-game-time-s-up-1.png)

A fast-paced, team-based word-guessing party game where players race against a 60-second timer to help their teammates guess as many words as possible across two challenging rounds!

**[🎮 Play Now!](https://lecharles.github.io/browser-game-time-s-up/)**

---

## 🎯 Game Overview

| Game Info | Details |
|-----------|---------|
| **Players** | 4-8 players (2 teams of 2-4) |
| **Duration** | 30-60 minutes |
| **Rounds** | 7 themed rounds + optional bonus, same word pool each time |
| **Turn Length** | 60 seconds per turn |
| **Word Bank** | 🎞️ Depleting (fast) or ♻️ Replay (full-minute turns, words rotate) |
| **Difficulty** | Easy to learn, challenging to master |

---

## 💡 Why I Built This

During the 2025 holidays, I played the traditional version of this game with friends and family. It was incredibly fun and brought everyone together, but the physical setup had issues:

- ❌ Writing words on paper scraps (they got lost)
- ❌ Managing a physical "hat" to draw from
- ❌ Inconsistent timing with different phone timers
- ❌ Manual score tracking (error-prone)
- ❌ Confusing turn order and round transitions

**This browser-based version solves all those problems:**

- ✅ Digital word collection (no lost scraps!)
- ✅ Consistent 60-second timer with audio alert
- ✅ Automatic score tracking
- ✅ Clear turn order management
- ✅ Round-specific rule displays
- ✅ Works on any device - just pass it around!

> **One Device, Many Players:** No app downloads, no accounts—just open the link and start playing!

---

## 🎮 How to Play

### Setup Phase (5 minutes)

#### Step 1: Form Teams
1. Gather 4-8 players total
2. Split into **2 equal teams** (2-4 players per team)
3. Enter creative team names
4. Add all player names for each team

#### Step 2: Submit Words
Each player contributes **3-5 words** to the shared pool:
- **People:** "Beyoncé", "Albert Einstein"
- **Places:** "Eiffel Tower", "Grand Canyon"
- **Things:** "Skateboard", "Pizza"
- **Concepts:** "Happiness", "Democracy"

**Tip:** Mix easy and challenging words for the best gameplay experience!

---

### Gameplay Phase

The game consists of **7 rounds** (plus an optional 🧠 bonus round) using the **same word pool** every round — memory and inside jokes are half the fun:

| Round | Description Rules | Icon |
|-------|------------------|------|
| **Round 1: Describe It** | Use any words to describe (except the word itself!) | 💬 |
| **Round 2: One Word** | Give only ONE single-word clue | 🔤 |
| **Round 3: Charades** | Act it out in total silence — no sounds! | 🤫 |
| **Round 4: Sound It Out** | Sounds only (hum, beep, animal noises…) — no words! | 🔊 |
| **Round 5: Draw It** | Draw live on the on-screen pad — 🙈 Hide Word so the screen can face your team | 🎨 |
| **Round 6: Who Wrote It?** | Pitcher hosts: reads the word, asks "who wrote this?" — first teammate to name the author calls it; "Got It!" reveals to confirm ✓/✗ | 🕵️ |
| **Round 7: Haiku Time** | FORK: go around and recall YOUR words (+1 each), then clue as haiku, rhyme or lyrics | 🌸 |
| **Bonus: Telepathic** | Optional joke round — mouth the word silently, team reads lips | 🧠 |

The team that goes **first alternates each round** for fairness.

#### How Each Turn Works

![Active Turn Screenshot](img/browser-game-time-s-up-1.png)

1. **Click "Start Turn"** - The 60-second timer begins
2. **Random word appears** on screen
3. **Describe the word** following the current round's rules
4. **Teammates guess** - shout out answers!
5. **Click "Got It!"** when correct → +1 point, word removed, new word appears
6. **Click "Skip"** if stuck → word rotates to the back of the pool, a *different* word appears
7. **Click "End Turn 🏁"** any time to stop early without waiting for the timer
8. **Repeat** until the timer hits 0:00 or the pool runs out
9. **"TIME'S UP!"** → Pass device to next team

![Time's Up Screenshot](img/browser-game-time-s-up-2.png)

#### Scoring
- ✅ **Correct guess:** +1 point, word removed from pool
- ⏭️ **Skip:** No points, word rotates to the back of the pool (you'll see it later)
- 🕵️ **Round 6 twist:** "Got It!" first reveals the author; confirm with "Yes! +1 ✓" or "Nope ✗"
- 🎵 **Audio alert:** Bell rings when time's up (can be muted)

---

### Round Breakdown

#### Round 1: Describe It 💬
**Rules:** Describe using any words (just don't say the target word!)

**Example:**
- **Word:** "Volcano"
- **Good clue:** "A mountain that erupts with hot lava and ash!"
- **Bad clue:** "Vol—" ❌ (contains the word)

**Strategy:** Get through as many words as possible! Remembering them helps in Round 2.

---

#### Round 2: One Word 🔤
**Rules:** Give only ONE single-word clue (not the word itself)

**Example:**
- **Word:** "Volcano"
- **Good clue:** "Lava!"
- **Bad clue:** "Exploding mountain" ❌ (too many words)

**Strategy:** Think of the most distinctive keyword. Players will remember words from Round 1!

---

#### Round 3: Charades 🤫
Act it out with gestures only — total silence. Great for verbs and movies.

#### Round 4: Sound It Out 🔊
No words, no gestures — sounds only. Hum the song, make the animal noise, rev the engine.

#### Round 5: Draw It 🎨
Sketch live on the on-screen pad (no letters or numbers!). Paper works too. Tap 🙈 Hide Word to blank the word so the whole screen can face your team while you keep drawing — the team sees the drawing appear live. The pad auto-clears the instant you hit Got It or Skip, so the next word is ready with zero fiddling. The page locks sideways wiggle so drawing doesn't drag the layout.

#### Round 6: Who Wrote It? 🕵️
The simplification that actually works live: the pitcher (whoever holds the phone) HOSTS. Read each word aloud and ask "WHO wrote this?" — own teammates race to name the author, first to call it wins the shout. Tap "Got It!" to reveal the author: "Yes! +1 ✓" if someone named them, "Skip ✗" if nobody did (word rotates, try again). Attribution can be credited to the guessing team as a whole — or track who called it first if the pitcher is keeping score. After this round, each player sees how often their words were recognized. Sneaky clue: weird word choices have fingerprints.

#### Round 7: Haiku Time 🌸
The FORK OF THE ROAD: first, go around the table — each player recalls the words THEY submitted (+1 for each you remember!). Tap 📜 The List: it opens as a roster of name buttons — each player taps THEIR name and only their words expand big. No hunting through a wall of text on one shared phone. Then describe each word as a mini poem: haiku (5-7-5), a rhyming couplet, or song-lyric style, working from your own list. Artsy, poetic, chaotic.

#### Bonus Round: Telepathic 🧠 (optional)
The joke round: mouth the word with zero sound while your team reads your lips. The game ends after Round 7 unless you dare to play this — on the Round 7 scoreboard you can "Play Bonus Round 🧠" or "Skip Bonus → Final Results 🏁".

---

### Winning the Game

After all rounds (7, plus the bonus if played):
1. **Total scores** accumulate automatically across every round
2. **Round-by-round breakdown** shows each team's performance
3. **Highest score wins!** 🏆

---

## 🎯 Game Tips & Strategies

### For Describers
- **Round 1:** Be descriptive but quick - don't waste time on stuck words
- **Round 2:** Choose the most unique single word associated with the target
- **General:** Watch the timer! You have 60 seconds total

### For Guessers
- **Listen carefully** to every word
- **Shout out guesses** immediately - don't hesitate!
- **Remember Round 1** - those words repeat in Round 2

### Team Strategy
- **Communicate** after turns about which words are difficult
- **Stay positive** - some words are just hard!
- **Have fun** - it's about the laughs, not just the points

---

## 🎨 Features

- ⏱️ **Built-in 60-second timer** with visual countdown
- 🔊 **Audio alerts** when time's up (with mute option)
- 📊 **Automatic score tracking** for both teams
- 🎲 **Random word selection** from the pool
- 🎭 **7 themed rounds + optional bonus** — describe, one word, charades, sounds, draw, who wrote it, haiku, telepathic
- 🎞️/♻️ **Word Bank modes** — Depleting (fast games) or Replay (words rotate back, every turn gets its full minute)
- ✏️ **Live sketch pad** for the drawing round — undo, clear, 🙈 Hide Word, auto-clear between words
- 🕵️ **Author reveal + per-player recall stats** for the "Who Wrote It?" round
- 📜 **The List** — recall ritual for the Haiku round: tap-your-name accordion, each player expands only their own words, +1 per word you remember
- 🎨 Drawing round canvas is scroll-locked — strokes won't drag the page around on phones
- 🏷️ **Round names on the final dashboard** — relive each round by name
- ⚖️ **Fairness:** the first team alternates every round; skips rotate instead of repeating
- 🏁 **End Turn button** — stop a turn without waiting for the timer
- 💾 **Autosave + resume** — accidental refresh won't lose the game (no backend needed)
- 📱 **Responsive design** - works on phones, tablets, and computers
- 📖 **Collapsible instructions** - always available during gameplay
- ✨ **Clean, modern UI** built with vanilla JavaScript, HTML, and CSS

---

## 🛠️ Technologies Used

- **HTML5** - Structure and semantic markup
- **CSS3** - Styling with Flexbox for responsive layouts
- **JavaScript (ES6)** - Game logic, state management, and DOM manipulation
- **Web Audio API** - Timer alert sound
- **GitHub Pages** - Free hosting

---

## 🚀 How to Play

📊 **Party dashboard** (sessions, leaderboard, shareable): [DASHBOARD.md](DASHBOARD.md)

**Option 1: Play Online (Recommended)**

Simply visit: **[https://lecharles.github.io/browser-game-time-s-up/](https://lecharles.github.io/browser-game-time-s-up/)**

**Option 2: Run Locally**
```bash
# Clone the repository
git clone https://github.com/lecharles/browser-game-time-s-up.git

# Navigate to the project directory
cd browser-game-time-s-up

# Open index.html in your browser
open index.html
```

---

## 🎓 Development Journey

This project was built as part of my software engineering bootcamp to practice:
- **State management** in vanilla JavaScript
- **Event-driven programming** patterns
- **Flexbox layouts** for responsive design
- **DOM manipulation** and dynamic rendering
- **Game logic** implementation
- **User experience** design for multiplayer games

---

## 📝 Future Enhancements

Potential features for future versions:
- [ ] Round 3: Charades/Acting mode
- [ ] Customizable timer duration
- [ ] Pause/resume functionality
- [ ] More than 2 teams
- [ ] Word categories (Movies, Sports, etc.)
- [x] Save game state to continue later (v1.1: autosave to localStorage + resume banner)
- [ ] Leaderboard across multiple games

---

## 🤝 Contributing

This is a learning project, but feedback and suggestions are welcome! Feel free to:
- Open an issue for bugs or feature requests
- Fork the repo and submit a pull request
- Share your gameplay experiences

---

## 📚 Resources

This project was built using documentation and tutorials from **[MDN Web Docs](https://developer.mozilla.org/)**:

### JavaScript Concepts
- [Array Methods](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array) - `.forEach()`, `.splice()`, `.push()`, `.reduce()`, `.map()`
- [setInterval()](https://developer.mozilla.org/en-US/docs/Web/API/setInterval) - Timer countdown functionality
- [clearInterval()](https://developer.mozilla.org/en-US/docs/Web/API/clearInterval) - Stopping the timer
- [Math.random()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/random) - Random word selection
- [Math.floor()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/floor) - Rounding for random indices
- [Template Literals](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals) - String formatting
- [Arrow Functions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions) - Concise function syntax
- [Destructuring Assignment](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Destructuring_assignment) - Array swapping in shuffle function

### DOM Manipulation
- [document.getElementById()](https://developer.mozilla.org/en-US/docs/Web/API/Document/getElementById) - Accessing elements
- [document.querySelectorAll()](https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelectorAll) - Selecting multiple elements
- [classList](https://developer.mozilla.org/en-US/docs/Web/API/Element/classList) - `.add()`, `.remove()` for showing/hiding screens
- [textContent](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent) - Updating text dynamically
- [innerHTML](https://developer.mozilla.org/en-US/docs/Web/API/Element/innerHTML) - Creating dynamic HTML tables
- [addEventListener()](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener) - Click event handling
- [getAttribute()](https://developer.mozilla.org/en-US/docs/Web/API/Element/getAttribute) - Reading data attributes

### HTML & Semantic Markup
- [HTML Document Structure](https://developer.mozilla.org/en-US/docs/Learn/HTML/Introduction_to_HTML/Document_and_website_structure) - Organizing content
- [Forms and Input Elements](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input) - User input collection
- [Button Element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button) - Interactive controls
- [Audio Element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/audio) - Timer bell sound
- [Data Attributes](https://developer.mozilla.org/en-US/docs/Learn/HTML/Howto/Use_data_attributes) - `data-team`, `data-player`

### CSS Styling
- [Flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox) - Responsive layouts
- [CSS Transitions](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_transitions/Using_CSS_transitions) - Smooth hover effects
- [Media Queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries) - Responsive design
- [Box Shadow](https://developer.mozilla.org/en-US/docs/Web/CSS/box-shadow) - Card depth effects
- [Border Radius](https://developer.mozilla.org/en-US/docs/Web/CSS/border-radius) - Rounded corners
- [CSS Custom Properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties) - Color consistency

### Web APIs
- [HTMLAudioElement.play()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLAudioElement/play) - Playing timer bell sound
- [Window.localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) - Considered for future save feature

---

## 🧪 Dev Mode (test any round instantly)

Append a hash to the game URL to jump straight into any round with a seeded 2-team / 4-player game (Devils: Ana & Bea · Angels: Cal & Dee · 3 authored words each). Nothing to set up, refresh = fresh seed, and regular play is untouched (no hash = normal game):

- `#dev=r5` → Draw It round (sketch pad, scroll-lock test)
- `#dev=r6` → Who Wrote It? round (author reveal)
- `#dev=r7` → Haiku round (tap-your-name 📜 The List)
- `#dev=bonus` or `#dev=r8` → Telepathic bonus

Example: https://lecharles.github.io/browser-game-time-s-up/#dev=r7

---

## 👏 Acknowledgments

- Inspired by the classic party game "Time's Up!" and similar word-guessing games
- Created with ❤️ during holiday game nights with friends and family

---

**Ready to play? [Start a game now!](https://lecharles.github.io/browser-game-time-s-up/)** 🎉