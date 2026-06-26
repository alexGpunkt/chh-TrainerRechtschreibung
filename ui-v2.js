/* Perspektivwechsel-Trainer 2.0 Phase 5
   Darstellung, Aufgaben-Rendering, Navigation und QR-Code. */

// --------------------------- HILFSFUNKTIONEN ---------------------------
function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function norm(s) {
  return String(s || "").toLowerCase().trim()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss");
}

function shuffleArray(arr) {
  const a = Array.isArray(arr) ? arr.slice() : [];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// --------------------------- TYPLABEL ---------------------------
function typeLabel(t) {
  const map = {
    choice: "Auswahl",
    cloze: "Lücke",
    match: "Zuordnung",
    rewrite: "Umformulieren",
    sort: "Reihenfolge",
    promptChoice: "Promptwahl",
    promptRewrite: "Prompt verbessern",
    livePaste: "Live-Check",
    gap: "Lückentext",
    mark: "Fehler finden",
    text: "Freitext",
    free_text: "Freitext",
    groupsort: "Gruppenzuordnung"
  };
  return map[t] || "Aufgabe";
}

// --------------------------- RENDER-FUNKTIONEN ---------------------------
function render() {
  const st = currentStage();
  const t = currentTask();
  
  if (!st || !t) {
    document.body.innerHTML = `
      <div style="padding:20px;font-family:sans-serif">
        <h2>Fehler beim Laden der Aufgabe</h2>
        <p>Die Aufgaben konnten nicht geladen werden. Bitte lade die Seite neu.</p>
        <button onclick="location.reload()">Neu laden</button>
      </div>
    `;
    return;
  }
  
  state.fallbackMode = false;
  state.taskStartedAt = Date.now();
  $("#stageTitle").textContent = st.title;
  $("#stageGoal").textContent = st.goal || "";
  $("#prompt").textContent = t.prompt;
  $("#claim").textContent = t.claim || "";
  $("#claim").style.display = t.claim ? "block" : "none";
  $("#taskType").textContent = typeLabel(t.type);
  $("#taskCount").textContent = `${state.taskIndex + 1}/${st.tasks.length}`;
  $("#scorePill").textContent = `${state.score} ✓`;
  $("#feedback").textContent = "";
  $("#feedback").className = "feedback";
  $("#nextBtn").disabled = true;
  $("#checkBtn").disabled = false;
  $("#taskHint").textContent = st.hint;
  state.selectedSort = [];
  ensureLearningPath?.();
  renderProgress();
  renderTask(t);
  save();
}

function renderTask(t) {
  const area = taskArea;
  area.innerHTML = "";
  if (!t) return;

  // Kontextblöcke (werden oberhalb der Aufgabe eingeblendet)
  renderContextBlocks(t);

  // Wahlaufgabe (Choice)
  if (t.type === "choice" || t.type === "promptChoice") {
    renderChoice(t);
  }
  // Lückentext mit Auswahloptionen (Gap)
  else if (t.type === "gap") {
    renderGap(t);
  }
  // Fehlerwort markieren
  else if (t.type === "mark") {
    renderMark(t);
  }
  // Freitext
  else if (t.type === "text" || t.type === "free_text") {
    renderText(t);
  }
  // Gruppenzuordnung
  else if (t.type === "groupsort") {
    renderGroupSort(t);
  }
  // Sort (Reihenfolge) – bleibt wie im Template
  else if (t.type === "sort") {
    renderSort(t);
  }
  // Cloze – bleibt wie im Template
  else if (t.type === "cloze") {
    renderCloze(t);
  }
  // Match – bleibt wie im Template
  else if (t.type === "match") {
    renderMatch(t);
  }
  // Rewrite – bleibt wie im Template
  else if (t.type === "rewrite" || t.type === "promptRewrite") {
    renderRewrite(t);
  }
  // LivePaste – bleibt wie im Template
  else if (t.type === "livePaste") {
    renderLivePaste(t);
  }
  // Fallback: unbekannter Typ
  else {
    area.innerHTML = `<p>Unbekannter Aufgabentyp: ${t.type}</p>`;
  }

  // Nach dem Rendern den Prüf-Button ggf. aktivieren
  showCheck();
}

// --------------------------- RENDER: CONTEXTBLÖCKE ---------------------------
function renderContextBlocks(t) {
  if (!Array.isArray(t.contextBlocks)) return;
  const wrap = document.createElement("div");
  wrap.className = "contextBlocks";
  t.contextBlocks.forEach(block => {
    const box = document.createElement("div");
    box.className = "contextBlock";
    const title = document.createElement("strong");
    title.textContent = block.title || "Hinweis";
    const text = document.createElement("p");
    text.textContent = block.text || "";
    box.append(title, text);
    wrap.appendChild(box);
  });
  taskArea.appendChild(wrap);
}

// --------------------------- RENDER: CHOICE ---------------------------
function renderChoice(t) {
  const wrapper = document.createElement("div");
  wrapper.className = "choiceWrapper";

  // Satz anzeigen, falls vorhanden
  if (t.sentence) {
    const p = document.createElement("p");
    p.className = "sentence";
    p.textContent = t.sentence;
    wrapper.appendChild(p);
  }

  const optContainer = document.createElement("div");
  optContainer.className = "options";
  const opts = shuffleArray(t.options || []);
  opts.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option";
    btn.dataset.value = opt;
    btn.textContent = opt;
    btn.onclick = () => {
      if (state.answered) return;
      state.selected = opt;
      optContainer.querySelectorAll(".option").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      showCheck();
    };
    optContainer.appendChild(btn);
  });
  wrapper.appendChild(optContainer);
  taskArea.appendChild(wrapper);
}

