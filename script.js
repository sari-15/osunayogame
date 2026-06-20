'use strict';

const WORDS = [
  { text: '押せ！', weight: 35, valid: true },
  { text: '推せ！', weight: 13, message: '推し活じゃないです' },
  { text: '押せ？', weight: 13, message: '疑問形に負けた' },
  { text: 'お寿司！', weight: 13, message: '指より胃袋が先に動いた' },
  { text: '押忍！', weight: 13, message: '返事だけは元気' },
  { text: 'おなら！', weight: 13, message: 'なんで押した？' }
];
const FLYING_MESSAGES = ['まだ始まってない', '指が早すぎる', '落ち着け'];
const WIN_MESSAGES = ['反応速度だけは一流', '指が先に生きてる', 'これはちゃんと押せた'];
const WAIT_MESSAGES = ['よく見ろ…', 'まだ押すな…', '集中…'];
const HELL_WIN_MESSAGES = ['色だけ見れた', '読まなかったの偉い', '目が勝った'];
const HELL_OUTPACED_MESSAGES = ['次は起きててね','寝てた？','その指、飾りですか？','スマホのせいにするな','指だけ時差ある？'];
const LUCKY_MESSAGES = ['ラッキー！','棚ぼた！','いただき！','ごっつぁんです！','何もしてないのに！','勝手に点が入った','相手が自爆しました','待ってただけです','これはおいしい','無料ポイント獲得'];
const HELL_COLORS = {
  red: '#ff3c49', blue: '#3f8cff', green: '#38dd7c', yellow: '#ffe052'
};
const HELL_TEXTS = {
  basic: ['赤','青','緑','黄','黄色','赤色','青色','緑色','あか','あお','みどり','きいろ'],
  image: ['赤信号','青信号','赤鬼','青鬼','赤点','青空','赤い糸','青春','赤字','青ざめる','緑茶','緑地','若葉','草原','黄色信号','ひまわり','レモン','黄信号'],
  trap: ['これは赤','これは青','これは緑','これは黄','たぶん赤','たぶん青','たぶん緑','たぶん黄','赤を押してね','青を押してね','緑を押してね','黄を押してね','赤じゃないよ','青じゃないよ','緑じゃないよ','黄じゃないよ','文字を読むな','色だけを見ろ']
};
const HELL_MISS = {
  bait: ['読むなって言ったのに','漢字に負けた','文字に支配されてる','国語の授業じゃないです','目より先に脳が読んだ'],
  red: ['赤って読んじゃったね','脳が赤って言ったね','赤の圧に負けた','それ、色は赤じゃないです'],
  blue: ['青って読んじゃったね','色より漢字を信じた人','青に釣られました','それ、色は青じゃないです'],
  simple: ['どこ見てた？','色を見ろ、色を','目がバグってる','逆張り失敗','見えてる世界が違う'],
  tappedRed: ['それは赤じゃない','青ですけど？','その赤どこから来た？'],
  tappedBlue: ['それは青じゃない','赤、赤、赤です','それ青に見えた？']
};
const POINTS_TO_WIN = { normal:3, hell:5 };

const $ = (selector) => document.querySelector(selector);
const ui = {
  app: $('#app'), start: $('#start-screen'), game: $('#game-screen'), end: $('#end-screen'),
  normalButton: $('#normal-button'), hellButton: $('#hell-button'), replayButton: $('#replay-button'), backButton: $('#back-button'), playfield: $('#playfield'),
  p1Score: $('#p1-score'), p2Score: $('#p2-score'), round: $('#round-label'), state: $('#state-label'),
  word: $('#main-word'), eyebrow: $('#eyebrow'), message: $('#sub-message'), reaction: $('#reaction-time'),
  p1Zone: $('#p1-zone'), p2Zone: $('#p2-zone'), winner: $('#winner-title'), finalScore: $('#final-score'), fastest: $('#fastest-time'),
  soundButton: $('#sound-button'), hellControls: $('#hell-controls'), rule: $('.rule-bar strong'), colorButtons: document.querySelectorAll('.color-button'),
  wordStage: $('.word-stage'), hellPromptStage: $('#hell-prompt-stage'), hellWordP1: $('#hell-word-p1'), hellWordP2: $('#hell-word-p2')
};

