/**
 * アプリケーション全体の状態管理・画面遷移・Table API連携
 */

const state = {
  projectId: null,
  hearing: {},
  diagnosis: null,
  selectedModel: null,
  chosenCatchphrase: null,
  status: "hearing"
};

const TABLE = "lp_projects";

function showLoading(text) {
  document.getElementById("loading-text").textContent = text || "処理中...";
  document.getElementById("loading-overlay").classList.add("active");
}
function hideLoading() {
  document.getElementById("loading-overlay").classList.remove("active");
}
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------------- Step navigation ---------------- */
const PANEL_IDS = ["panel-start", "panel-step-1", "panel-step-2", "panel-step-3", "panel-step-4", "panel-step-5"];
function goToPanel(idx) {
  PANEL_IDS.forEach((id, i) => {
    document.getElementById(id).classList.toggle("hidden", i !== idx);
  });
  updateStepIndicator(idx);
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function updateStepIndicator(panelIdx) {
  const steps = document.querySelectorAll("#step-indicator .step");
  const activeStep = panelIdx; // panel 0 has no matching step highlighted specially
  steps.forEach((el) => {
    const s = parseInt(el.dataset.step, 10);
    el.classList.remove("active", "done");
    if (panelIdx === 0) return;
    if (s === panelIdx) el.classList.add("active");
    else if (s < panelIdx) el.classList.add("done");
  });
}

/* ---------------- Radio group rendering ---------------- */
function renderRadioGroup(containerId, options, name) {
  const el = document.getElementById(containerId);
  el.innerHTML = options
    .map(
      (o, i) => `
    <label class="radio-option" data-value="${o.value}">
      <input type="radio" name="${name}" value="${o.value}" ${i === 0 ? "" : ""}>
      <span>${o.label}</span>
    </label>`
    )
    .join("");
  el.querySelectorAll(".radio-option").forEach((opt) => {
    opt.addEventListener("click", () => {
      el.querySelectorAll(".radio-option").forEach((o) => o.classList.remove("selected"));
      opt.classList.add("selected");
      opt.querySelector("input").checked = true;
    });
  });
}

function initHearingForm() {
  renderRadioGroup("h-priceRange", DIAGNOSIS_QUESTIONS.priceOptions, "priceRange");
  renderRadioGroup("h-motivation", DIAGNOSIS_QUESTIONS.motivationOptions, "motivation");
}

function collectHearing() {
  const getVal = (id) => document.getElementById(id).value.trim();
  const getRadio = (name) => {
    const checked = document.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : null;
  };
  return {
    productName: getVal("h-productName"),
    usp: getVal("h-usp"),
    competitor: getVal("h-competitor"),
    competitorUrl: getVal("h-competitorUrl"),
    goal: getVal("h-goal"),
    persona: getVal("h-persona"),
    coreFocus: getVal("h-coreFocus"),
    schedule: getVal("h-schedule"),
    ctaLabel: getVal("h-ctaLabel"),
    priceRange: getRadio("priceRange"),
    motivation: getRadio("motivation"),
    freeNotes: getVal("h-freeNotes")
  };
}

function fillHearingForm(h) {
  const setVal = (id, v) => { document.getElementById(id).value = v || ""; };
  setVal("h-productName", h.productName);
  setVal("h-usp", h.usp);
  setVal("h-competitor", h.competitor);
  setVal("h-competitorUrl", h.competitorUrl);
  setVal("h-goal", h.goal);
  setVal("h-persona", h.persona);
  setVal("h-coreFocus", h.coreFocus);
  setVal("h-schedule", h.schedule);
  setVal("h-ctaLabel", h.ctaLabel);
  setVal("h-freeNotes", h.freeNotes);
  if (h.priceRange) {
    const el = document.querySelector(`#h-priceRange .radio-option[data-value="${h.priceRange}"]`);
    if (el) { el.classList.add("selected"); el.querySelector("input").checked = true; }
  }
  if (h.motivation) {
    const el = document.querySelector(`#h-motivation .radio-option[data-value="${h.motivation}"]`);
    if (el) { el.classList.add("selected"); el.querySelector("input").checked = true; }
  }
}

/* ---------------- STEP1 -> STEP2 ---------------- */
document.getElementById("btn-to-diagnosis").addEventListener("click", () => {
  const h = collectHearing();
  if (!h.productName || !h.usp || !h.goal || !h.persona) {
    showToast("商品名・USP・ゴール・ペルソナは必須項目です");
    return;
  }
  state.hearing = h;
  state.diagnosis = diagnosePDL(h);
  state.selectedModel = state.diagnosis.recommended || "P";
  renderDiagnosis();
  goToPanel(2);
  persistProject("model_confirmed", false);
});

function renderDiagnosis() {
  const d = state.diagnosis;
  const order = ["P", "D", "L"];

  let barsHtml = `<div class="model-score-bars">`;
  order.forEach((k) => {
    const model = PDL_MODELS[k];
    barsHtml += `
      <div class="model-score-row">
        <div class="m-label" style="color:${model.color}">${model.name}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${d.percentages[k]}%; background:${model.color};"></div></div>
        <div class="m-pct">${d.percentages[k]}%</div>
      </div>`;
  });
  barsHtml += `</div>`;

  const rec = state.selectedModel;
  const recModel = PDL_MODELS[rec];
  const reasons = d.reasons[rec] || [];

  const recommendHtml = `
    <div class="recommend-card" style="--model-color:${recModel.color}; --model-light:${recModel.lightColor};">
      <div class="rc-title">AI推奨モデル</div>
      <div class="rc-model"><i class="fa-solid ${recModel.icon}"></i> ${recModel.name}（${recModel.fullName}）</div>
      <div class="rc-desc">${recModel.personaDesc}</div>
      ${reasons.length ? `<div class="rc-reasons"><strong>診断根拠：</strong><ul>${reasons.map((r) => `<li>${r}</li>`).join("")}</ul></div>` : `<div class="rc-reasons">キーワード一致が少ないため、価格帯・購買動機の回答を優先して判定しました。内容に応じて手動で調整してください。</div>`}
      <div class="rc-case"><strong><i class="fa-solid fa-trophy"></i> ${recModel.caseStudy.title}</strong><br>${recModel.caseStudy.body}</div>
    </div>`;

  document.getElementById("diagnosis-result").innerHTML = barsHtml + recommendHtml;
  renderModelChoiceGrid();
}

function renderModelChoiceGrid() {
  const grid = document.getElementById("model-choice-grid");
  grid.innerHTML = ["P", "D", "L"]
    .map((k) => {
      const m = PDL_MODELS[k];
      const selected = state.selectedModel === k;
      return `
      <div class="model-choice-card ${selected ? "selected" : ""}" data-model="${k}" style="--card-color:${m.color}; --card-light:${m.lightColor};">
        <i class="fa-solid ${m.icon}"></i>
        <div class="mc-name">${m.name}</div>
        <div class="mc-full">${m.fullName}</div>
        <div class="mc-tag">${m.tagline}</div>
      </div>`;
    })
    .join("");
  grid.querySelectorAll(".model-choice-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.selectedModel = card.dataset.model;
      grid.querySelectorAll(".model-choice-card").forEach((c) => c.classList.remove("selected"));
      card.classList.add("selected");
    });
  });
}