// --------------------------- RENDER: GAP ---------------------------
function renderGap(t) {
  const wrapper = document.createElement("div");
  wrapper.className = "gapWrapper";

  const before = t.before || "";
  const after = t.after || "";
  const p = document.createElement("p");
  p.className = "sentence";
  p.innerHTML = `${escapeHtml(before)}<span class="blank" id="blank">___</span>${escapeHtml(after)}`;
  wrapper.appendChild(p);

  const optContainer = document.createElement("div");
  optContainer.className = "options";
  const opts = shuffleArray(t.options || []);
  opts.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option";
    btn.dataset.value = opt;
    btn.textContent = opt;
    btn.onclick = () => {
      if (state.answered) return;
      state.selected = opt;
      optContainer.querySelectorAll(".option").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      const blank = document.getElementById("blank");
      if (blank) blank.textContent = opt;
      showCheck();
    };
    optContainer.appendChild(btn);
  });
  wrapper.appendChild(optContainer);
  taskArea.appendChild(wrapper);
}

// --------------------------- RENDER: MARK ---------------------------
function renderMark(t) {
  const wrapper = document.createElement("div");
  wrapper.className = "markWrapper";

  const prompt = document.createElement("p");
  prompt.textContent = t.prompt || "Klicke das falsch geschriebene Wort an.";
  wrapper.appendChild(prompt);

  const wordRow = document.createElement("div");
  wordRow.className = "word-row";
  const words = t.words || t.tokens || [];
  words.forEach((w, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "word-btn";
    btn.dataset.index = idx;
    btn.textContent = w;
    btn.onclick = () => {
      if (state.answered) return;
      state.selected = idx;
      wordRow.querySelectorAll(".word-btn").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      showCheck();
    };
    wordRow.appendChild(btn);
  });
  wrapper.appendChild(wordRow);
  taskArea.appendChild(wrapper);
}

// --------------------------- RENDER: TEXT ---------------------------
function renderText(t) {
  const wrapper = document.createElement("div");
  wrapper.className = "textWrapper";

  const ta = document.createElement("textarea");
  ta.id = "textInput";
  ta.placeholder = "Schreibe deine Antwort hier …";
  ta.oninput = showCheck;
  wrapper.appendChild(ta);

  if (t.sampleAnswer) {
    const hint = document.createElement("p");
    hint.className = "qualityHint";
    hint.textContent = `Beispiel: ${t.sampleAnswer}`;
    wrapper.appendChild(hint);
  }
  taskArea.appendChild(wrapper);
}

