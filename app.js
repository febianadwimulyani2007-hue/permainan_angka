
const $ = (id) => document.getElementById(id);

const games = {
  count: { title:"Yuk, Menghitung!", label:"BERHITUNG", icon:"🍎" },
  match: { title:"Cari Angkanya!", label:"MENGENAL ANGKA", icon:"🔎" },
  sequence: { title:"Angka Berurutan", label:"URUTAN ANGKA", icon:"🧩" },
  compare: { title:"Mana yang Lebih Banyak?", label:"PERBANDINGAN", icon:"⚖️" },
  add: { title:"Tambah-Tambahan", label:"PENJUMLAHAN", icon:"➕" },
  quiz: { title:"Kuis Bintang", label:"TANTANGAN", icon:"🏆" }
};

const objects = ["🍎","🍌","🍓","🐻","🐥","⭐","🍊","🦋"];

let stars = Number(localStorage.getItem("angkaCeriaStars") || 0);
let soundOn = true;
let activeGame = "";
let round = 0;
let score = 0;
let current = null;
let answered = false;

const totalRounds = 5;

function updateProgress() {
  $("starCount").textContent = stars;
  $("progressText").textContent =
    `Kamu sudah mengumpulkan ${stars} bintang. Yuk terus bermain!`;
  $("progressFill").style.width =
    `${Math.min(100, stars / 30 * 100)}%`;
}

function tone(freq = 560, duration = .12) {
  if (!soundOn) return;

  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.frequency.value = freq;
    oscillator.type = "sine";

    gain.gain.setValueAtTime(.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      .001, ctx.currentTime + duration
    );

    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
    oscillator.onended = () => ctx.close();
  } catch (error) {}
}

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(array) {
  return [...array].sort(() => Math.random() - .5);
}

function options(correct, min = 0, max = 10) {
  const result = new Set([correct]);

  while (result.size < 4) {
    result.add(rand(min, max));
  }

  return shuffle([...result]);
}

function renderOptions(arr) {
  return `
    <div class="answer-options">
      ${arr.map(number => `
        <button class="answer-btn" data-answer="${number}">
          ${number}
        </button>
      `).join("")}
    </div>
  `;
}

function makeQuestion() {
  const emoji = objects[rand(0, objects.length - 1)];
  let question = {};

  if (activeGame === "count") {
    const number = rand(1, 10);

    question = {
      prompt: "Ada berapa benda di bawah ini?",
      visual: `<div class="objects">${emoji.repeat(number)}</div>`,
      answer: number,
      choices: options(number)
    };

  } else if (activeGame === "match") {
    const number = rand(1, 10);

    question = {
      prompt: `Pilih angka ${number}!`,
      visual: `<div class="objects">🌈 🎈 🧸</div>`,
      answer: number,
      choices: options(number)
    };

  } else if (activeGame === "sequence") {
    const start = rand(1, 6);
    const missing = rand(0, 3);
    const sequence = Array.from(
      { length: 5 },
      (_, index) => start + index
    );

    question = {
      prompt: "Angka berapa yang hilang?",
      visual: `<div class="objects">${
        sequence.map((value, index) =>
          index === missing ? "❔" : value
        ).join("　")
      }</div>`,
      answer: sequence[missing],
      choices: options(sequence[missing], 1, 10)
    };

  } else if (activeGame === "compare") {
    const a = rand(1, 8);
    const b = rand(1, 8);

    question = {
      prompt: "Kelompok mana yang lebih banyak?",
      visual: `<div class="objects">
        ${emoji.repeat(a)}<br>
        ${"🍀".repeat(b)}
      </div>`,
      answer: a === b ? "Sama" : a > b ? "Atas" : "Bawah",
      choices: shuffle(["Atas", "Bawah", "Sama"])
    };

  } else if (activeGame === "add") {
    const a = rand(1, 5);
    const b = rand(1, 5);

    question = {
      prompt: `${a} + ${b} = berapa?`,
      visual: `<div class="objects">
        ${"🍊".repeat(a)} ➕ ${"🍊".repeat(b)}
      </div>`,
      answer: a + b,
      choices: options(a + b, 1, 10)
    };

  } else {
    const a = rand(1, 5);
    const b = rand(1, 5);
    const type = rand(0, 1);
    const answer = type ? a + b : Math.max(a, b);

    question = {
      prompt: type
        ? `${a} + ${b} = ...`
        : `Angka terbesar dari ${a} dan ${b}?`,
      visual: `<div class="objects">🔢</div>`,
      answer,
      choices: options(answer, 1, 10)
    };
  }

  return question;
}

