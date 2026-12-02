/**
 * app.js — Interactive UI Controller
 * Coordinates Prompt Lab, Case Studies Explorer, Scrum/FDD/ASD/XP Studio, and Lab Report.
 */

(function () {
  "use strict";

  const STORAGE_KEY = "prompt_eng_lab_state_v1";

  const defaultState = {
    theme: "light",
    promptsRun: 0,
    scoreSum: 0,
    questionsAnswered: 0,
    reviewsVerified: 0,
    challengeIndex: 0,
    scrumBoard: JSON.parse(JSON.stringify(window.LAB_DATA.agileMethodologies.scrum.initialBoard)),
    retroNotes: [
      "Clear constraints (e.g., 'in 150 words', 'two everyday examples') dramatically improved consistency."
    ],
    asdHistory: []
  };

  let state = loadState();
  let currentResult = null;
  let currentPresetObj = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return Object.assign({}, defaultState, JSON.parse(raw));
      }
    } catch (e) { /* ignore storage errors */ }
    return JSON.parse(JSON.stringify(defaultState));
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore storage errors */ }
  }

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Lightweight safe Markdown-to-HTML formatter for generated outputs
  function renderMarkdown(md) {
    const lines = escHtml(md).split("\n");
    let html = "";
    let inUl = false;
    let inOl = false;

    function closeLists() {
      if (inUl) { html += "</ul>"; inUl = false; }
      if (inOl) { html += "</ol>"; inOl = false; }
    }

    function inlineFmt(text) {
      return text
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\*([^*]+)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code>$1</code>");
    }

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        closeLists();
        continue;
      }
      if (line.startsWith("### ")) {
        closeLists();
        html += `<h3>${inlineFmt(line.slice(4))}</h3>`;
      } else if (line.startsWith("&gt; ")) {
        closeLists();
        html += `<blockquote>${inlineFmt(line.slice(5))}</blockquote>`;
      } else if (/^[-•*]\s+/.test(line)) {
        if (inOl) { html += "</ol>"; inOl = false; }
        if (!inUl) { html += "<ul>"; inUl = true; }
        html += `<li>${inlineFmt(line.replace(/^[-•*]\s+/, ""))}</li>`;
      } else if (/^\d+\.\s+/.test(line)) {
        if (inUl) { html += "</ul>"; inUl = false; }
        if (!inOl) { html += "<ol>"; inOl = true; }
        html += `<li>${inlineFmt(line.replace(/^\d+\.\s+/, ""))}</li>`;
      } else {
        closeLists();
        html += `<p>${inlineFmt(line)}</p>`;
      }
    }
    closeLists();
    return html;
  }

  // DOM References
  const el = {
    themeToggle: document.getElementById("themeToggle"),
    presetSelect: document.getElementById("presetSelect"),
    loadWeakBtn: document.getElementById("loadWeakBtn"),
    promptInput: document.getElementById("promptInput"),
    contextInput: document.getElementById("contextInput"),
    runPromptBtn: document.getElementById("runPromptBtn"),
    refactorPromptBtn: document.getElementById("refactorPromptBtn"),
    clearLabBtn: document.getElementById("clearLabBtn"),
    promptScoreBadge: document.getElementById("promptScoreBadge"),
    pClarity: document.getElementById("p-clarity"),
    pContext: document.getElementById("p-context"),
    pConstraints: document.getElementById("p-constraints"),
    pEvaluation: document.getElementById("p-evaluation"),
    barClarity: document.getElementById("bar-clarity"),
    barContext: document.getElementById("bar-context"),
    barConstraints: document.getElementById("bar-constraints"),
    barEvaluation: document.getElementById("bar-evaluation"),
    promptSuggestions: document.getElementById("promptSuggestions"),
    challengeBox: document.getElementById("challengeBox"),
    nextChallengeBtn: document.getElementById("nextChallengeBtn"),
    suggestedPromptsList: document.getElementById("suggestedPromptsList"),
    outputDomainTag: document.getElementById("outputDomainTag"),
    outputTitle: document.getElementById("outputTitle"),
    outputWordCount: document.getElementById("outputWordCount"),
    outputBody: document.getElementById("outputBody"),
    qaCountBadge: document.getElementById("qaCountBadge"),
    qaList: document.getElementById("qaList"),
    xpSummaryBadge: document.getElementById("xpSummaryBadge"),
    xpAssertionsList: document.getElementById("xpAssertionsList"),
    humanReviewStatus: document.getElementById("humanReviewStatus"),
    chkAccuracy: document.getElementById("chkAccuracy"),
    chkRelevance: document.getElementById("chkRelevance"),
    chkContext: document.getElementById("chkContext"),
    approveReviewBtn: document.getElementById("approveReviewBtn"),
    asdSpeculate: document.getElementById("asd-speculate"),
    asdCollaborate: document.getElementById("asd-collaborate"),
    asdLearn: document.getElementById("asd-learn")
  };

  function setAsdPhase(phase) {
    [el.asdSpeculate, el.asdCollaborate, el.asdLearn].forEach(p => p.classList.remove("active-phase"));
    if (phase === "speculate") el.asdSpeculate.classList.add("active-phase");
    if (phase === "collaborate") el.asdCollaborate.classList.add("active-phase");
    if (phase === "learn") el.asdLearn.classList.add("active-phase");
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    el.themeToggle.textContent = state.theme === "dark" ? "☀️ Light" : "🌙 Dark";
  }

  function switchTab(tabName) {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tabName));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === `tab-${tabName}`));
    if (tabName === "report") renderReport();
    if (tabName === "agile") renderAgileStudio();
  }

  function populatePresetDropdown() {
    const csGroup = document.createElement("optgroup");
    csGroup.label = "Case Studies 1–5";
    window.LAB_DATA.caseStudies.forEach(cs => {
      cs.prompts.forEach(p => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = `CS${cs.number}: ${p.label}`;
        csGroup.appendChild(opt);
      });
    });

    const ppGroup = document.createElement("optgroup");
    ppGroup.label = "10 Practical Prompts";
    window.LAB_DATA.practicalPrompts.forEach(pp => {
      const opt = document.createElement("option");
      opt.value = pp.id;
      opt.textContent = `${pp.title}`;
      ppGroup.appendChild(opt);
    });

    el.presetSelect.appendChild(csGroup);
    el.presetSelect.appendChild(ppGroup);
  }

  function findPresetById(id) {
    for (const cs of window.LAB_DATA.caseStudies) {
      const found = cs.prompts.find(p => p.id === id);
      if (found) return { type: "case", cs, item: found };
    }
    const pp = window.LAB_DATA.practicalPrompts.find(p => p.id === id);
    if (pp) return { type: "practical", item: pp };
    return null;
  }

  function updatePromptAnalysisUI() {
    const analysis = window.PromptEngine.analyzePrompt(el.promptInput.value, el.contextInput.value);
    el.promptScoreBadge.textContent = `${analysis.score} / 100 · ${analysis.grade}`;

    el.pClarity.textContent = `${analysis.pillars.clarity}/25`;
    el.pContext.textContent = `${analysis.pillars.context}/25`;
    el.pConstraints.textContent = `${analysis.pillars.constraints}/25`;
    el.pEvaluation.textContent = `${analysis.pillars.evaluation}/25`;

    el.barClarity.style.width = `${(analysis.pillars.clarity / 25) * 100}%`;
    el.barContext.style.width = `${(analysis.pillars.context / 25) * 100}%`;
    el.barConstraints.style.width = `${(analysis.pillars.constraints / 25) * 100}%`;
    el.barEvaluation.style.width = `${(analysis.pillars.evaluation / 25) * 100}%`;

    el.promptSuggestions.innerHTML = analysis.suggestions.length
      ? analysis.suggestions.map(s => `<li>${escHtml(s)}</li>`).join("")
      : `<li style="color:var(--success)">All 4 Prompt Engineering pillars are strong!</li>`;
  }

  function renderChallengeBox() {
    const challenges = window.PromptEngine.getPromptChallenges();
    const ch = challenges[state.challengeIndex % challenges.length];
    el.challengeBox.innerHTML = `
      <strong>${escHtml(ch.title)}</strong>
      <p style="margin:6px 0">${escHtml(ch.question)}</p>
      <p class="small-muted"><em>Hint:</em> ${escHtml(ch.hint)}</p>
      <button class="btn btn-secondary btn-xs mt-8" id="tryChallengeBtn">Use Recommended Solution Prompt</button>
    `;
    document.getElementById("tryChallengeBtn").addEventListener("click", () => {
      el.promptInput.value = ch.recommendedPrompt;
      updatePromptAnalysisUI();
      executePrompt();
    });
  }

  function renderSuggestedPrompts(list) {
    const prompts = (list && list.length) ? list : [
      "Explain photosynthesis to a Class 8 student in simple language with two everyday examples and three quiz questions.",
      "Generate 10 beginner SQL interview questions with answers.",
      "Summarize a research article into five bullet points preserving facts and statistics."
    ];
    el.suggestedPromptsList.innerHTML = "";
    prompts.forEach(pText => {
      const btn = document.createElement("button");
      btn.className = "prompt-chip";
      btn.textContent = "💬 " + pText;
      btn.addEventListener("click", () => {
        el.promptInput.value = pText;
        currentPresetObj = null;
        updatePromptAnalysisUI();
        executePrompt();
      });
      el.suggestedPromptsList.appendChild(btn);
    });
  }

  function renderInteractiveQuestions(questions) {
    el.qaCountBadge.textContent = `${questions.length} Question${questions.length === 1 ? "" : "s"}`;
    if (!questions.length) {
      el.qaList.innerHTML = `<p class="small-muted">No interactive questions for this prompt. Try adding "with 3 quiz questions" to test your understanding!</p>`;
      return;
    }

    el.qaList.innerHTML = "";
    questions.forEach((q, idx) => {
      const item = document.createElement("div");
      item.className = "qa-item";
      item.innerHTML = `
        <div class="qa-question">Q${idx + 1}. ${escHtml(q.question)}</div>
        <div class="qa-input-row">
          <input type="text" class="text-input qa-ans-input" placeholder="Type your answer here to get an answer-based reply..." />
          <button class="btn btn-primary btn-sm qa-submit-btn">Check Answer</button>
        </div>
        <div class="qa-feedback-slot"></div>
      `;

      const input = item.querySelector(".qa-ans-input");
      const btn = item.querySelector(".qa-submit-btn");
      const slot = item.querySelector(".qa-feedback-slot");

      function handleCheck() {
        const evalRes = window.PromptEngine.evaluateUserAnswer(input.value, q);
        setAsdPhase("learn");
        if (evalRes.status !== "empty") {
          state.questionsAnswered += 1;
          state.asdHistory.unshift({
            time: new Date().toLocaleTimeString(),
            type: "Answer Evaluated",
            detail: `Q: "${q.question.slice(0, 55)}..." → Score ${evalRes.score}% (${evalRes.status})`
          });
          state.asdHistory = state.asdHistory.slice(0, 25);
          saveState();
        }

        slot.innerHTML = `
          <div class="qa-feedback ${escHtml(evalRes.status)}">
            ${renderMarkdown(evalRes.reply)}
            ${evalRes.followUpPrompt ? `<button class="btn btn-ghost btn-xs mt-8 follow-up-trigger">Ask follow-up: "${escHtml(evalRes.followUpPrompt)}"</button>` : ""}
          </div>
        `;
        const followBtn = slot.querySelector(".follow-up-trigger");
        if (followBtn) {
          followBtn.addEventListener("click", () => {
            el.promptInput.value = evalRes.followUpPrompt;
            updatePromptAnalysisUI();
            executePrompt();
          });
        }
      }

      btn.addEventListener("click", handleCheck);
      input.addEventListener("keydown", e => {
        if (e.key === "Enter") handleCheck();
      });
      el.qaList.appendChild(item);
    });
  }

  function renderXpAssertions(xpResults) {
    const passed = xpResults.filter(r => r.passed).length;
    const total = xpResults.length;
    el.xpSummaryBadge.textContent = `${passed} / ${total} Passed`;
    el.xpSummaryBadge.className = `tag ${passed === total ? "tag-pass" : "tag-warn"}`;

    el.xpAssertionsList.innerHTML = xpResults.map(r => `
      <li class="xp-item">
        <div>
          <strong>${escHtml(r.label)}</strong>
          <div class="small-muted">${escHtml(r.detail)}</div>
        </div>
        <span class="tag ${r.passed ? "tag-pass" : "tag-fail"}">${r.passed ? "PASS" : "FAIL"}</span>
      </li>
    `).join("");
  }

  function resetHumanReview() {
    el.chkAccuracy.checked = false;
    el.chkRelevance.checked = false;
    el.chkContext.checked = false;
    el.approveReviewBtn.disabled = true;
    el.humanReviewStatus.textContent = "Pending Review";
    el.humanReviewStatus.className = "tag tag-warn";
  }

  function executePrompt() {
    const prompt = el.promptInput.value.trim();
    if (!prompt) {
      el.outputBody.innerHTML = `<p class="placeholder-text">Please enter or select a prompt first.</p>`;
      return;
    }

    const presetAssertions = currentPresetObj && currentPresetObj.type === "case"
      ? currentPresetObj.item.xpAssertions
      : null;

    const res = window.PromptEngine.generateResponse(prompt, el.contextInput.value, { presetAssertions });
    currentResult = res;

    setAsdPhase("collaborate");
    el.outputDomainTag.textContent = res.domain;
    el.outputDomainTag.className = "tag tag-accent";
    el.outputTitle.textContent = res.title;
    el.outputWordCount.textContent = `${res.wordCount} words`;
    el.outputBody.innerHTML = renderMarkdown(res.output);

    updatePromptAnalysisUI();
    renderInteractiveQuestions(res.interactiveQuestions);
    renderXpAssertions(res.xpResults);
    renderSuggestedPrompts(
      currentPresetObj && currentPresetObj.type === "case"
        ? currentPresetObj.item.followUpPrompts
        : res.suggestedPrompts
    );
    resetHumanReview();

    state.promptsRun += 1;
    state.scoreSum += res.analysis.score;
    state.asdHistory.unshift({
      time: new Date().toLocaleTimeString(),
      type: "Prompt Executed",
      detail: `"${prompt.slice(0, 65)}${prompt.length > 65 ? "..." : ""}" (Score: ${res.analysis.score}/100)`
    });
    state.asdHistory = state.asdHistory.slice(0, 25);
    saveState();
  }

  function loadCaseStudyPrompt(id, useWeak) {
    const found = findPresetById(id);
    if (!found) return;
    currentPresetObj = found;
    if (found.type === "case") {
      el.promptInput.value = useWeak ? found.item.weakPrompt : found.item.prompt;
      el.contextInput.value = found.item.contextSample || "";
      document.getElementById("activeSprintLabel").textContent = `Scrum: ${found.cs.sprint} Active`;
    } else {
      el.promptInput.value = found.item.prompt;
      el.contextInput.value = "";
    }
    el.presetSelect.value = id;
    switchTab("lab");
    setAsdPhase("speculate");
    updatePromptAnalysisUI();
    executePrompt();
  }

  function renderCaseStudiesTab() {
    const meta = window.LAB_DATA.documentMeta;
    document.getElementById("docTitle").textContent = meta.title;
    document.getElementById("docAim").textContent = meta.aim;
    document.getElementById("docAdvantages").innerHTML = meta.advantages.map(a => `<li>${escHtml(a)}</li>`).join("");
    document.getElementById("docLimitations").innerHTML = meta.limitations.map(l => `<li>${escHtml(l)}</li>`).join("");
    document.getElementById("docConclusion").textContent = meta.conclusion;

    const csContainer = document.getElementById("caseStudiesContainer");
    csContainer.innerHTML = "";
    window.LAB_DATA.caseStudies.forEach(cs => {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="card-header">
          <h3>${cs.icon} Case Study ${cs.number} — ${escHtml(cs.title)}</h3>
          <span class="tag tag-info">${escHtml(cs.sprint)}</span>
        </div>
        <p class="small-muted"><strong>FDD Feature:</strong> ${escHtml(cs.fddFeature)}</p>
        ${cs.prompts.map(p => `
          <div class="case-prompt-block">
            <strong>${escHtml(p.label)}</strong>
            <p style="margin:6px 0"><strong>Improved Prompt:</strong> ${escHtml(p.prompt)}</p>
            <p class="small-muted"><strong>Expected Output:</strong> ${escHtml(p.expectedOutputSummary)}</p>
            <div class="action-row" style="margin-top:8px">
              <button class="btn btn-primary btn-xs run-cs-btn" data-id="${p.id}" data-weak="0">▶ Run Improved Prompt</button>
              <button class="btn btn-ghost btn-xs run-cs-btn" data-id="${p.id}" data-weak="1">Compare Weak Prompt</button>
            </div>
          </div>
        `).join("")}
        <div class="divider"></div>
        <p class="small-muted"><strong>Observation:</strong> ${escHtml(cs.observation)}</p>
        <p class="small-muted"><strong>Challenge:</strong> ${escHtml(cs.challenge)}</p>
      `;
      csContainer.appendChild(card);
    });

    const ppContainer = document.getElementById("practicalPromptsContainer");
    ppContainer.innerHTML = "";
    window.LAB_DATA.practicalPrompts.forEach(pp => {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="card-header">
          <h3>${escHtml(pp.title)}</h3>
          <span class="tag">${escHtml(pp.category)}</span>
        </div>
        <p style="font-size:13.5px; margin:6px 0">${escHtml(pp.prompt)}</p>
        <p class="small-muted"><strong>Output:</strong> ${escHtml(pp.outputSummary)}</p>
        <button class="btn btn-secondary btn-xs mt-8 run-cs-btn" data-id="${pp.id}" data-weak="0">▶ Try in Prompt Lab</button>
      `;
      ppContainer.appendChild(card);
    });

    document.querySelectorAll(".run-cs-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        loadCaseStudyPrompt(btn.dataset.id, btn.dataset.weak === "1");
      });
    });
  }

  function renderAgileStudio() {
    // Scrum Board
    const cols = [
      { key: "todo", label: "To Do" },
      { key: "in_progress", label: "In Progress" },
      { key: "review", label: "Human Review" },
      { key: "done", label: "Done" }
    ];
    const nextMap = { todo: "in_progress", in_progress: "review", review: "done", done: "todo" };
    const nextLbl = { todo: "Start →", in_progress: "Review →", review: "Approve ✓", done: "Reopen ↺" };

    const boardEl = document.getElementById("scrumBoard");
    boardEl.innerHTML = "";
    cols.forEach(col => {
      const colDiv = document.createElement("div");
      colDiv.className = "scrum-col";
      const items = state.scrumBoard.filter(i => i.status === col.key);
      colDiv.innerHTML = `<h4>${col.label} (${items.length})</h4>`;
      items.forEach(item => {
        const card = document.createElement("div");
        card.className = "scrum-card";
        card.innerHTML = `
          <div><span class="tag">${escHtml(item.sprint)} · ${item.points} pts</span></div>
          <div style="margin-top:6px; font-weight:600">${escHtml(item.title)}</div>
          <div class="scrum-card-actions">
            <button class="btn btn-ghost btn-xs open-scrum-lab" data-pid="${item.promptId}">Open in Lab</button>
            <button class="btn btn-secondary btn-xs move-scrum-card" data-id="${item.id}">${nextLbl[col.key]}</button>
          </div>
        `;
        colDiv.appendChild(card);
      });
      boardEl.appendChild(colDiv);
    });

    const doneCount = state.scrumBoard.filter(i => i.status === "done").length;
    const totalCount = state.scrumBoard.length;
    document.getElementById("scrumProgressText").textContent = `${doneCount} / ${totalCount} Done`;
    document.getElementById("scrumProgressBar").style.width = `${(doneCount / totalCount) * 100}%`;

    boardEl.querySelectorAll(".move-scrum-card").forEach(btn => {
      btn.addEventListener("click", () => {
        const item = state.scrumBoard.find(i => i.id === btn.dataset.id);
        if (item) {
          item.status = nextMap[item.status];
          saveState();
          renderAgileStudio();
        }
      });
    });

    boardEl.querySelectorAll(".open-scrum-lab").forEach(btn => {
      btn.addEventListener("click", () => loadCaseStudyPrompt(btn.dataset.pid, false));
    });

    // Scrum concepts & retro
    document.getElementById("scrumConcepts").innerHTML = window.LAB_DATA.agileMethodologies.scrum.keyConcepts
      .map(c => `<div class="concept-tile"><strong>${escHtml(c.term)}</strong><p class="small-muted">${escHtml(c.desc)}</p></div>`)
      .join("");
    document.getElementById("retroList").innerHTML = state.retroNotes
      .map(r => `<li>${escHtml(r)}</li>`)
      .join("");

    // FDD Steps & Preview
    document.getElementById("fddStepsList").innerHTML = window.LAB_DATA.agileMethodologies.fdd.fiveProcesses
      .map(s => `<div class="concept-tile"><strong>Step ${s.step}: ${escHtml(s.title)}</strong><p class="small-muted">${escHtml(s.desc)}</p></div>`)
      .join("");
    updateFddPreview();

    // ASD Phases & Log
    document.getElementById("asdPhasesGrid").innerHTML = window.LAB_DATA.agileMethodologies.asd.cyclePhases
      .map(p => `<div class="concept-tile"><strong>${escHtml(p.phase)}</strong><p class="small-muted">${escHtml(p.desc)}</p></div>`)
      .join("");
    document.getElementById("asdHistoryCount").textContent = `${state.asdHistory.length} Interactions`;
    document.getElementById("asdHistoryLog").innerHTML = state.asdHistory.length
      ? `<ul>${state.asdHistory.map(h => `<li><strong>[${escHtml(h.time)}] ${escHtml(h.type)}:</strong> ${escHtml(h.detail)}</li>`).join("")}</ul>`
      : `<p class="small-muted">Run prompts and answer questions in the Prompt Lab to populate your adaptive learning timeline.</p>`;

    // XP Practices
    document.getElementById("xpPracticesGrid").innerHTML = window.LAB_DATA.agileMethodologies.xp.practices
      .map(p => `<div class="concept-tile"><strong>${escHtml(p.name)}</strong><p class="small-muted">${escHtml(p.desc)}</p></div>`)
      .join("");
  }

  function updateFddPreview() {
    const action = document.getElementById("fddAction").value;
    const result = document.getElementById("fddResult").value.trim();
    const obj = document.getElementById("fddObject").value.trim();
    const tone = document.getElementById("fddTone").value.trim();
    const assembled = `${action} ${obj} ${result}${tone ? ", " + tone : ""}.`;
    document.getElementById("fddPreview").innerHTML = `<strong>Assembled FDD Prompt:</strong><br/>${escHtml(assembled)}`;
    return assembled;
  }

  function runXpTestSuiteUI() {
    const report = window.LabTests.runAll();
    const summaryEl = document.getElementById("xpTestSummary");
    summaryEl.textContent = `XP Suite Result: ${report.passed} / ${report.total} tests passed (${report.failed} failed)`;
    summaryEl.style.borderColor = report.failed === 0 ? "var(--success)" : "var(--danger)";
    summaryEl.style.color = report.failed === 0 ? "var(--success)" : "var(--danger)";

    document.getElementById("xpSuiteResults").innerHTML = report.cases.map(c => `
      <li class="xp-item">
        <div>
          <strong>${escHtml(c.name)}</strong>
          ${c.error ? `<div class="small-muted" style="color:var(--danger)">${escHtml(c.error)}</div>` : ""}
        </div>
        <span class="tag ${c.passed ? "tag-pass" : "tag-fail"}">${c.passed ? "PASS" : "FAIL"}</span>
      </li>
    `).join("");
  }

  function generateReportMarkdown() {
    const avg = state.promptsRun ? Math.round(state.scoreSum / state.promptsRun) : 0;
    const doneScrum = state.scrumBoard.filter(i => i.status === "done").length;
    return [
      "# CASE STUDIES IN PROMPT ENGINEERING — LAB REPORT",
      "",
      `**Aim:** ${window.LAB_DATA.documentMeta.aim}`,
      "",
      "## Learning Metrics",
      `- Prompts Executed: ${state.promptsRun}`,
      `- Average Prompt Quality Score: ${avg} / 100`,
      `- Interactive Answers Evaluated (ASD): ${state.questionsAnswered}`,
      `- Human Reviews Verified (Scrum DoD): ${state.reviewsVerified}`,
      `- Scrum Board Completed: ${doneScrum} / ${state.scrumBoard.length}`,
      "",
      "## Agile Engineering Integration",
      "- **Scrum:** Organized 5 Case Studies into Sprints with Human Review Definition of Done.",
      "- **FDD:** Built prompts using `<Action> <Object> <Result/Constraints>` feature modeling.",
      "- **ASD:** Applied Speculate -> Collaborate -> Learn through answer-based feedback.",
      "- **XP:** Verified outputs via automated Test-First assertions and refactored weak prompts.",
      "",
      "## Sprint Retrospective Notes",
      ...state.retroNotes.map(n => `- ${n}`),
      "",
      "## Conclusion",
      window.LAB_DATA.documentMeta.conclusion
    ].join("\n");
  }

  function renderReport() {
    const avg = state.promptsRun ? Math.round(state.scoreSum / state.promptsRun) : 0;
    document.getElementById("statPromptsRun").textContent = state.promptsRun;
    document.getElementById("statAvgScore").textContent = `${avg}`;
    document.getElementById("statQuestionsAnswered").textContent = state.questionsAnswered;
    document.getElementById("statReviewsDone").textContent = state.reviewsVerified;
    document.getElementById("reportPreview").textContent = generateReportMarkdown();
  }

  // Event Listeners
  function initEvents() {
    el.themeToggle.addEventListener("click", () => {
      state.theme = state.theme === "light" ? "dark" : "light";
      applyTheme();
      saveState();
    });

    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll(".agile-subbtn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".agile-subbtn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".agile-panel").forEach(p => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`agile-${btn.dataset.agile}`).classList.add("active");
      });
    });

    el.presetSelect.addEventListener("change", () => {
      if (el.presetSelect.value) loadCaseStudyPrompt(el.presetSelect.value, false);
    });

    el.loadWeakBtn.addEventListener("click", () => {
      const targetId = el.presetSelect.value || "cs1-p1";
      loadCaseStudyPrompt(targetId, true);
    });

    el.promptInput.addEventListener("input", () => {
      setAsdPhase("speculate");
      updatePromptAnalysisUI();
    });
    el.contextInput.addEventListener("input", updatePromptAnalysisUI);

    el.runPromptBtn.addEventListener("click", executePrompt);

    el.refactorPromptBtn.addEventListener("click", () => {
      const analysis = window.PromptEngine.analyzePrompt(el.promptInput.value, el.contextInput.value);
      el.promptInput.value = analysis.refactoredPrompt;
      updatePromptAnalysisUI();
      executePrompt();
    });

    el.clearLabBtn.addEventListener("click", () => {
      el.promptInput.value = "";
      el.contextInput.value = "";
      currentPresetObj = null;
      el.presetSelect.value = "";
      updatePromptAnalysisUI();
      setAsdPhase("speculate");
    });

    el.nextChallengeBtn.addEventListener("click", () => {
      state.challengeIndex += 1;
      saveState();
      renderChallengeBox();
    });

    [el.chkAccuracy, el.chkRelevance, el.chkContext].forEach(chk => {
      chk.addEventListener("change", () => {
        el.approveReviewBtn.disabled = !(el.chkAccuracy.checked && el.chkRelevance.checked && el.chkContext.checked);
      });
    });

    el.approveReviewBtn.addEventListener("click", () => {
      el.humanReviewStatus.textContent = "Verified ✓";
      el.humanReviewStatus.className = "tag tag-pass";
      el.approveReviewBtn.disabled = true;
      state.reviewsVerified += 1;
      setAsdPhase("learn");
      saveState();
    });

    document.getElementById("saveRetroBtn").addEventListener("click", () => {
      const input = document.getElementById("retroNotes");
      const val = input.value.trim();
      if (val) {
        state.retroNotes.unshift(val);
        input.value = "";
        saveState();
        renderAgileStudio();
      }
    });

    ["fddAction", "fddResult", "fddObject", "fddTone"].forEach(id => {
      document.getElementById(id).addEventListener("input", updateFddPreview);
    });

    document.getElementById("runFddBtn").addEventListener("click", () => {
      el.promptInput.value = updateFddPreview();
      currentPresetObj = null;
      switchTab("lab");
      updatePromptAnalysisUI();
      executePrompt();
    });

    document.getElementById("runXpSuiteBtn").addEventListener("click", runXpTestSuiteUI);

    document.getElementById("exportMdBtn").addEventListener("click", () => {
      const blob = new Blob([generateReportMarkdown()], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "prompt-engineering-lab-report.md";
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("resetProgressBtn").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      state = JSON.parse(JSON.stringify(defaultState));
      applyTheme();
      renderAgileStudio();
      renderReport();
    });
  }

  // Boot
  applyTheme();
  populatePresetDropdown();
  renderCaseStudiesTab();
  renderChallengeBox();
  renderSuggestedPrompts([]);
  renderAgileStudio();
  initEvents();
  setAsdPhase("speculate");
  // Preload Case Study 1 Prompt 1 so the user sees an immediate working example on open
  loadCaseStudyPrompt("cs1-p1", false);
})();