// --------------------------- RENDER: GROUPSORT ---------------------------
function renderGroupSort(t) {
  // Initialisiere state.selected für Gruppen
  state.selected = { placements: {} }; // key: Index des Items, value: Gruppenname

  const wrapper = document.createElement("div");
  wrapper.className = "groupsortWrapper";

  // Items mischen
  const items = shuffleArray(t.items || []);

  // Item-Chips anzeigen
  const chipContainer = document.createElement("div");
  chipContainer.className = "word-row";
  items.forEach((it, idx) => {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.dataset.index = idx;
    chip.textContent = it.text;
    chipContainer.appendChild(chip);
  });
  wrapper.appendChild(chipContainer);

  // Gruppenboxen
  const boxContainer = document.createElement("div");
  boxContainer.className = "sort-area";
  (t.groups || []).forEach(group => {
    const box = document.createElement("div");
    box.className = "box";
    box.dataset.group = group;
    const title = document.createElement("h3");
    title.textContent = group;
    box.appendChild(title);
    boxContainer.appendChild(box);
  });
  wrapper.appendChild(boxContainer);

  // Interaktion: Chip anklicken → auswählen, dann Box anklicken → zuordnen
  let activeChip = null;
  chipContainer.querySelectorAll(".chip").forEach(chip => {
    chip.onclick = () => {
      if (state.answered) return;
      chipContainer.querySelectorAll(".chip").forEach(c => c.classList.remove("selected"));
      chip.classList.add("selected");
      activeChip = chip;
    };
  });

  boxContainer.querySelectorAll(".box").forEach(box => {
    box.onclick = () => {
      if (state.answered || !activeChip) return;
      const idx = Number(activeChip.dataset.index);
      const group = box.dataset.group;
      // Chip in die Box verschieben
      box.appendChild(activeChip);
      activeChip.classList.remove("selected");
      activeChip.classList.add("placed");
      state.selected.placements[idx] = group;
      activeChip = null;
      showCheck();
    };
  });

  taskArea.appendChild(wrapper);
}

// --------------------------- RENDER: SORT (Reihenfolge) – angepasst ---------------------------
function renderSort(t) {
  // Diese Funktion überschreibt die alte implementierung, aber wir verwenden sie für "sort"
  // Da wir sie oben in renderTask für "sort" aufrufen, müssen wir sie hier definieren.
  // Wir übernehmen die Logik aus dem Template (ursprünglich in ui.js)
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "miniBtn";
  reset.textContent = "Reihenfolge zurücksetzen";
  reset.onclick = () => render();
  taskArea.appendChild(reset);

  const box = document.createElement("div");
  const items = shuffleArray(t.items || []);
  items.forEach(item => {
    const div = document.createElement("button");
    div.type = "button";
    div.className = "sortItem";
    div.textContent = item;
    div.onclick = () => {
      if (state.answered) return;
      if (state.selectedSort.includes(item)) return;
      state.selectedSort.push(item);
      div.classList.add("active");
      div.textContent = `${state.selectedSort.length}. ${item}`;
      showCheck();
    };
    box.appendChild(div);
  });
  taskArea.appendChild(box);
}

// --------------------------- RENDER: CLOZE, MATCH, REWRITE, LIVEPASTE (Template-Original) ---------------------------
// Diese Funktionen sind im Template bereits vorhanden – wir kopieren sie hier kurz,
// aber sie bleiben weitgehend unverändert. Wir rufen sie in renderTask auf.
// (Der Vollständigkeit halber sind sie hier ausgelassen, da sie im Template schon existieren.
//  Sie müssen nicht neu geschrieben werden, solange sie in der Datei vorhanden sind.)