const game = { currentMode:null, p1Score:0, p2Score:0, round:0, currentWord:null, shownAt:null, gameState:'modeSelect', roundLocked:false, fastest:null, timers:[], hellCurrentText:null, hellCurrentColor:null, hellMeaningColor:null, hellColorBag:[] };
const audio = { context:null, master:null, timer:null, step:0, enabled:false, mode:'menu' };
const randomOf = (items) => items[Math.floor(Math.random() * items.length)];
const randomWaitTime = () => 300 + Math.pow(Math.random(), 2.2) * 4200;
const wait = (ms, fn) => { const id = setTimeout(fn, ms); game.timers.push(id); return id; };
const clearTimers = () => { game.timers.forEach(clearTimeout); game.timers = []; };
const setState = (state, label) => { game.gameState = state; ui.state.textContent = label || state.toUpperCase(); };
const vibrate = (pattern) => { if (navigator.vibrate) navigator.vibrate(pattern); };

function initAudio() {
  if (audio.context) {
    if (audio.enabled && audio.context.state === 'suspended') {
      audio.context.resume().then(() => startBgm(audio.mode)).catch(() => {});
    }
    return;
  }
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audio.context = new AudioContext();
  audio.master = audio.context.createGain();
  audio.master.gain.value = audio.enabled ? 0.35 : 0;
  audio.master.connect(audio.context.destination);
  const unlockOscillator = audio.context.createOscillator();
  const unlockGain = audio.context.createGain();
  unlockGain.gain.value = 0.0001;
  unlockOscillator.connect(unlockGain); unlockGain.connect(audio.master);
  unlockOscillator.start(); unlockOscillator.stop(audio.context.currentTime + .01);
  if (audio.enabled) {
    if (audio.context.state === 'running') startBgm(audio.mode);
    else audio.context.resume().then(() => startBgm(audio.mode)).catch(() => {});
  }
}

function playTone(frequency, duration = 0.11, type = 'square', volume = 0.12, delay = 0) {
  if (!audio.context || !audio.enabled) return;
  const now = audio.context.currentTime + delay;
  const oscillator = audio.context.createOscillator();
  const gain = audio.context.createGain();
  oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  oscillator.connect(gain); gain.connect(audio.master);
  oscillator.start(now); oscillator.stop(now + duration);
}

function startBgm(mode) {
  if (!audio.context) return;
  if (audio.timer) clearInterval(audio.timer);
  audio.mode = mode; audio.step = 0;
  const tracks = {
    menu: {
      tempo: 285,
      melody: [261.63,329.63,392,329.63,293.66,349.23,440,349.23,261.63,329.63,392,523.25,493.88,392,329.63,293.66],
      bass: [130.81,130.81,146.83,146.83,130.81,130.81,123.47,123.47],
      type: 'triangle', noteLength: .2
    },
    battle: {
      tempo: 220,
      melody: [261.63,329.63,392,329.63,293.66,349.23,392,349.23,246.94,293.66,349.23,293.66,261.63,293.66,329.63,293.66],
      bass: [130.81,130.81,146.83,146.83,123.47,123.47,110,110],
      type: 'triangle', noteLength: .14
    }
  };
  const track = tracks[mode] || tracks.menu;
  const beat = () => {
    if (audio.enabled && audio.context) {
      playTone(track.melody[audio.step % track.melody.length], track.noteLength, track.type, mode === 'battle' ? .04 : .09);
      if (audio.step % 2 === 0) playTone(track.bass[Math.floor(audio.step / 2) % track.bass.length], mode === 'battle' ? .16 : .23, 'triangle', mode === 'battle' ? .055 : .11);
    }
    audio.step += 1;
  };
  beat(); audio.timer = setInterval(beat, track.tempo);
}

function setBgmMode(mode) {
  if (audio.mode === mode && audio.timer) return;
  audio.mode = mode;
  if (audio.context?.state === 'running') startBgm(mode);
}

