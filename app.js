const SOURCES = [
  "Nieto Alanis, L. A. (2026, junio 4). quizziz.mov [Captura local de Quizizz PT210P]. Archivo local del proyecto.",
  "Nieto Alanis, L. A. (2026, junio 4). transcripcion_quizizz_qc.csv [Bitacora de transcripcion y QC]. Archivo local del proyecto."
];

const state = {
  bank: [],
  deck: [],
  index: 0,
  selected: new Set(),
  checked: new Map(),
  studyMode: false
};

const nodes = {
  question: document.getElementById("questionText"),
  answers: document.getElementById("answers"),
  feedback: document.getElementById("feedback"),
  score: document.getElementById("scoreText"),
  progress: document.getElementById("progressText"),
  meter: document.getElementById("meterFill"),
  topic: document.getElementById("topicBadge"),
  variant: document.getElementById("variantBadge"),
  timecode: document.getElementById("timecode"),
  topics: document.getElementById("topicList"),
  bankCount: document.getElementById("bankCount")
};

const shuffle = (items) => [...items].sort(() => Math.random() - 0.5);

const normalize = (value) => value
  .toLowerCase()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[“”"'’]/g, "")
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

const parseCsvLine = (line) => {
  const cells = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === "\"") {
      if (quoted && line[i + 1] === "\"") {
        current += "\"";
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
};

const parseCsv = (text) => {
  const [headerLine, ...lines] = text.trim().split(/\r?\n/);
  const headers = parseCsvLine(headerLine);
  return lines.map((line) => {
    const values = parseCsvLine(line);
    return Object.fromEntries(headers.map((header, index) => [header, values[index] || ""]));
  });
};

const hasUnverifiedText = (row) => [
  row.pregunta_literal,
  row.opcion_a_literal,
  row.opcion_b_literal,
  row.opcion_c_literal,
  row.opcion_d_literal,
  row.opcion_e_literal,
  row.respuesta_verde_literal
].some((value) => /\[(pendiente|no visible|dudoso)/i.test(value));

const topicFor = (question) => {
  const q = normalize(question);
  if (q.includes("timecode") || q.includes("codigo de tiempo")) return "Timecode";
  if (q.includes("satellite")) return "Satellite";
  if (q.includes("video")) return "Video";
  if (q.includes("speedcal") || q.includes("sync")) return "Sync";
  if (q.includes("media composer") || q.includes("bin")) return "Media Composer";
  return "Post";
};

const cleanOptions = (row) => [
  row.opcion_a_literal,
  row.opcion_b_literal,
  row.opcion_c_literal,
  row.opcion_d_literal,
  row.opcion_e_literal
].filter((option) => option && !/^\[/.test(option));

const buildBank = (rows) => rows
  .filter((row) => row.estado_qc === "OK")
  .filter((row) => !hasUnverifiedText(row))
  .map((row) => {
    const correct = row.respuesta_verde_literal
      .split(";")
      .map((answer) => answer.trim())
      .filter(Boolean);
    return {
      id: row.contador_visible.replace(/[^a-zA-Z0-9]+/g, "-"),
      topic: topicFor(row.pregunta_literal),
      question: row.pregunta_literal,
      answers: cleanOptions(row),
      correct,
      note: row.notas_qc,
      source: `${row.contador_visible}, ${row.segundo_aprox}`,
      qcSource: SOURCES[1]
    };
  })
  .filter((item) => item.answers.length >= 2 && item.correct.length);

const buildDeck = () => {
  state.deck = shuffle(state.bank).map((item) => ({
    ...item,
    displayAnswers: shuffle(item.answers)
  }));
  state.index = 0;
  state.selected = new Set();
  state.checked.clear();
};

const card = () => state.deck[state.index];

const renderEmpty = (message = "Transcripcion literal pendiente") => {
  nodes.question.textContent = message;
  nodes.topic.textContent = "Video";
  nodes.variant.textContent = "Sin tarjetas";
  nodes.timecode.textContent = "000|00|000";
  nodes.answers.innerHTML = "";
  nodes.feedback.hidden = false;
  nodes.feedback.innerHTML = "<p>Solo se cargan filas marcadas OK, sin campos pendientes ni dudosos.</p>";
  nodes.score.textContent = "0/0";
  nodes.bankCount.textContent = "0 cards";
  nodes.progress.textContent = "Esperando banco verificado.";
  nodes.meter.style.height = "0";
  nodes.topics.innerHTML = "";
};

const renderTopics = () => {
  const topics = [...new Set(state.bank.map((item) => item.topic))];
  nodes.topics.innerHTML = "";
  topics.forEach((topic) => {
    const button = document.createElement("button");
    button.className = `track ${card()?.topic === topic ? "active" : ""}`;
    button.type = "button";
    button.textContent = topic;
    button.addEventListener("click", () => {
      const next = state.deck.findIndex((item) => item.topic === topic);
      if (next >= 0) {
        state.index = next;
        state.selected = new Set();
        render();
      }
    });
    nodes.topics.append(button);
  });
};

const isCorrectAnswer = (current, answer) =>
  current.correct.some((correct) => normalize(correct) === normalize(answer));

const selectionIsCorrect = (current, selected) => {
  const correct = current.correct.map(normalize).sort();
  const picked = [...selected].map(normalize).sort();
  return correct.length === picked.length && correct.every((value, index) => value === picked[index]);
};

const render = () => {
  if (!state.deck.length) {
    renderEmpty();
    return;
  }

  const current = card();
  const result = state.checked.get(current.id);
  const selected = result?.selected || state.selected;
  nodes.question.textContent = current.question;
  nodes.topic.textContent = current.topic;
  nodes.variant.textContent = current.correct.length > 1 ? "Multi" : "Single";
  nodes.timecode.textContent = `${String(state.index + 1).padStart(3, "0")}|OK|${String(state.deck.length).padStart(3, "0")}`;
  nodes.answers.innerHTML = "";

  (current.displayAnswers || current.answers).forEach((answer) => {
    const key = normalize(answer);
    const button = document.createElement("button");
    button.className = "answer";
    button.type = "button";
    button.textContent = answer;
    if (result) {
      if (isCorrectAnswer(current, answer)) button.classList.add("correct");
      if (result.selected.has(answer) && !isCorrectAnswer(current, answer)) button.classList.add("incorrect");
    } else if ([...selected].some((item) => normalize(item) === key)) {
      button.classList.add("selected");
    }
    button.addEventListener("click", () => {
      if (state.checked.has(current.id)) return;
      if (current.correct.length === 1) {
        state.selected = new Set([answer]);
        checkAnswer();
        return;
      }
      if ([...state.selected].some((item) => normalize(item) === key)) {
        state.selected = new Set([...state.selected].filter((item) => normalize(item) !== key));
      } else {
        state.selected.add(answer);
      }
      render();
    });
    nodes.answers.append(button);
  });

  renderFeedback(current, result);
  renderStatus();
  renderTopics();
};

const renderFeedback = (current, result) => {
  if (!result && !state.studyMode) {
    nodes.feedback.hidden = true;
    nodes.feedback.innerHTML = "";
    return;
  }
  nodes.feedback.hidden = false;
  nodes.feedback.innerHTML = `
    <p><strong>Correcta${current.correct.length > 1 ? "s" : ""}:</strong> ${current.correct.join("; ")}</p>
    <p>${current.note}</p>
    <p class="source-note">Fuente: ${current.source}. ${SOURCES[0]} ${current.qcSource}</p>
  `;
};

const renderStatus = () => {
  const done = [...state.checked.values()];
  const correct = done.filter((item) => item.correct).length;
  const pct = state.deck.length ? Math.round((done.length / state.deck.length) * 100) : 0;
  nodes.score.textContent = `${correct}/${done.length}`;
  nodes.bankCount.textContent = `${state.deck.length} cards`;
  nodes.progress.textContent = `${state.index + 1} de ${state.deck.length} tarjetas verificadas. ${pct}% revisado.`;
  nodes.meter.style.height = `${pct}%`;
};

const checkAnswer = () => {
  const current = card();
  if (!current || (!state.selected.size && !state.studyMode)) return;
  if (!state.checked.has(current.id)) {
    const selected = state.studyMode && !state.selected.size
      ? new Set(current.correct)
      : new Set(state.selected);
    state.checked.set(current.id, {
      selected,
      correct: selectionIsCorrect(current, selected)
    });
  }
  render();
};

const move = (delta) => {
  if (!state.deck.length) return;
  state.index = (state.index + delta + state.deck.length) % state.deck.length;
  state.selected = new Set();
  render();
};

document.getElementById("prevBtn").addEventListener("click", () => move(-1));
document.getElementById("nextBtn").addEventListener("click", () => move(1));
document.getElementById("checkBtn").addEventListener("click", checkAnswer);
document.getElementById("shuffleBtn").addEventListener("click", () => {
  state.deck = shuffle(state.deck).map((item) => ({
    ...item,
    displayAnswers: shuffle(item.answers)
  }));
  state.index = 0;
  state.selected = new Set();
  render();
});
document.getElementById("studyBtn").addEventListener("click", (event) => {
  state.studyMode = !state.studyMode;
  event.currentTarget.classList.toggle("active", state.studyMode);
  render();
});
document.getElementById("resetBtn").addEventListener("click", () => {
  buildDeck();
  render();
});

const dialog = document.getElementById("sourcesDialog");
document.getElementById("sourcesBtn").addEventListener("click", () => {
  const list = document.getElementById("sourceList");
  list.innerHTML = "";
  SOURCES.forEach((source) => {
    const item = document.createElement("li");
    item.textContent = source;
    list.append(item);
  });
  dialog.showModal();
});
document.getElementById("closeSourcesBtn").addEventListener("click", () => dialog.close());

const init = async () => {
  try {
    let csv = window.QC_CSV_DATA || "";
    try {
      const response = await fetch("transcripcion_quizizz_qc.csv");
      if (response.ok) csv = await response.text();
    } catch {
      // The embedded fallback keeps the deck usable from file://.
    }
    if (!csv) throw new Error("No se pudo leer el CSV ni el respaldo embebido.");
    const rows = parseCsv(csv);
    state.bank = buildBank(rows);
    buildDeck();
    render();
  } catch (error) {
    renderEmpty("No se pudo cargar transcripcion_quizizz_qc.csv");
    nodes.feedback.innerHTML = `<p>${error.message}</p><p>Publica index.html, styles.css, app.js, qc-data.js y transcripcion_quizizz_qc.csv juntos.</p>`;
  }
};

init();
