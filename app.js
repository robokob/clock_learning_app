const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const HEB_DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const HEB_MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const HOURS_F = ["שתים עשרה", "אחת", "שתיים", "שלוש", "ארבע", "חמש", "שש", "שבע", "שמונה", "תשע", "עשר", "אחת עשרה"];
const HOURS_M = ["שתיים עשרה", "אחת", "שניים", "שלושה", "ארבעה", "חמישה", "שישה", "שבעה", "שמונה", "תשעה", "עשרה", "אחד עשר"];
const MIN_WORDS = {
  5: "חמש", 10: "עשר", 15: "רבע", 20: "עשרים", 25: "עשרים וחמש",
  30: "חצי", 35: "עשרים וחמש", 40: "עשרים", 45: "רבע", 50: "עשר", 55: "חמש"
};
const ENG_HOURS = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];
const ENG_MINS = { 5: "five", 10: "ten", 15: "quarter", 20: "twenty", 25: "twenty five", 30: "half", 35: "twenty five", 40: "twenty", 45: "quarter", 50: "ten", 55: "five" };
const PRAISE = ["Great!", "Excellent!", "Perfect!", "Amazing!", "Correct!"];
const COMFORT = ["Good try!", "Let's try again", "The right answer is shown in green"];
const MASCOTS = { "12": "🦁", digital: "🐢", "24": "🐘", israel: "🦉" };
const BADGES = [
  { id: "first", icon: "⭐", title: "כוכב ראשון", need: 1 },
  { id: "twelve", icon: "🕐", title: "שעון 12", key: "played12" },
  { id: "digital", icon: "🔢", title: "דיגיטלי", key: "playedDigital" },
  { id: "twenty", icon: "🌙", title: "24 שעות", key: "played24" },
  { id: "ten", icon: "🏅", title: "10 כוכבים", need: 10 },
  { id: "champ", icon: "🏆", title: "אלוף הזמן", need: 30 }
];

const store = {
  load() {
    try { return JSON.parse(localStorage.getItem("clockKids") || "{}"); }
    catch { return {}; }
  },
  save(data) { localStorage.setItem("clockKids", JSON.stringify(data)); }
};

const saved = store.load();
const state = {
  stars: Number(saved.stars || localStorage.getItem("clockStars") || 0),
  streak: Number(saved.streak || 0),
  bestStreak: Number(saved.bestStreak || 0),
  played12: !!saved.played12,
  playedDigital: !!saved.playedDigital,
  played24: !!saved.played24,
  sound: saved.sound !== false,
  speech: saved.speech !== false,
  difficulty: saved.difficulty || "medium",
  mode: "12",
  game: "quiz",
  q: 0,
  total: 10,
  correct: 0,
  hour: 3,
  minute: 0,
  targetH: 3,
  targetM: 0,
  answered: false,
  raceLeft: 60,
  raceTimer: null,
  lastGame: "quiz"
};

function persist() {
  store.save({
    stars: state.stars,
    streak: state.streak,
    bestStreak: state.bestStreak,
    played12: state.played12,
    playedDigital: state.playedDigital,
    played24: state.played24,
    sound: state.sound,
    speech: state.speech,
    difficulty: state.difficulty
  });
}

function pad(n) { return String(n).padStart(2, "0"); }
function israelNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }));
}
function hour12(h) { return ((h + 11) % 12) + 1; }
function hourWord(h, gender = "f") {
  return (gender === "m" ? HOURS_M : HOURS_F)[h % 12];
}
function nextHourWord(h) { return HOURS_F[(h + 1) % 12]; }

function phraseHe(h, m) {
  const hw = hourWord(h);
  if (m === 0) return `${hw} בדיוק`;
  if (m === 15) return `רבע אחרי ${hw}`;
  if (m === 30) return `חצי אחרי ${hw}`;
  if (m === 45) return `רבע ל${nextHourWord(h)}`;
  if (m < 30) return `${MIN_WORDS[m] || m} אחרי ${hw}`;
  const to = 60 - m;
  return `${MIN_WORDS[to] || to} ל${nextHourWord(h)}`;
}

function digital(h, m) { return `${pad(h)}:${pad(m)}`; }