function toggleAudio(event) {
  event.stopPropagation();
  audio.enabled = !audio.enabled;
  if (!audio.context && audio.enabled) initAudio();
  if (audio.context) {
    if (audio.enabled && audio.context.state === 'suspended') {
      audio.context.resume().then(() => startBgm(audio.mode));
    }
    audio.master.gain.setTargetAtTime(audio.enabled ? .35 : 0, audio.context.currentTime, .02);
  }
  ui.soundButton.setAttribute('aria-pressed', String(audio.enabled));
  ui.soundButton.setAttribute('aria-label', audio.enabled ? 'BGMを切る' : 'BGMを入れる');
  ui.soundButton.textContent = audio.enabled ? '♪ BGM ON' : '♪ BGM OFF';
}

function pickWord() {
  let roll = Math.random() * 100;
  return WORDS.find((word) => (roll -= word.weight) < 0) || WORDS[0];
}

function meaningColorOf(text) {
  const aliases = {
    red:['赤','あか'], blue:['青','あお'], green:['緑','みどり','若葉','草原'], yellow:['黄','きいろ','ひまわり','レモン']
  };
  const matches = Object.entries(aliases).map(([color, words]) => ({
    color, index: Math.min(...words.map((part) => text.includes(part) ? text.indexOf(part) : Infinity))
  })).filter((match) => match.index !== Infinity).sort((a,b) => a.index - b.index);
  return matches[0]?.color || null;
}

function nextHellColor() {
  if (game.hellColorBag.length === 0) {
    game.hellColorBag = Object.keys(HELL_COLORS)
      .map((color) => ({ color, order:Math.random() }))
      .sort((a,b) => a.order - b.order)
      .map((item) => item.color);
  }
  return game.hellColorBag.shift();
}

function pickHellPrompt() {
  const roll = Math.random();
  const group = roll < .30 ? HELL_TEXTS.basic : roll < .60 ? HELL_TEXTS.image : HELL_TEXTS.trap;
  const text = randomOf(group);
  const meaningColor = meaningColorOf(text);
  const color = nextHellColor();
  return { text, color, meaningColor };
}

function resetVisuals() {
  ui.p1Zone.className = 'tap-zone zone-p1';
  ui.p2Zone.className = 'tap-zone zone-p2';
  ui.word.className = '';
  ui.word.style.color = '';
  ui.message.textContent = '';
  ui.reaction.textContent = '';
  ui.colorButtons.forEach((button) => button.classList.remove('pressed'));
  ui.wordStage.classList.remove('hidden');
  ui.hellPromptStage.classList.add('hidden');
  ui.hellPromptStage.classList.remove('result-mode','intro-mode','countdown-mode');
  ui.hellWordP1.textContent = ''; ui.hellWordP2.textContent = '';
  ui.hellWordP1.style.color = ''; ui.hellWordP2.style.color = '';
  ui.hellWordP1.dataset.meta = ''; ui.hellWordP2.dataset.meta = '';
}

function closeHellPrompt() {
  if (game.currentMode !== 'hell') return;
  ui.hellPromptStage.classList.add('hidden');
  ui.wordStage.classList.remove('hidden');
  ui.word.textContent = '';
}

function showHellResult(heading, message, reaction, playerMessages = null, winner = null, loserLabel = 'MISS') {
  ui.wordStage.classList.add('hidden');
  ui.hellPromptStage.classList.remove('hidden');
  ui.hellPromptStage.classList.add('result-mode');
  ui.hellWordP1.textContent = playerMessages?.[1] || message;
  ui.hellWordP2.textContent = playerMessages?.[2] || message;
  ui.hellWordP1.style.color = ''; ui.hellWordP2.style.color = '';
  if (playerMessages && winner) {
    ui.hellWordP1.dataset.meta = `${winner === 1 ? 'POINT GET' : loserLabel} · ${reaction}`;
    ui.hellWordP2.dataset.meta = `${winner === 2 ? 'POINT GET' : loserLabel} · ${reaction}`;
  } else {
    const meta = `${heading} · ${reaction}`;
    ui.hellWordP1.dataset.meta = meta; ui.hellWordP2.dataset.meta = meta;
  }
}

function showHellNotice(text, meta, modeClass) {
  ui.wordStage.classList.add('hidden');
  ui.hellPromptStage.classList.remove('hidden','result-mode','intro-mode','countdown-mode');
  ui.hellPromptStage.classList.add(modeClass);
  ui.hellWordP1.textContent = text; ui.hellWordP2.textContent = text;
  ui.hellWordP1.style.color = ''; ui.hellWordP2.style.color = '';
  ui.hellWordP1.dataset.meta = meta; ui.hellWordP2.dataset.meta = meta;
}