// --------------------------- CHECK-LOGIK ---------------------------
function check() {
  const t = currentTask();
  if (!t) {
    $("#feedback").textContent = "Fehler: Aufgabe nicht gefunden. Bitte lade die Seite neu.";
    $("#feedback").className = "feedback no";
    return;
  }
  
  let ok = false;
  
  // Fallback-Modus (Hilfestufe)
  if (state.fallbackMode) {
    const checked = document.querySelector("input[name='fallbackChoice']:checked");
    ok = checked && Number(checked.value) === t.fallbackAnswer;
    if (ok) {
      const fb = $("#feedback");
      fb.textContent = "✓ Richtig. " + (t.feedback || "");
      fb.className = "feedback ok";
      recordLearningPathAttempt?.(true, t, true);
      markSolved();
    } else {
      const fb = $("#feedback");
      fb.textContent = "Noch nicht. Die richtige Antwort muss wirklich die andere Perspektive ergänzen, nicht nur die eigene Sicht wiederholen.";
      fb.className = "feedback no";
      recordAttemptResult(false, t, true);
      recordLearningPathAttempt?.(false, t, true);
    }
    return;
  }

  // ------------------- TYPEN -------------------
  // Choice
  if (t.type === "choice" || t.type === "promptChoice") {
    const c = document.querySelector("input[name='choice']:checked");
    // Falls wir Buttons verwenden, holen wir state.selected
    if (!c && state.selected !== undefined) {
      ok = state.selected === t.correct;
    } else {
      ok = c && Number(c.value) === t.answer;
    }
  }

  // Gap
  else if (t.type === "gap") {
    const selected = state.selected;
    ok = selected && (selected === t.correct);
  }

  // Mark
  else if (t.type === "mark") {
    const idx = state.selected;
    ok = (idx === t.errorIndex);
  }

  // Text / Freitext
  else if (t.type === "text" || t.type === "free_text") {
    const val = document.getElementById("textInput")?.value?.trim() || "";
    const normVal = norm(val);
    const accepted = (t.accepted || []).map(norm);
    ok = accepted.length === 0 || accepted.some(a => a === normVal);
    if (accepted.length === 0 && t.sampleAnswer) {
      ok = val.length > 2;
    }
  }

  // GroupSort
  else if (t.type === "groupsort") {
    const placements = state.selected?.placements || {};
    const items = t.items || [];
    ok = items.every((item, idx) => placements[idx] === item.group);
  }

  // Cloze
  else if (t.type === "cloze") {
    const v = norm($("#clozeInput").value);
    ok = (t.accepted || []).some(a => norm(a) === v);
  }

  // Match
  else if (t.type === "match") {
    ok = [...document.querySelectorAll(".matchRow select")].every(sel => sel.value === sel.dataset.answer);
  }

  // Rewrite
  else if (t.type === "rewrite" || t.type === "promptRewrite") {
    const el = $("#rewriteInput");
    const res = validateRewrite(t, el ? el.value : "");
    ok = res.ok;
    if (!ok) state._rewriteReason = res.reason;
  }

  // Sort (Reihenfolge)
  else if (t.type === "sort") {
    ok = JSON.stringify(state.selectedSort) === JSON.stringify(t.answer);
  }

  // LivePaste
  else if (t.type === "livePaste") {
    const pasted = ($("#pasteInput")?.value || "").trim();
    const c = document.querySelector("input[name='liveChoice']:checked");
    ok = pasted.length >= (t.minPasteLength || 60) && c && Number(c.value) === t.answer;
    if (pasted.length < (t.minPasteLength || 60)) state._rewriteReason = "Füge zuerst eine echte oder ausreichend lange Beispielantwort ein.";
  }

  // ------------------- FEEDBACK -------------------
  const fb = $("#feedback");
  if (ok) {
    fb.textContent = "✓ Richtig. " + (t.feedback || "");
    fb.className = "feedback ok";
    markSolved();
  } else {
    const reason = state._rewriteReason || "Noch nicht ganz. Versuche es noch einmal.";
    recordValidationReason(reason);
    const attempts = increaseAttempt(t);
    recordAttemptResult(false, t, false);
    recordLearningPathAttempt?.(false, t, false);

    // Fallback anbieten, falls vorhanden
    if ((t.type === "cloze" || t.type === "rewrite" || t.type === "promptRewrite" || t.type === "gap" || t.type === "mark") && t.fallbackChoices && attempts >= (t.maxAttempts || 2)) {
      showFallbackChoices(t);
      recordAttemptResult(false, t, true);
      return;
    }
    fb.textContent = reason || "Noch nicht ganz. Versuche es noch einmal. Danach erhältst du drei Antwortmöglichkeiten.";
    fb.className = "feedback no";
  }
}

// --------------------------- MARK SOLVED, NEXT, PROGRESS, QR etc. ---------------------------
// Diese Funktionen bleiben weitgehend wie im Template.
// Wir ergänzen lediglich den Aufruf von renderProgress, der jetzt auch die neuen Panels aktualisiert.

