# CHH Lern-Trainer – Template

Dieses Template basiert auf dem **Perspektivwechsel-Trainer v2.0 Phase 6** (Campus Hannah Höch).  
Es enthält die vollständige Infrastruktur: Layout, alle Aufgabentypen, Lernpfad-Logik, Analytics, Lehrerdashboard, Export und Tracker.

**Um einen neuen Trainer zu erstellen, muss nur eine einzige Datei angepasst werden: `tasks.json`.**

---

## Schnellstart

1. Diesen Ordner kopieren und umbenennen (z. B. `trainer-chemie-metalle`)
2. `tasks.json` öffnen und eigene Inhalte eintragen (alle `TRAINER-TITEL`, `Etappe 1 …` usw. ersetzen)
3. Optional: Emoji-Icon und `<title>` in `index.html` anpassen (markiert mit `<!-- TEMPLATE: ... -->`)
4. Auf GitHub Pages deployen oder lokal testen

---

## Dateienübersicht

| Datei | Zweck | Anpassen? |
|---|---|---|
| **`tasks.json`** | **Alle Inhalte: Titel, Etappen, Aufgaben** | **✅ Ja – immer** |
| `index.html` | HTML-Grundgerüst, Titel/Icon | Nur Titel + Icon |
| `style.css` | Gesamtes Design und Layout | Nein |
| `app.js` | Start, Events, Titel aus meta laden | Nein |
| `storage.js` | Zustand, LocalStorage | Nein |
| `ui-v2.js` | Rendering aller Aufgabentypen | Nein |
| `task-model.js` | Normalisierung, Rückwärtskompatibilität | Nein |
| `validation.js` | Prüflogik für freie Eingaben (rewrite) | Nein |
| `analytics.js` | Lernverlauf, Dashboard, Fehleranalyse | Nein |
| `learning-path.js` | Adaptiver Lernpfad | Nein |
| `tutor.js` | KI-Tutor-Empfehlungen | Nein |
| `tracker.js` | Progress-Tracking zum Lehrerdashboard | Nein |
| `teacher.js` | Lehrerdashboard-Rendering | Nein |
| `export.js` | JSON/CSV-Export | Nein |
| `classes.js` | Klassenverwaltung | Nein |
| `students.js` | Schülerprofile | Nein |
| `users.js` | Benutzerverwaltung | Nein |
| `reports.js` | Berichte | Nein |

---

## tasks.json – Struktur

```json
{
  "meta": {
    "title": "Trainer-Titel",          // Wird als Seitentitel + App-Titel angezeigt
    "version": "2.0-phase6",
    "qrTarget": "https://...",          // URL für QR-Code im Menü
    "taskModelVersion": "3.0",
    "subject": "Fach",
    "grade": "Klasse",
    "author": "Lehrkraft",
    "school": "Campus Hannah Höch"
  },
  "stages": [ /* Etappen-Array */ ]
}
```

### Etappe

```json
{
  "id": "etappe-0",           // Eindeutige ID (keine Leerzeichen)
  "title": "Etappe 1 – ...",  // Anzeigename
  "badge": "⭐ Abzeichen",    // Emoji + Name des Abzeichens
  "goal": "Lernziel ...",     // Angezeigt im Menü
  "hint": "Tipp ...",         // Angezeigt im Menü während dieser Etappe
  "unlockScore": 2,            // Wie viele Aufgaben zum Freischalten des Abzeichens
  "competency": "...",         // Kernkompetenz
  "tasks": [ /* Aufgaben-Array */ ]
}
```

---

## Aufgabentypen

Alle Typen können in einer Aufgabe mit diesen Feldern ergänzt werden:

```json
"competency": "Kompetenz dieser Aufgabe",
"difficulty": 1,               // 1 = Basis, 2 = Aufbau, 3 = Transfer
"estimatedTime": 3,            // Geschätzte Bearbeitungszeit in Minuten
"reflectionPrompt": "...",     // Reflexionsfrage nach Lösung
"teacherNote": "...",          // Hinweis für Lehrkraft im Dashboard
"tags": ["tag1", "tag2"],      // Optionale Tags
"contextBlocks": [             // Optionale Kontext-Kästchen über der Aufgabe
  { "title": "Beispiel", "text": "Beschreibung" }
]
```

---

### `choice` – Einfachauswahl