document.getElementById("btn-back-to-1").addEventListener("click", () => goToPanel(1));

/* ---------------- STEP2 -> STEP3 ---------------- */
document.getElementById("btn-approve-model").addEventListener("click", () => {
  state.status = "model_confirmed";
  renderCatchphrasePicker();
  renderDocument();
  goToPanel(3);
  persistProject("model_confirmed", false);
});

function renderCatchphrasePicker() {
  const catchphrases = generateCatchphrases(state.hearing, state.selectedModel);
  state.chosenCatchphrase = state.chosenCatchphrase && catchphrases.includes(state.chosenCatchphrase)
    ? state.chosenCatchphrase
    : catchphrases[0];

  const el = document.getElementById("catchphrase-pick-list");
  el.innerHTML = catchphrases
    .map(
      (c, i) => `
    <label class="catchphrase-pick ${c === state.chosenCatchphrase ? "selected" : ""}" data-value="${escapeHtml(c)}">
      <input type="radio" name="catchphrase" ${c === state.chosenCatchphrase ? "checked" : ""}>「${escapeHtml(c)}」
    </label>`
    )
    .join("");
  el.querySelectorAll(".catchphrase-pick").forEach((label) => {
    label.addEventListener("click", () => {
      el.querySelectorAll(".catchphrase-pick").forEach((l) => l.classList.remove("selected"));
      label.classList.add("selected");
      label.querySelector("input").checked = true;
      state.chosenCatchphrase = label.dataset.value;
    });
  });
}