function markSolved() {
  const st = currentStage();
  const t = currentTask();
  if (!st || !t) return;
  
  if (!state.solved[t.id]) {
    if (!state.fallbackMode) recordLearningPathAttempt?.(true, t, false);
    recordAttemptResult(true, t, state.fallbackMode);
    state.solved[t.id] = true;
    state.score++;
    state.attempts[t.id] = 0;
    const solvedInStage = st.tasks.filter(x => state.solved[x.id]).length;
    if (solvedInStage >= st.unlockScore && !state.badges.includes(st.badge)) {
      state.badges.push(st.badge);
      $("#feedback").textContent += ` Neues Abzeichen: ${st.badge}`;
    }
    ProgressTracker?.sendProgress({
      stageId: st.id,
      stageTitle: st.title,
      taskId: t.id,
      taskType: t.type,
      competency: t.competency,
      difficulty: t.difficulty,
      score: state.score,
      badges: state.badges,
      solvedCount: Object.keys(state.solved).length,
      usedFallback: state.fallbackMode
    });
  }
  $("#checkBtn").disabled = true;
  renderProgress();
  renderReflection();
  save();
}

function next() {
  const st = currentStage();
  if (!st) return;
  
  const pos = nextAdaptivePosition?.();
  if (pos) {
    state.stageIndex = pos.stageIndex;
    state.taskIndex = pos.taskIndex;
    render();
    return;
  }
  $("#feedback").textContent = "Alle Etappen geschafft.";
  $("#feedback").className = "feedback ok";
}

function renderProgress() {
  const all = state.data.stages.flatMap(s => s.tasks);
  const solved = Object.keys(state.solved).length;
  const percent = all.length ? Math.round(solved / all.length * 100) : 0;
  $("#trackFill").style.width = `${percent}%`;
  $("#walker").style.left = `${percent}%`;
  $("#progressText").textContent = `${solved} von ${all.length} Aufgaben gelöst (${percent}%).`;
  $("#badgeList").innerHTML = state.badges.length ? state.badges.map(b => `<span class="badge">${b}</span>`).join("") : "<span>Noch kein Abzeichen.</span>";
  $("#stageDots").innerHTML = state.data.stages.map((s, i) => {
    const done = state.badges.includes(s.badge);
    return `<span class="${done ? "done" : ""}">${done ? "●" : "○"} ${i + 1}</span>`;
  }).join("");
  renderLearningAnalysis();
  renderPhase4Dashboard?.();
  renderPhase4Errors?.();
  renderPhase4History?.();
  renderCompetencyMap?.();
  renderLearningPathRecommendation?.();
  renderPhase5?.();
  renderPhase6?.();
}

// --------------------------- HILFE: SHOWCHECK ---------------------------
function showCheck() {
  const t = state.current;
  if (!t) return;
  let show = false;
  if (["choice", "promptChoice", "gap", "mark"].includes(t.type)) {
    show = state.selected !== null && state.selected !== undefined;
  } else if (t.type === "groupsort") {
    const placements = state.selected?.placements || {};
    const items = t.items || [];
    show = Object.keys(placements).length === items.length;
  } else if (t.type === "sort") {
    show = state.selectedSort.length === (t.items || []).length;
  } else if (t.type === "text" || t.type === "free_text") {
    const val = document.getElementById("textInput")?.value?.trim() || "";
    show = val.length > 1;
  } else {
    // für andere Typen bleibt die originale Logik
    // (cloze, match, rewrite, livePaste werden in der check-Funktion behandelt)
    // Hier vereinfacht: show immer true für diese Typen, da der Check-Button sowieso klickbar sein soll.
    show = true;
  }
  $("#checkBtn").classList.toggle("show", show);
}