function formatAnswer(h, m, mode) {
  const words = phraseHe(h, m);
  if (mode === "digital" || mode === "24") return { label: digital(h, m), sub: words, key: digital(h, m) };
  return { label: `${hour12(h)}:${pad(m)}`, sub: words, key: `${hour12(h)}:${pad(m)}` };
}

function minuteStep() {
  return state.difficulty === "easy" ? 60 : state.difficulty === "hard" ? 5 : 15;
}
function randomTime(forceNow = false) {
  const step = minuteStep();
  if (forceNow) {
    const d = israelNow();
    const m = step === 60 ? 0 : Math.floor(d.getMinutes() / step) * step;
    return { h: d.getHours(), m };
  }
  const use12 = state.mode === "12" && state.game !== "now";
  const h = Math.floor(Math.random() * (use12 ? 12 : 24));
  const m = step === 60 ? 0 : Math.floor(Math.random() * (60 / step)) * step;
  return { h, m };
}

function phraseEnglish(h, m) {
  const hw = ENG_HOURS[h % 12];
  if (m === 0) return `${hw} o'clock`;
  if (m === 15) return `quarter past ${hw}`;
  if (m === 30) return `half past ${hw}`;
  if (m === 45) return `quarter to ${ENG_HOURS[(h + 1) % 12]}`;
  if (m < 30) return `${ENG_MINS[m] || m} past ${hw}`;
  const to = 60 - m;
  return `${ENG_MINS[to] || to} to ${ENG_HOURS[(h + 1) % 12]}`;
}