function updateScore() {
  ui.p1Score.textContent = game.p1Score;
  ui.p2Score.textContent = game.p2Score;
}

function startGame(mode = game.currentMode) {
  initAudio();
  setBgmMode('battle');
  clearTimers();
  Object.assign(game, { currentMode:mode, p1Score:0, p2Score:0, round:0, currentWord:null, shownAt:null, gameState:'idle', roundLocked:false, fastest:null, hellCurrentText:null, hellCurrentColor:null, hellMeaningColor:null, hellColorBag:[] });
  updateScore();
  ui.game.classList.toggle('hell-mode', mode === 'hell');
  ui.hellControls.classList.toggle('hidden', mode !== 'hell');
  ui.rule.textContent = mode === 'hell' ? '読むな。色を押せ。' : '「押せ！」だけ押せ';
  ui.start.classList.add('hidden'); ui.end.classList.add('hidden'); ui.game.classList.remove('hidden');
  if (mode === 'hell') { playTone(220, .12, 'sawtooth', .13); playTone(330, .16, 'sawtooth', .12, .12); }
  showModeIntro();
}

function showModeIntro() {
  game.gameState = 'intro'; game.roundLocked = true; resetVisuals();
  ui.round.textContent = game.currentMode === 'hell' ? 'HELL · 5 POINTS' : 'NORMAL · 3 POINTS';
  if (game.currentMode === 'hell') {
    showHellNotice('読むな。色を押せ。', '表示色と同じボタン · 5点先取', 'intro-mode');
  } else {
    ui.eyebrow.textContent = 'NORMAL MODE'; ui.word.textContent = '「押せ！」だけ';
    ui.word.className = 'valid'; ui.message.textContent = 'それ以外は押すな · 3点先取';
  }
  wait(2400, beginCountdown);
}

function beginCountdown() {
  game.gameState = 'countdown'; game.roundLocked = true;
  let count = 3;
  const render = () => {
    if (game.currentMode === 'hell') showHellNotice(String(count), 'READY', 'countdown-mode');
    else {
      ui.eyebrow.textContent = 'READY'; ui.message.textContent = ''; ui.word.textContent = count;
      ui.word.classList.remove('pop'); void ui.word.offsetWidth; ui.word.classList.add('pop');
    }
  };
  const tick = () => {
    render();
    if (count > 1) wait(650, () => { count -= 1; tick(); });
    else wait(650, beginRound);
  };
  tick();
}

function beginRound(waitMessage) {
  game.round += 1; game.roundLocked = false; game.currentWord = null; game.shownAt = null;
  resetVisuals(); ui.round.textContent = `${game.currentMode === 'hell' ? 'HELL' : 'NORMAL'} · ${game.round}`;
  enterWaiting(waitMessage);
}

function enterWaiting(waitMessage) {
  setState('waiting', 'WAIT');
  ui.word.className = ''; ui.word.textContent = '・・・'; ui.eyebrow.textContent = waitMessage || randomOf(WAIT_MESSAGES);
  wait(randomWaitTime(), showWord);
}

function showWord() {
  if (game.gameState !== 'waiting' || game.roundLocked) return;
  game.shownAt = performance.now(); setState('active', 'NOW!');
  if (game.currentMode === 'hell') {
    const prompt = pickHellPrompt();
    game.hellCurrentText = prompt.text; game.hellCurrentColor = prompt.color; game.hellMeaningColor = prompt.meaningColor;
    const displayColor = HELL_COLORS[prompt.color];
    ui.wordStage.classList.add('hidden'); ui.hellPromptStage.classList.remove('hidden');
    ui.hellWordP1.textContent = prompt.text; ui.hellWordP2.textContent = prompt.text;
    ui.hellWordP1.style.color = displayColor; ui.hellWordP2.style.color = displayColor;
    const colorTone = { red:520, blue:680, green:600, yellow:760 };
    playTone(colorTone[prompt.color], .09, 'square', .11);
  } else {
    game.currentWord = pickWord(); ui.eyebrow.textContent = '見極めろ！'; ui.word.textContent = game.currentWord.text;
    ui.word.className = `pop${game.currentWord.valid ? ' valid' : ''}`;
    playTone(game.currentWord.valid ? 880 : 660, .09, 'square', .11);
  }
  wait(2000, handleTimeout);
}

