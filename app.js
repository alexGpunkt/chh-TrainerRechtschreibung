/* CHH Lern-Trainer – Template
   Schlanker Einstiegspunkt: Laden, Events binden, Anwendung starten.
   
   ANPASSEN: Nur tasks.json muss für neue Trainer ausgetauscht werden.
   Alle anderen Dateien bleiben unverändert. */

async function init() {
  try {
    const r = await fetch("tasks.json");
    if (!r.ok) throw new Error("tasks.json konnte nicht geladen werden");
    state.data = normalizeCourseData(await r.json());

    if (!state.data?.stages?.length) throw new Error("Keine Etappen gefunden");

    // Titel aus Meta dynamisch setzen
    const meta = state.data.meta || {};
    if (meta.title) {
      document.title = meta.title;
      const appTitle = document.getElementById("appTitle");
      if (appTitle) appTitle.textContent = meta.title;
    }

    initUserState?.();
    loadSaved();

    if (!validateStateIndices()) {
      state.stageIndex = 0;
      state.taskIndex = 0;
    }

    renderQr(state.data.meta?.qrTarget || "");

    const ov = document.getElementById("loadingOverlay");
    if (ov) ov.style.display = "none";

    render();
    renderPhase5?.();
  } catch (err) {
    document.body.innerHTML = `
      <div style="padding:20px;font-family:sans-serif">
        <h2>Fehler beim Laden</h2>
        <p>${String(err)}</p>
        <button onclick="location.reload()">Neu laden</button>
      </div>
    `;
  }
}

function bindEvents() {
  $("#checkBtn").addEventListener("click", check);
  $("#nextBtn").addEventListener("click", next);
  $("#menuBtn").addEventListener("click", () => $("#drawer").classList.add("open"));
  $("#closeMenu").addEventListener("click", () => $("#drawer").classList.remove("open"));
  $("#openQrTarget").addEventListener("click", () => {
    const url = state.data?.meta?.qrTarget;
    if (url) window.open(url, "_blank");
    else alert("Kein QR-Ziel hinterlegt.");
  });
  $("#resetBtn").addEventListener("click", () => {
    localStorage.removeItem(typeof getCurrentStorageKey === "function" ? getCurrentStorageKey() : "pwTrainerState");
    location.reload();
  });
  document.getElementById("exportJsonBtn")?.addEventListener("click", () => exportData("json"));
  document.getElementById("exportCsvBtn")?.addEventListener("click", () => exportData("csv"));
}

bindEvents();
init();