function speak(text) {
  if (!state.speech || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

function beep(ok) {
  if (!state.sound) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = ok ? 880 : 220;
    g.gain.value = 0.06;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    setTimeout(() => { o.stop(); ctx.close(); }, ok ? 180 : 280);
  } catch {}
}

function show(id) {
  $$(".screen").forEach(x => x.classList.toggle("active", x.id === id));
  $$("nav button").forEach(x => x.classList.toggle("nav-active", x.dataset.nav === id));
  if (id !== "practice" && state.raceTimer) {
    clearInterval(state.raceTimer);
    state.raceTimer = null;
  }
}

function numbersHTML(twenty, mini) {
  const count = twenty ? 24 : 12;
  return Array.from({ length: count }, (_, i) => {
    const n = twenty ? i : (i === 0 ? 12 : i);
    const a = (360 / count) * i;
    return `<span class="num" style="--a:${a}deg">${n}</span>`;
  }).join("");
}

function setHands(el, h, m) {
  const hour = el.querySelector(".hour");
  const minute = el.querySelector(".minute");
  if (!hour || !minute) return;
  const twenty = el.classList.contains("twentyfour");
  const hourDeg = twenty ? (h % 24) * 15 + m * 0.25 : (h % 12) * 30 + m * 0.5;
  hour.style.transform = `rotate(${hourDeg}deg)`;
  minute.style.transform = `rotate(${m * 6}deg)`;
}

function makeClock(h, m, { twenty = false, mini = false, interactive = false } = {}) {
  const el = document.createElement("div");
  el.className = `${mini ? "mini-clock" : "clock"}${twenty ? " twentyfour" : ""}`;
  el.innerHTML = `${numbersHTML(twenty, mini)}<div class="hand hour"></div><div class="hand minute"></div><div class="center"></div>`;
  setHands(el, h, m);
  if (interactive) enableDrag(el);
  return el;
}

function enableDrag(clock) {
  let dragging = null;
  const twenty = clock.classList.contains("twentyfour");
  const point = ev => {
    const r = clock.getBoundingClientRect();
    const x = ev.clientX - r.left - r.width / 2;
    const y = ev.clientY - r.top - r.height / 2;
    let deg = Math.atan2(x, -y) * 180 / Math.PI;
    if (deg < 0) deg += 360;
    return deg;
  };
  const apply = ev => {
    const deg = point(ev);
    if (dragging === "minute") {
      state.minute = Math.round(deg / 30) * 5 % 60;
    } else if (twenty) {
      state.hour = Math.round(deg / 15) % 24;
    } else {
      const h12 = Math.round(deg / 30) % 12;
      const base = state.hour >= 12 ? 12 : 0;
      state.hour = (h12 === 0 ? 0 : h12) + base;
      if (state.hour === 24) state.hour = 12;
    }
    refreshHands();
  };
  clock.addEventListener("pointerdown", ev => {
    ev.preventDefault();
    clock.setPointerCapture(ev.pointerId);
    const deg = point(ev);
    const md = state.minute * 6;
    const hd = twenty
      ? (state.hour % 24) * 15 + state.minute * 0.25
      : (state.hour % 12) * 30 + state.minute * 0.5;
    const dm = Math.min(Math.abs(deg - md), 360 - Math.abs(deg - md));
    const dh = Math.min(Math.abs(deg - hd), 360 - Math.abs(deg - hd));
    dragging = dm <= dh ? "minute" : "hour";
    apply(ev);
  });
  clock.addEventListener("pointermove", ev => { if (dragging) apply(ev); });
  clock.addEventListener("pointerup", () => { dragging = null; });
  clock.addEventListener("pointercancel", () => { dragging = null; });
}

function updateProgressUI() {
  $("#totalStars").textContent = state.stars;
  $("#progressBar").style.width = `${Math.min(100, (state.stars % 10) * 10 || (state.stars ? 100 : 0))}%`;
  $("#streakLine").textContent = `רצף נוכחי: ${state.streak} • השיא: ${state.bestStreak}`;
  $("#badgeList").innerHTML = BADGES.map(b => {
    const on = b.need ? state.stars >= b.need : !!state[b.key];
    return `<div class="${on ? "on" : ""}">${b.icon}<b>${b.title}</b><small>${on ? "הושג" : "עוד קצת"}</small></div>`;
  }).join("");
}

function updateLive() {
  const d = israelNow();
  const h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
  $("#heroDigital").textContent = digital(h, m);
  $("#liveTime").textContent = `${digital(h, m)}:${pad(s)}`;
  $("#livePhrase").textContent = phraseHe(h, m - (m % 5));
  $("#liveDate").textContent = `יום ${HEB_DAYS[d.getDay()]}, ${d.getDate()} ב${HEB_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const host = $("#israelClock");
  if (host && !host.dataset.ready) {
    host.append(makeClock(h, m, { twenty: true }));
    host.dataset.ready = "1";
  } else if (host) setHands(host.querySelector(".clock") || host, h, m);
  updateProgressUI();
}

function paintMiniClocks() {
  $$(".mini-clock[data-demo]").forEach(el => {
    const [hh, mm] = el.dataset.demo.split(":").map(Number);
    el.innerHTML = `${numbersHTML(el.classList.contains("twentyfour"), true)}<div class="hand hour"></div><div class="hand minute"></div><div class="center"></div>`;
    setHands(el, hh, mm);
  });
}

function markMode() {
  $$(".mode-card").forEach(b => b.classList.toggle("selected", b.dataset.mode === state.mode || (state.mode !== "israel" && b.dataset.mode === state.mode)));
}

function addStar(n = 1) {
  state.stars += n;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  persist();
  updateProgressUI();
}

function breakStreak() {
  state.streak = 0;
  persist();
  updateProgressUI();
}

function titleFor() {
  if (state.game === "set") return "קבעו את השעה";
  if (state.game === "race") return "מירוץ דקה";
  if (state.game === "now") return "השעה בישראל";
  return state.mode === "12" ? "שעון רגיל – 12 שעות"
    : state.mode === "digital" ? "שעון דיגיטלי – 24 שעות"
    : "שעון רגיל – 24 שעות";
}

function askText() {
  if (state.game === "set") return `קבעו את השעון ל־${phraseHe(state.targetH, state.targetM)}`;
  if (state.game === "now") return "מה השעה בישראל עכשיו?";
  if (state.mode === "digital") return "מה השעה בשעון הדיגיטלי?";
  return "מה השעה בשעון?";
}

function generate() {
  state.answered = false;
  $("#nextBtn").classList.add("hidden");
  $("#feedback").textContent = "";
  $("#feedback").className = "feedback";
  $("#setTools").classList.add("hidden");
  $("#answers").innerHTML = "";
  $("#mascot").textContent = MASCOTS[state.mode] || "🦁";
  $("#practiceTitle").textContent = titleFor();
  $("#questionNo").textContent = state.game === "race" ? `נכון: ${state.correct}` : `${state.q} / ${state.total}`;
  $("#score").textContent = `⭐ ${state.correct}`;
  $("#roundBar").style.width = state.game === "race"
    ? `${(state.raceLeft / 60) * 100}%`
    : `${((state.q - 1) / state.total) * 100}%`;

  const nowMode = state.game === "now";
  const t = randomTime(nowMode);
  state.targetH = t.h;
  state.targetM = t.m;
  state.hour = t.h;
  state.minute = t.m;

  const area = $("#clockArea");
  area.innerHTML = "";

  if (state.game === "set") {
    $("#question").textContent = askText();
    speak(state.game === "set" ? `Set the clock to ${phraseEnglish(state.targetH, state.targetM)}` : $("#question").textContent);
    state.hour = 12;
    state.minute = 0;
    area.append(makeClock(state.hour, state.minute, { twenty: state.mode === "24", interactive: true }));
    $("#setTools").classList.remove("hidden");
    $("#hourSlider").value = state.hour;
    $("#minuteSlider").value = state.minute;
    return;
  }

  $("#question").textContent = askText();
  if (state.mode === "digital" && !nowMode) {
    const d = document.createElement("div");
    d.className = "digital-large";
    d.textContent = digital(t.h, t.m);
    area.append(d);
  } else {
    area.append(makeClock(t.h, t.m, { twenty: state.mode === "24" || nowMode }));
  }

  const good = formatAnswer(t.h, t.m, nowMode ? "24" : state.mode);
  const vals = new Map([[good.key, good]]);
  while (vals.size < 4) {
    const o = randomTime();
    const a = formatAnswer(o.h, o.m, nowMode ? "24" : state.mode);
    vals.set(a.key, a);
  }
  $("#answers").innerHTML = [...vals.values()]
    .sort(() => Math.random() - 0.5)
    .map(v => `<button class="answer" data-key="${v.key}">${v.label}<small>${v.sub}</small></button>`)
    .join("");
  $$(".answer").forEach(b => b.onclick = () => pick(b, good.key));
}

function finishRound() {
  if (state.raceTimer) {
    clearInterval(state.raceTimer);
    state.raceTimer = null;
  }
  const score = state.correct;
  const total = state.game === "race" ? Math.max(state.q, 1) : state.total;
  $("#resultMascot").textContent = score >= total * 0.7 || (state.game === "race" && score >= 6) ? "🎉" : "💪";
  $("#resultTitle").textContent = score === 0 ? "Let's try again" : "Great job!";
  $("#resultText").textContent = state.game === "race"
    ? `You got ${score} correct in one minute. You have ${state.stars} stars!`
    : `You got ${score} out of ${total} correct. You have ${state.stars} stars!`;
  $("#resultModal").classList.remove("hidden");
  speak($("#resultTitle").textContent);
}

function nextQuestion() {
  if (state.game === "race") {
    state.q += 1;
    generate();
    return;
  }
  if (state.q >= state.total) {
    finishRound();
    return;
  }
  state.q += 1;
  generate();
}

function markPlayed() {
  if (state.mode === "12") state.played12 = true;
  if (state.mode === "digital") state.playedDigital = true;
  if (state.mode === "24") state.played24 = true;
  persist();
}

function pick(btn, goodKey) {
  if (state.answered) return;
  state.answered = true;
  $$(".answer").forEach(b => b.disabled = true);
  const ok = btn.dataset.key === goodKey;
  btn.classList.add(ok ? "correct" : "wrong");
  if (!ok) $$(".answer").forEach(b => { if (b.dataset.key === goodKey) b.classList.add("correct"); });
  $("#feedback").textContent = ok ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : COMFORT[Math.floor(Math.random() * COMFORT.length)];
  $("#feedback").className = `feedback ${ok ? "good" : "bad"}`;
  if (ok) {
    state.correct += 1;
    addStar(state.game === "race" ? 1 : 1);
    $("#score").textContent = `⭐ ${state.correct}`;
    beep(true);
    speak($("#feedback").textContent);
  } else {
    breakStreak();
    beep(false);
    speak("Not this time");
  }
  markPlayed();
  if (state.game === "race") {
    setTimeout(() => { if (state.raceTimer) nextQuestion(); }, 450);
  } else {
    $("#nextBtn").classList.remove("hidden");
  }
}

function refreshHands() {
  const clock = $("#clockArea .clock") || $("#learnClock .clock");
  if (clock) setHands(clock, state.hour, state.minute);
  if ($("#hourSlider")) $("#hourSlider").value = state.hour;
  if ($("#minuteSlider")) $("#minuteSlider").value = state.minute;
  if ($("#learn")?.classList.contains("active")) {
    $("#learnDigital").textContent = digital(state.hour, state.minute);
    $("#learnPhrase").textContent = phraseHe(state.hour, state.minute);
  }
}

function updateSetClock() { refreshHands(); }

function checkSet() {
  if (state.answered) return;
  const ok = state.hour === state.targetH && state.minute === state.targetM;
  // 12-hour analog: 3 and 15 look the same; accept matching 12h face if mode is 12
  const sameFace = (state.hour % 12) === (state.targetH % 12) && state.minute === state.targetM;
  const pass = state.mode === "12" ? sameFace : ok;
  state.answered = true;
  $("#feedback").textContent = pass ? "השעון מדויק!" : `כמעט... צריך ${phraseHe(state.targetH, state.targetM)}`;
  $("#feedback").className = `feedback ${pass ? "good" : "bad"}`;
  if (pass) {
    state.correct += 1;
    addStar();
    beep(true);
  } else {
    breakStreak();
    beep(false);
    const clock = $("#clockArea .clock");
    if (clock) setHands(clock, state.targetH, state.targetM);
  }
  markPlayed();
  $("#nextBtn").classList.remove("hidden");
}

function start({ mode = state.mode, game = "quiz" } = {}) {
  if (mode === "israel") {
    show("israel");
    return;
  }
  state.mode = mode;
  state.game = game;
  state.lastGame = game;
  state.q = 1;
  state.correct = 0;
  state.total = game === "now" ? 5 : 10;
  state.answered = false;
  markMode();
  $("#timer").classList.toggle("hidden", game !== "race");
  if (state.raceTimer) clearInterval(state.raceTimer);
  if (game === "race") {
    state.raceLeft = 60;
    $("#timer").textContent = "60";
    state.raceTimer = setInterval(() => {
      state.raceLeft -= 1;
      $("#timer").textContent = String(state.raceLeft);
      $("#roundBar").style.width = `${(state.raceLeft / 60) * 100}%`;
      if (state.raceLeft <= 0) finishRound();
    }, 1000);
  }
  show("practice");
  generate();
}

function startMemory() {
  show("memory");
  const pairs = [];
  while (pairs.length < 4) {
    const t = randomTime();
    const key = digital(t.h, t.m);
    if (!pairs.some(p => p.key === key)) pairs.push({ key, h: t.h, m: t.m });
  }
  const cards = pairs.flatMap(p => ([
    { key: p.key, kind: "analog", h: p.h, m: p.m },
    { key: p.key, kind: "digital", h: p.h, m: p.m }
  ])).sort(() => Math.random() - 0.5);
  let open = [];
  let moves = 0;
  let matched = 0;
  const board = $("#memoryBoard");
  board.innerHTML = "";
  $("#memoryScore").textContent = `⭐ ${state.stars}`;
  $("#memoryMoves").textContent = "מהלכים: 0";
  cards.forEach((c, i) => {
    const btn = document.createElement("button");
    btn.className = "mem-card";
    btn.dataset.key = c.key;
    btn.dataset.i = i;
    const face = document.createElement("div");
    face.className = "face";
    if (c.kind === "analog") face.append(makeClock(c.h, c.m, { mini: true, twenty: false }));
    else face.innerHTML = `<div class="digital-demo">${digital(c.h, c.m)}</div>`;
    btn.append(face);
    btn.onclick = () => {
      if (btn.classList.contains("open") || btn.classList.contains("matched") || open.length === 2) return;
      btn.classList.add("open");
      open.push(btn);
      if (open.length === 2) {
        moves += 1;
        $("#memoryMoves").textContent = `מהלכים: ${moves}`;
        const ok = open[0].dataset.key === open[1].dataset.key;
        if (ok) {
          open.forEach(x => x.classList.add("matched"));
          matched += 1;
          addStar();
          beep(true);
          $("#memoryScore").textContent = `⭐ ${state.stars}`;
          open = [];
          if (matched === 4) {
            state.game = "memory";
            state.correct = 4;
            state.total = 4;
            finishRound();
          }
        } else {
          beep(false);
          setTimeout(() => {
            open.forEach(x => x.classList.remove("open"));
            open = [];
          }, 700);
        }
      }
    };
    board.append(btn);
  });
}

function syncLearn() {
  const host = $("#learnClock");
  host.innerHTML = "";
  host.append(makeClock(state.hour, state.minute, { twenty: state.mode === "24", interactive: true }));
  $("#learnDigital").textContent = digital(state.hour, state.minute);
  $("#learnPhrase").textContent = phraseHe(state.hour, state.minute);
  $("#learnMascot").textContent = MASCOTS[state.mode] || "🦁";
}

function openLearn() {
  if (state.mode === "israel") state.mode = "12";
  show("learn");
  syncLearn();
}

function bump(dh, dm) {
  let mins = state.hour * 60 + state.minute + dh * 60 + dm;
  mins = (mins + 24 * 60) % (24 * 60);
  state.hour = Math.floor(mins / 60);
  state.minute = mins % 60;
  syncLearn();
}

$("#learnBtn").onclick = openLearn;
$("#practiceBtn").onclick = () => start({ game: "quiz" });
$("#gamesBtn").onclick = () => show("games");
$("#progressBtn").onclick = () => { updateProgressUI(); show("progress"); };
$("#nowQuizBtn").onclick = () => start({ mode: "12", game: "now" });
$("#nextBtn").onclick = nextQuestion;
$("#checkSetBtn").onclick = checkSet;
$("#hourSlider").oninput = e => { state.hour = Number(e.target.value); updateSetClock(); };
$("#minuteSlider").oninput = e => { state.minute = Number(e.target.value); updateSetClock(); };
$("#learnMinusH").onclick = () => bump(-1, 0);
$("#learnPlusH").onclick = () => bump(1, 0);
$("#learnMinusM").onclick = () => bump(0, -5);
$("#learnPlusM").onclick = () => bump(0, 5);
$("#learnRandom").onclick = () => { const t = randomTime(); state.hour = t.h; state.minute = t.m; syncLearn(); speak(phraseEnglish(t.h, t.m)); };
$("#learnSpeak").onclick = () => speak(`${phraseEnglish(state.hour, state.minute)}. ${digital(state.hour, state.minute)}`);
$("#playAgainBtn").onclick = () => {
  $("#resultModal").classList.add("hidden");
  if (state.lastGame === "memory") startMemory();
  else start({ game: state.lastGame });
};
$("#resultHomeBtn").onclick = () => { $("#resultModal").classList.add("hidden"); show("home"); };
$("#settingsBtn").onclick = () => {
  $("#soundToggle").checked = state.sound;
  $("#speechToggle").checked = state.speech;
  $("#diffSelect").value = state.difficulty;
  $("#settingsModal").classList.remove("hidden");
};
$("#closeSettings").onclick = () => $("#settingsModal").classList.add("hidden");
$("#soundToggle").onchange = e => { state.sound = e.target.checked; persist(); };
$("#speechToggle").onchange = e => { state.speech = e.target.checked; persist(); };
$("#diffSelect").onchange = e => { state.difficulty = e.target.value; persist(); };

$$("[data-home]").forEach(b => b.onclick = () => show("home"));
$$("[data-nav]").forEach(b => b.onclick = () => {
  const id = b.dataset.nav;
  if (id === "learn") openLearn();
  else if (id === "games") show("games");
  else if (id === "progress") { updateProgressUI(); show("progress"); }
  else show(id);
});
$$(".mode-card").forEach(b => b.onclick = () => {
  const mode = b.dataset.mode;
  if (mode === "israel") { state.mode = "israel"; show("israel"); return; }
  state.mode = mode;
  markMode();
  start({ mode, game: "quiz" });
});
$$("[data-game]").forEach(b => b.onclick = () => {
  const g = b.dataset.game;
  if (g === "memory") startMemory();
  else if (g === "now") start({ game: "now" });
  else start({ game: g });
});

paintMiniClocks();
updateLive();
setInterval(updateLive, 1000);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