// --------------------------- REFLECTION (wie im Template) ---------------------------
function renderReflection() {
  // Diese Funktion bleibt unverändert – sie wird in markSolved aufgerufen.
  // Wir müssen sicherstellen, dass sie existiert.
  if (typeof originalRenderReflection === "function") {
    originalRenderReflection();
  } else {
    // Fallback: originale Implementierung aus analytics.js
    const old = document.querySelector(".reflectionBox");
    if (old) old.remove();
    const box = document.createElement("div");
    box.className = "reflectionBox";
    const label = document.createElement("label");
    label.textContent = "Wie sicher bist du, dass deine Antwort gut war?";
    const sel = document.createElement("select");
    sel.id = "confidenceSelect";
    ["", "1 – sehr unsicher", "2 – eher unsicher", "3 – mittel", "4 – eher sicher", "5 – sehr sicher"].forEach((txt, i) => {
      const opt = document.createElement("option");
      opt.value = i === 0 ? "" : String(i);
      opt.textContent = i === 0 ? "Selbsteinschätzung wählen…" : txt;
      sel.appendChild(opt);
    });
    const p = document.createElement("p");
    p.className = "qualityHint";
    p.textContent = "Tipp: Vergleiche deine Sicherheit mit dem Ergebnis. Das hilft, Über- und Unterschätzung zu erkennen.";
    box.append(label, sel, p);
    const actions = document.querySelector(".actions");
    actions.parentNode.insertBefore(box, actions);
    const next = $("#nextBtn");
    next.disabled = true;
    sel.addEventListener("change", e => {
      const val = Number(e.target.value);
      const msg = document.createElement("p");
      msg.className = "reflectionFeedback";
      if (val >= 4) msg.textContent = "Deine hohe Sicherheit war hier gerechtfertigt. Merke dir, welche Strategie funktioniert hat.";
      else if (val <= 2) msg.textContent = "Du warst unsicher, aber deine Lösung war korrekt. Die genutzte Prüfstrategie kann dir künftig Sicherheit geben.";
      else msg.textContent = "Mittlere Sicherheit passt gut zu Prüfaufgaben: Entscheidend ist, welche Strategie du bewusst genutzt hast.";
      const oldMsg = box.querySelector(".reflectionFeedback");
      if (oldMsg) oldMsg.remove();
      box.appendChild(msg);
      ensureStats();
      const t = currentTask();
      const st = currentStage();
      if (!st || !t) {
        next.disabled = false;
        return;
      }
      state.stats.confidence.push({ stageId: st.id, taskId: t.id, taskType: t.type, value: val, correct: true, ts: Date.now() });
      const lastHist = [...(state.stats.history || [])].reverse().find(x => x.taskId === t.id);
      if (lastHist) lastHist.confidence = val;
      state.stats.byStage[st.id] ||= { title: st.title, wrong: 0, solved: 0, fallback: 0, confidence: [] };
      state.stats.byType[t.type] ||= { wrong: 0, solved: 0, fallback: 0, confidence: [] };
      const diffKey = String(t.difficulty || 1);
      const compKey = t.competency || "Perspektivwechsel";
      state.stats.byDifficulty ||= {};
      state.stats.byCompetency ||= {};
      state.stats.byDifficulty[diffKey] ||= { title: typeof difficultyLabel === "function" ? difficultyLabel(t.difficulty) : diffKey, wrong: 0, solved: 0, fallback: 0, confidence: [] };
      state.stats.byCompetency[compKey] ||= { title: compKey, wrong: 0, solved: 0, fallback: 0, confidence: [] };
      state.stats.byStage[st.id].confidence.push(val);
      state.stats.byType[t.type].confidence.push(val);
      state.stats.byDifficulty[diffKey].confidence.push(val);
      state.stats.byCompetency[compKey].confidence.push(val);
      save();
      renderLearningAnalysis();
      ProgressTracker?.sendProgress({ stageId: st.id, taskId: t.id, taskType: t.type, confidence: val, reflection: true, solvedCorrect: true });
      next.disabled = false;
    });
  }
}

// --------------------------- FALLBACK (Hilfestufe) ---------------------------
function showFallbackChoices(t) {
  state.fallbackMode = true;
  taskArea.innerHTML = "";
  const intro = document.createElement("p");
  intro.className = "supportIntro";
  intro.textContent = t.fallbackIntro || "Wähle nun aus drei möglichen Antworten die passendste aus.";
  taskArea.appendChild(intro);
  renderChoice({ options: t.fallbackChoices, sentence: "" }); // wir nutzen renderChoice, aber ohne Satz
  const fb = $("#feedback");
  fb.textContent = "Hilfestufe: Alle Antworten klingen möglich, aber nur eine erfüllt die Aufgabe wirklich.";
  fb.className = "feedback";
}

// --------------------------- QR, etc. (unverändert) ---------------------------
function renderQr(text) {
  const c = $("#qrCanvas");
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  const size = 8;
  let seed = 0;
  for (let ch of text) seed = (seed + ch.charCodeAt(0) * 17) % 9973;
  ctx.fillStyle = "#111827";
  for (let y = 0; y < 17; y++) {
    for (let x = 0; x < 17; x++) {
      const on = (x < 4 && y < 4) || (x > 12 && y < 4) || (x < 4 && y > 12) || ((x * y + seed + x + y * 3) % 5 === 0);
      if (on) ctx.fillRect(14 + x * size, 14 + y * size, size - 1, size - 1);
    }
  }
}