function getPlayer(event) {
  return event.clientX < window.innerWidth / 2 ? 1 : 2;
}

function handlePointer(event) {
  if (game.currentMode !== 'normal') return;
  if (!['waiting','active'].includes(game.gameState) || game.roundLocked) return;
  event.preventDefault();
  const player = getPlayer(event);
  flashPlayer(player);
  if (game.gameState === 'waiting') resolveFlying(player);
  else resolveActiveTap(player);
}

function handleColorPointer(event) {
  event.preventDefault(); event.stopPropagation();
  if (game.currentMode !== 'hell' || !['waiting','active'].includes(game.gameState) || game.roundLocked) return;
  const player = Number(event.currentTarget.dataset.player);
  const color = event.currentTarget.dataset.color;
  event.currentTarget.classList.add('pressed');
  wait(120, () => event.currentTarget.classList.remove('pressed'));
  if (game.gameState === 'waiting') resolveFlying(player);
  else resolveHellTap(player, color);
}

function flashPlayer(player) {
  const zone = player === 1 ? ui.p1Zone : ui.p2Zone;
  zone.classList.add('flash'); wait(130, () => zone.classList.remove('flash'));
}

function awardPoint(player) {
  if (player === 1) game.p1Score += 1; else game.p2Score += 1;
  updateScore();
}

function resolveFlying(player) {
  if (game.roundLocked) return;
  game.roundLocked = true; clearTimers(); setState('result', 'FLYING!');
  const winner = player === 1 ? 2 : 1;
  const message = randomOf(FLYING_MESSAGES);
  const playerMessages = game.currentMode === 'hell' ? { [player]:message, [winner]:randomOf(LUCKY_MESSAGES) } : null;
  awardPoint(winner); showResult(winner, player, 'フライング！', message, '— 早すぎて計測不能', playerMessages);
  playTone(110, .3, 'sawtooth', .16);
}

function resolveActiveTap(player) {
  if (game.roundLocked) return;
  game.roundLocked = true; clearTimers(); setState('result', 'JUDGE');
  const reaction = performance.now() - game.shownAt;
  if (game.currentWord.valid) {
    awardPoint(player);
    if (game.fastest === null || reaction < game.fastest) game.fastest = reaction;
    showResult(player, player === 1 ? 2 : 1, `P${player} ゲット！`, randomOf(WIN_MESSAGES), `${(reaction / 1000).toFixed(3)}秒`);
    vibrate(25);
    playTone(659.25, .12, 'square', .16); playTone(987.77, .18, 'square', .14, .08);
  } else {
    const winner = player === 1 ? 2 : 1;
    awardPoint(winner);
    showResult(winner, player, `P${player} アウト！`, game.currentWord.message, '押しちゃダメ');
    vibrate([45,30,70]);
    playTone(164.81, .28, 'sawtooth', .16);
  }
}

function resolveHellTap(player, color) {
  if (game.roundLocked) return;
  game.roundLocked = true; clearTimers(); setState('result', 'JUDGE');
  const reaction = performance.now() - game.shownAt;
  if (color === game.hellCurrentColor) {
    awardPoint(player);
    if (game.fastest === null || reaction < game.fastest) game.fastest = reaction;
    const loser = player === 1 ? 2 : 1;
    const winMessage = randomOf(HELL_WIN_MESSAGES);
    const playerMessages = { [player]:winMessage, [loser]:randomOf(HELL_OUTPACED_MESSAGES) };
    showResult(player, loser, `P${player} 正解！`, winMessage, `${(reaction / 1000).toFixed(3)}秒`, playerMessages, 'TOO SLOW');
    vibrate(25); playTone(659.25, .12, 'square', .16); playTone(987.77, .18, 'square', .14, .08);
  } else {
    const winner = player === 1 ? 2 : 1;
    const baited = game.hellMeaningColor && color === game.hellMeaningColor && game.hellMeaningColor !== game.hellCurrentColor;
    let message;
    if (baited) {
      const specific = game.hellMeaningColor === 'red' ? HELL_MISS.red : game.hellMeaningColor === 'blue' ? HELL_MISS.blue : [];
      message = randomOf([...HELL_MISS.bait,...specific]);
    } else {
      const specific = color === 'red' ? HELL_MISS.tappedRed : color === 'blue' ? HELL_MISS.tappedBlue : [];
      message = randomOf([...HELL_MISS.simple,...specific]);
    }
    awardPoint(winner);
    const playerMessages = { [player]:message, [winner]:randomOf(LUCKY_MESSAGES) };
    showResult(winner, player, `P${player} 色ミス！`, message, `${(reaction / 1000).toFixed(3)}秒`, playerMessages);
    vibrate([35,25,35]); playTone(150, .3, 'sawtooth', .16);
  }
}