function renderDocument() {
  document.getElementById("doc-container").innerHTML = generateDocumentHtml(state.hearing, state.diagnosis, state.selectedModel);
}

document.getElementById("btn-back-to-2").addEventListener("click", () => goToPanel(2));

/* ---------------- STEP3 -> STEP4 ---------------- */
document.getElementById("btn-approve-doc").addEventListener("click", () => {
  state.status = "doc_approved";
  renderWireframe();
  goToPanel(4);
  persistProject("doc_approved", false);
});

function renderWireframe() {
  document.getElementById("wireframe-container").outerHTML = generateWireframeHtml(state.hearing, state.selectedModel, state.chosenCatchphrase)
    .trim();
  // outerHTML replace loses id, re-select and fix id/attach
  const wrap = document.getElementById("wireframe-wrap");
  const page = wrap.querySelector(".wireframe-page");
  page.id = "wireframe-container";
}

document.getElementById("btn-back-to-3").addEventListener("click", () => goToPanel(3));

/* ---------------- STEP4 -> STEP5 (PNG) ---------------- */
document.getElementById("btn-approve-wireframe").addEventListener("click", async () => {
  showLoading("ワイヤーフレームをPNG画像に変換中...");
  try {
    const target = document.getElementById("wireframe-container");
    const canvas = await html2canvas(target, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
    const dataUrl = canvas.toDataURL("image/png");
    state.pngDataUrl = dataUrl;
    document.getElementById("png-preview-wrap").innerHTML = `<img src="${dataUrl}" alt="ワイヤーフレームPNG">`;
    state.status = "completed";
    goToPanel(5);
    persistProject("completed", false);
    showToast("PNG画像を生成しました");
  } catch (e) {
    console.error(e);
    showToast("PNG生成中にエラーが発生しました");
  } finally {
    hideLoading();
  }
});

document.getElementById("btn-download-png").addEventListener("click", () => {
  if (!state.pngDataUrl) return;
  const a = document.createElement("a");
  a.href = state.pngDataUrl;
  a.download = `${(state.hearing.productName || "lp")}_wireframe_${state.selectedModel}.png`;
  a.click();
});

document.getElementById("btn-download-doc").addEventListener("click", () => {
  const docHtml = generateDocumentHtml(state.hearing, state.diagnosis, state.selectedModel);
  const fullHtml = `<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8"><title>${escapeHtml(state.hearing.productName)} LP構成戦略ドキュメント</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css">
  <style>${DOC_EXPORT_CSS}</style></head><body><div style="max-width:900px;margin:40px auto;">${docHtml}</div></body></html>`;
  const blob = new Blob([fullHtml], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(state.hearing.productName || "lp")}_構成ドキュメント.html`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("btn-restart").addEventListener("click", () => {
  resetState();
  goToPanel(0);
});

function resetState() {
  state.projectId = null;
  state.hearing = {};
  state.diagnosis = null;
  state.selectedModel = null;
  state.chosenCatchphrase = null;
  state.status = "hearing";
  state.pngDataUrl = null;
  document.querySelectorAll("#panel-step-1 input, #panel-step-1 textarea").forEach((el) => (el.value = ""));
  document.querySelectorAll("#panel-step-1 .radio-option").forEach((el) => el.classList.remove("selected"));
}

/* ---------------- Start panel ---------------- */
document.getElementById("btn-new-project").addEventListener("click", () => {
  resetState();
  goToPanel(1);
});
document.getElementById("btn-back-to-start").addEventListener("click", () => goToPanel(0));

document.getElementById("btn-load-projects").addEventListener("click", loadProjects);

async function loadProjects() {
  showLoading("プロジェクト一覧を取得中...");
  try {
    const res = await fetch(`tables/${TABLE}?limit=100&sort=-created_at`);
    const json = await res.json();
    const listEl = document.getElementById("projects-list");
    listEl.classList.remove("hidden");
    if (!json.data || json.data.length === 0) {
      listEl.innerHTML = `<p style="color:#888; font-size:13px;">保存済みのプロジェクトはまだありません。</p>`;
      return;
    }
    listEl.innerHTML = json.data
      .map((p) => {
        const model = p.selected_model ? PDL_MODELS[p.selected_model] : null;
        const statusLabel = {
          hearing: "ヒアリング中", model_confirmed: "モデル確定", doc_approved: "ドキュメント承認済",
          wireframe_approved: "ワイヤーフレーム承認済", completed: "完了"
        }[p.status] || p.status;
        return `
        <div class="project-item" data-id="${p.id}">
          <div>
            <div class="pi-name">${escapeHtml(p.product_name || "無題プロジェクト")}</div>
            <div class="pi-meta">${new Date(p.created_at).toLocaleString("ja-JP")}</div>
          </div>
          <span class="pi-badge" style="background:${model ? model.lightColor : "#eee"}; color:${model ? model.color : "#888"};">
            ${model ? model.name : "未診断"} / ${statusLabel}
          </span>
        </div>`;
      })
      .join("");
    listEl.querySelectorAll(".project-item").forEach((item) => {
      item.addEventListener("click", () => resumeProject(item.dataset.id));
    });
  } catch (e) {
    console.error(e);
    showToast("プロジェクト一覧の取得に失敗しました");
  } finally {
    hideLoading();
  }
}

async function resumeProject(id) {
  showLoading("プロジェクトを読み込み中...");
  try {
    const res = await fetch(`tables/${TABLE}/${id}`);
    const record = await res.json();
    const snapshot = JSON.parse(record.state_json || "{}");
    state.projectId = record.id;
    state.hearing = snapshot.hearing || {};
    state.diagnosis = snapshot.diagnosis || null;
    state.selectedModel = record.selected_model || snapshot.selectedModel;
    state.chosenCatchphrase = snapshot.chosenCatchphrase || null;
    state.status = record.status || "hearing";

    fillHearingForm(state.hearing);

    if (state.diagnosis) renderDiagnosis();

    if (state.status === "hearing") {
      goToPanel(1);
    } else if (state.status === "model_confirmed") {
      renderDiagnosis();
      goToPanel(2);
    } else if (state.status === "doc_approved" || state.status === "wireframe_approved") {
      renderCatchphrasePicker();
      renderDocument();
      renderWireframe();
      goToPanel(4);
    } else if (state.status === "completed") {
      renderCatchphrasePicker();
      renderDocument();
      renderWireframe();
      if (snapshot.pngDataUrl) {
        state.pngDataUrl = snapshot.pngDataUrl;
        document.getElementById("png-preview-wrap").innerHTML = `<img src="${snapshot.pngDataUrl}" alt="ワイヤーフレームPNG">`;
      }
      goToPanel(5);
    } else {
      goToPanel(1);
    }
    showToast("プロジェクトを読み込みました");
  } catch (e) {
    console.error(e);
    showToast("読み込みに失敗しました");
  } finally {
    hideLoading();
  }
}

/* ---------------- Persistence ---------------- */
async function persistProject(status, includesPng) {
  state.status = status;
  const snapshot = {
    hearing: state.hearing,
    diagnosis: state.diagnosis,
    selectedModel: state.selectedModel,
    chosenCatchphrase: state.chosenCatchphrase,
    pngDataUrl: includesPng ? state.pngDataUrl : undefined
  };
  const payload = {
    product_name: state.hearing.productName || "無題プロジェクト",
    selected_model: state.selectedModel || null,
    recommended_model: (state.diagnosis && state.diagnosis.recommended) || null,
    status: status,
    state_json: JSON.stringify(snapshot)
  };
  try {
    if (state.projectId) {
      await fetch(`tables/${TABLE}/${state.projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } else {
      const res = await fetch(`tables/${TABLE}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const created = await res.json();
      state.projectId = created.id;
    }
  } catch (e) {
    console.error("persist failed", e);
  }
}

// Persist again (with PNG) after wireframe approval completes
const originalApproveWireframeHandler = document.getElementById("btn-approve-wireframe");
originalApproveWireframeHandler.addEventListener("click", async () => {
  // slight delay to ensure pngDataUrl is set before final persist
  setTimeout(() => { if (state.pngDataUrl) persistProject("completed", true); }, 800);
});

/* ---------------- DOC export css (inline for standalone HTML export) ---------------- */
const DOC_EXPORT_CSS = `
body{font-family:"Noto Sans JP",sans-serif;color:#1f2430;}
.doc-header{text-align:center;padding:20px 10px 26px;border-bottom:3px solid var(--model-color);margin-bottom:26px;}
.doc-header-badge{display:inline-flex;align-items:center;gap:8px;background:var(--model-light);color:var(--model-color);padding:6px 16px;border-radius:20px;font-weight:700;font-size:13px;margin-bottom:12px;}
.doc-header h1{margin:0 0 8px;font-size:24px;}
.doc-tagline{color:#6b7280;font-size:14px;margin:0;}
.doc-section{margin-bottom:30px;}
.doc-section h2{font-size:17px;border-left:4px solid var(--model-color);padding-left:10px;margin-bottom:14px;display:flex;align-items:center;gap:8px;}
.doc-section h2 i{color:var(--model-color);}
.doc-hearing-table,.doc-section-table{width:100%;border-collapse:collapse;font-size:13.5px;}
.doc-hearing-table th,.doc-hearing-table td,.doc-section-table th,.doc-section-table td{border:1px solid #e5e7eb;padding:10px 12px;text-align:left;vertical-align:top;}
.doc-hearing-table th{width:220px;background:#fafafa;font-weight:600;}
.doc-section-table th{background:var(--model-light);color:var(--model-color);}
.doc-section-table .doc-num{text-align:center;font-weight:700;color:var(--model-color);width:30px;}
.doc-section-table .doc-section-name{font-weight:700;white-space:nowrap;}
.doc-section-table .doc-points ul{margin:0;padding-left:18px;}
.doc-persona-desc{background:#fafafa;border-radius:8px;padding:12px 14px;font-size:13.5px;}
.doc-psychology{margin-top:10px;font-size:13.5px;color:#374151;}
.doc-reasons{margin-top:12px;background:var(--model-light);border-radius:8px;padding:12px 14px;font-size:13px;}
.doc-reasons ul{margin:6px 0 0;padding-left:18px;}
.doc-case{margin-top:14px;border:1px dashed var(--model-color);border-radius:8px;padding:12px 14px;font-size:13px;}
.doc-catchphrase-list{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:10px;}
.catchphrase-item{background:var(--model-light);border-left:4px solid var(--model-color);padding:12px 16px;border-radius:6px;font-weight:700;font-size:15px;}
.doc-checklist{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:8px;font-size:13.5px;}
.doc-checklist i{color:var(--model-color);margin-right:6px;}
.doc-core-principles{padding-left:20px;font-size:13.5px;display:flex;flex-direction:column;gap:8px;}
.doc-footer{border-top:1px solid #e5e7eb;padding-top:16px;margin-top:10px;font-size:12px;color:#6b7280;text-align:center;}
.doc-compare-table,.doc-selection-table{width:100%;border-collapse:collapse;font-size:13px;margin-top:16px;}
.doc-compare-table th,.doc-compare-table td,.doc-selection-table th,.doc-selection-table td{border:1px solid #e5e7eb;padding:9px 12px;text-align:left;vertical-align:top;}
.doc-compare-table thead th,.doc-selection-table thead th{background:#f3f4f6;font-weight:700;}
.doc-selection-table th:first-child{background:#fafafa;width:140px;}
.current-model-col{background:var(--model-light) !important;color:var(--model-color);font-weight:700;}
.doc-suitable{margin-top:14px;font-size:13.5px;background:#fafafa;border-radius:8px;padding:10px 14px;}
.doc-strategic-note{margin-top:14px;background:#fff7ed;border-left:4px solid #f59e0b;border-radius:8px;padding:12px 16px;font-size:13.5px;}
.doc-strategic-note i{color:#f59e0b;margin-right:4px;}
.doc-strategic-note p{margin:6px 0 0;}
.two-elements-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px;}
.two-element-card{background:#fafafa;border:1px solid #e5e7eb;border-radius:10px;padding:16px;}
.two-element-card h3{font-size:14px;margin:0 0 8px;color:var(--model-color);}
.two-element-card p{margin:0;font-size:13px;}
.techniques-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin-top:16px;}
.technique-card{border:1px solid #e5e7eb;border-radius:10px;padding:14px 16px;background:#fff;}
.technique-card .technique-cat{font-weight:700;color:var(--model-color);margin-bottom:8px;font-size:13.5px;}
.technique-card ul{margin:0;padding-left:18px;font-size:12.5px;display:flex;flex-direction:column;gap:4px;}
`;

/* ---------------- Init ---------------- */
initHearingForm();
goToPanel(0);