```json
{
  "id": "e0-z1",
  "type": "choice",
  "prompt": "Aufgabenstellung",
  "claim": "Optionaler Behauptungstext",
  "options": ["Antwort A", "Antwort B", "Antwort C"],
  "answer": 0,        // Index der richtigen Antwort (0 = erste)
  "feedback": "Erklärung"
}
```

---

### `promptChoice` – Auswahl mit Prompt-Fokus

Identisch mit `choice`, aber mit Label „Promptwahl" angezeigt. Ideal für KI/Prompt-Themen.

---

### `cloze` – Lückentext

```json
{
  "type": "cloze",
  "prompt": "Aufgabenstellung",
  "text": "Satz mit ___ als Lücke.",
  "accepted": ["Lösung", "alternative"],   // Alle akzeptierten Antworten
  "feedback": "Erklärung",
  "fallbackChoices": ["Option A", "Option B", "Option C"],
  "fallbackAnswer": 1,
  "maxAttempts": 2
}
```

---

### `match` – Zuordnung

```json
{
  "type": "match",
  "prompt": "Ordne zu.",
  "pairs": [
    ["Begriff A", "Erklärung A"],
    ["Begriff B", "Erklärung B"]
  ],
  "feedback": "Alles korrekt!"
}
```

---

### `sort` – Reihenfolge

```json
{
  "type": "sort",
  "prompt": "Bringe in die richtige Reihenfolge.",
  "items": ["Schritt 3", "Schritt 1", "Schritt 2"],
  "answer": ["Schritt 1", "Schritt 2", "Schritt 3"],
  "feedback": "Korrekte Reihenfolge!"
}
```

---

### `rewrite` – Freie Umformulierung

```json
{
  "type": "rewrite",
  "prompt": "Formuliere um so, dass [Kriterium] erfüllt ist.",
  "claim": "Originaltext",
  "rewriteHint": "Hinweis, was beachtet werden soll.",
  "minLength": 25,
  "mustContainAny": ["schlüsselwort"],
  "mustNotContain": ["verbotenes_wort"],
  "mustContainQuestionWord": false,
  "fallbackChoices": ["Option A", "Option B", "Option C"],
  "fallbackAnswer": 1,
  "maxAttempts": 2,
  "feedback": "Gut gemacht!"
}
```

**Validierungsfelder für `rewrite`:**
- `minLength` – Mindestlänge der Eingabe
- `mustContainAny` – Mind. eines dieser Wörter muss vorkommen
- `mustNotContain` – Keines dieser Wörter darf vorkommen
- `mustContainQuestionWord` – Muss Fragewort enthalten (true/false)
- `mustContainAlternativeExplanations` – Muss Alternativen fordern (true/false)
- `mustContainClaimTermAny` – Mind. einer dieser Begriffe aus der These

---

### `promptRewrite` – Prompt verbessern

Identisch mit `rewrite`, aber Label „Prompt verbessern". Für KI/Prompt-Themen.

---

### `livePaste` – Live-Check mit KI

```json
{
  "type": "livePaste",
  "prompt": "Aufgabenstellung",
  "copyPrompt": "Text, den Schüler:innen in eine KI einfügen sollen.",
  "evaluationQuestion": "Wie bewertest du die KI-Antwort?",
  "minPasteLength": 60,
  "options": ["Gut", "Mittel", "Schlecht"],
  "answer": 1,
  "feedback": "Erklärung"
}
```

---

## Hinweise

- **Abzeichen-Emoji**: Jede Etappe bekommt ein `badge`-Emoji. Empfehlung: passend zum Fach wählen.
- **`unlockScore`**: Wie viele Aufgaben müssen gelöst sein, damit das Abzeichen vergeben wird. Typisch: 60–80 % der Aufgaben.
- **IDs**: Alle `id`-Werte müssen eindeutig sein. Empfehlung: `etappe-0-z1`, `etappe-0-z2`, usw.
- **Rückwärtskompatibilität**: Felder wie `competency`, `difficulty`, `estimatedTime` werden automatisch ergänzt falls nicht angegeben.
- **Tracker**: `tracker.js` enthält `DASHBOARD_ENDPOINT` – dort die Supabase-URL eintragen für Live-Monitoring.

---

## Beispiel-Trainer auf Basis dieses Templates

- `chh-TrainerReverseArgumentation` – Perspektivwechsel / KI-Prompting
- *(weiterer Trainer)* – Chemie: Metalle
- *(weiterer Trainer)* – Mathematik: Geometrie