function openGame(key) {
  activeGame = key;
  round = 0;
  score = 0;

  $("gameModal").classList.add("open");
  $("gameModal").setAttribute("aria-hidden", "false");

  $("gameIcon").textContent = games[key].icon;
  $("gameTitle").textContent = games[key].title;
  $("gameLabel").textContent = games[key].label;

  $("nextQuestion").onclick = null;
  nextRound();
}

function nextRound() {
  answered = false;

  $("nextQuestion").disabled = true;
  $("nextQuestion").textContent = "Berikutnya →";

  $("feedback").textContent = "";
  $("feedback").className = "feedback";

  if (round >= totalRounds) {
    finishGame();
    return;
  }

  current = makeQuestion();

  $("roundText").textContent =
    `Soal ${round + 1} dari ${totalRounds}`;

  $("roundStars").textContent = `⭐ ${score}`;

  $("questionArea").innerHTML = `
    <div class="question-text">${current.prompt}</div>
    ${current.visual}
    ${renderOptions(current.choices)}
  `;

  document.querySelectorAll(".answer-btn").forEach(button => {
    button.addEventListener("click", () => checkAnswer(button));
  });
}

function checkAnswer(button) {
  if (answered) return;

  answered = true;

  const value = button.dataset.answer;
  const correct = String(value) === String(current.answer);

  document.querySelectorAll(".answer-btn").forEach(item => {
    item.disabled = true;

    if (String(item.dataset.answer) === String(current.answer)) {
      item.classList.add("correct");
    }
  });

  if (correct) {
    score++;
    stars++;

    localStorage.setItem("angkaCeriaStars", stars);

    $("feedback").textContent = "Hebat! Jawabanmu benar! 🌟";
    $("feedback").className = "feedback good";

    tone(760, .18);

  } else {
    $("feedback").textContent =
      "Belum tepat, tidak apa-apa. Semangat ya! 💪";

    $("feedback").className = "feedback bad";
    button.classList.add("wrong");

    tone(220, .2);
  }

  updateProgress();

  $("roundStars").textContent = `⭐ ${score}`;
  $("nextQuestion").disabled = false;

  $("nextQuestion").textContent =
    round === totalRounds - 1
      ? "Lihat hasil →"
      : "Berikutnya →";
}

function finishGame() {
  $("roundText").textContent = "Permainan selesai";
  $("roundStars").textContent = `⭐ ${score}/${totalRounds}`;

  $("questionArea").innerHTML = `
    <div class="complete-box">
      🏆
      <h3>Kamu hebat sekali!</h3>
      <p>Kamu mendapat ${score} dari ${totalRounds} bintang.</p>
      <p>Terus berlatih dan jadilah jagoan angka!</p>
    </div>
  `;

  $("feedback").textContent = "";
  $("nextQuestion").disabled = false;
  $("nextQuestion").textContent = "Main lagi ↻";

  $("nextQuestion").onclick = () => {
    round = 0;
    score = 0;
    $("nextQuestion").onclick = null;
    nextRound();
  };
}

document.querySelectorAll(".game-card").forEach(card => {
  card.addEventListener("click", () => {
    openGame(card.dataset.game);
  });
});

$("startBtn").addEventListener("click", () => {
  $("games").scrollIntoView({ behavior: "smooth" });
});

$("closeGame").addEventListener("click", () => {
  $("gameModal").classList.remove("open");
  $("gameModal").setAttribute("aria-hidden", "true");
});

$("gameModal").addEventListener("click", event => {
  if (event.target === $("gameModal")) {
    $("closeGame").click();
  }
});

$("nextQuestion").addEventListener("click", () => {
  if (!answered || round >= totalRounds) return;

  round++;
  nextRound();
});

$("restartGame").addEventListener("click", () => {
  round = 0;
  score = 0;
  $("nextQuestion").onclick = null;
  nextRound();
});

$("soundToggle").addEventListener("click", () => {
  soundOn = !soundOn;
  $("soundToggle").textContent = soundOn ? "🔊" : "🔇";

  if (soundOn) tone();
});

updateProgress();