function handleTimeout() {
  if (game.gameState !== 'active' || game.roundLocked) return;
  game.roundLocked = true; setState('result', 'DRAW');
  closeHellPrompt();
  if (game.currentMode === 'normal' && !game.currentWord.valid) {
    beginRound('まだ押すな…');
    return;
  }
  if (game.currentMode === 'hell') {
    showHellResult('DRAW', '誰も押さないんかい', 'ポイントなし');
    finishRoundSoon();
    return;
  }
  ui.eyebrow.textContent = 'DRAW'; ui.message.textContent = '誰も押さないんかい'; ui.reaction.textContent = 'ポイントなし';
  finishRoundSoon();
}

function showResult(winner, loser, heading, message, reaction, playerMessages = null, loserLabel = 'MISS') {
  if (game.currentMode === 'hell') showHellResult(heading, message, reaction, playerMessages, winner, loserLabel);
  else { ui.eyebrow.textContent = heading; ui.message.textContent = message; ui.reaction.textContent = reaction; }
  (winner === 1 ? ui.p1Zone : ui.p2Zone).classList.add('winner');
  (loser === 1 ? ui.p1Zone : ui.p2Zone).classList.add('loser');
  finishRoundSoon();
}

function finishRoundSoon() {
  const target = POINTS_TO_WIN[game.currentMode];
  const won = game.p1Score >= target || game.p2Score >= target;
  const resultDuration = (won ? 1400 : 1150) + (game.currentMode === 'hell' ? 1000 : 0);
  wait(resultDuration, won ? finishGame : beginRound);
}

function finishGame() {
  setState('finished', 'GAME SET');
  const winner = game.p1Score > game.p2Score ? 1 : 2;
  ui.game.classList.add('hidden'); ui.end.classList.remove('hidden');
  ui.winner.textContent = `P${winner} WINNER!`;
  ui.finalScore.innerHTML = `${game.p1Score} <span>–</span> ${game.p2Score}`;
  ui.fastest.textContent = game.fastest === null ? '最速反応 記録なし' : `最速反応 ${(game.fastest / 1000).toFixed(3)}秒`;
  vibrate([30,45,30]);
  [523.25,659.25,783.99,1046.5].forEach((note, index) => playTone(note, .25, 'square', .15, index * .1));
  setTimeout(() => setBgmMode('menu'), 650);
}

function backToModeSelect() {
  clearTimers(); setBgmMode('menu');
  game.gameState = 'modeSelect'; game.roundLocked = true;
  ui.game.classList.add('hidden'); ui.end.classList.add('hidden'); ui.start.classList.remove('hidden');
}

ui.normalButton.addEventListener('pointerdown', (event) => { event.stopPropagation(); startGame('normal'); });
ui.hellButton.addEventListener('pointerdown', (event) => { event.stopPropagation(); startGame('hell'); });
ui.replayButton.addEventListener('pointerdown', (event) => { event.stopPropagation(); startGame(); });
ui.backButton.addEventListener('pointerdown', (event) => { event.stopPropagation(); backToModeSelect(); });
ui.soundButton.addEventListener('click', toggleAudio);
ui.playfield.addEventListener('pointerdown', handlePointer, { passive:false });
ui.colorButtons.forEach((button) => button.addEventListener('pointerdown', handleColorPointer, { passive:false }));
document.addEventListener('contextmenu', (event) => event.preventDefault());
document.addEventListener('gesturestart', (event) => event.preventDefault());

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js'));
}
