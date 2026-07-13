/**
 * HTMLワイヤーフレーム生成ロジック
 * モデル別セクション構成・生成済みキャッチフレーズを反映した「線画・グレースケール」の
 * ワイヤーフレーム表現をHTMLで構築する。承認後、html2canvasでPNG化する。
 */

function wfPlaceholder(label, ratio) {
  return `<div class="wf-placeholder" style="aspect-ratio:${ratio || "16/9"};">
    <i class="fa-regular fa-image"></i><span>${escapeHtml(label)}</span>
  </div>`;
}

function wfLines(count, widths) {
  widths = widths || [];
  let out = "";
  for (let i = 0; i < count; i++) {
    const w = widths[i] || (i === count - 1 ? "60%" : "100%");
    out += `<div class="wf-line" style="width:${w};"></div>`;
  }
  return out;
}

function wfButton(label) {
  return `<div class="wf-button">${escapeHtml(label)}</div>`;
}

function renderSectionWireframe(section, hearing, modelKey, chosenCatchphrase) {
  const model = PDL_MODELS[modelKey];
  let inner = "";

  switch (section.type) {
    case "hero":
      inner = `
        <div class="wf-hero-inner">
          <div class="wf-hero-text">
            <div class="wf-tag">${escapeHtml(model.name)} ／ ファーストビュー</div>
            <div class="wf-headline">${escapeHtml(chosenCatchphrase || "【メインキャッチフレーズ】")}</div>
            ${wfLines(2, ["90%", "70%"])}
            ${wfButton(hearing.ctaLabel || "今すぐ詳細を見る")}
          </div>
          <div class="wf-hero-image">${wfPlaceholder("メインビジュアル", "4/3")}</div>
        </div>`;
      break;
    case "empathy":
      inner = `
        <div class="wf-checklist">
          ${[1,2,3,4].map(() => `<div class="wf-check-item"><span class="wf-checkbox"></span>${wfLines(1, ["85%"])}</div>`).join("")}
        </div>`;
      break;
    case "image-text":
      inner = `
        <div class="wf-image-text">
          <div class="wf-col-image">${wfPlaceholder("説明イメージ", "1/1")}</div>
          <div class="wf-col-text">${wfLines(4)}</div>
        </div>`;
      break;
    case "cards":
      inner = `
        <div class="wf-cards">
          ${[1,2,3].map((n) => `<div class="wf-card">${wfPlaceholder("icon", "1/1")}<div class="wf-card-title">特徴 ${n}</div>${wfLines(2)}</div>`).join("")}
        </div>`;
      break;
    case "testimonial":
      inner = `
        <div class="wf-testimonials">
          ${[1,2,3].map(() => `<div class="wf-testimonial"><div class="wf-avatar"></div>${wfLines(3)}</div>`).join("")}
        </div>`;
      break;
    case "pricing":
      inner = `
        <div class="wf-pricing">
          <div class="wf-price-box">
            ${wfLines(1, ["50%"])}
            <div class="wf-price-num">¥ ---,---</div>
            ${wfButton(hearing.ctaLabel || "申し込む")}
          </div>
        </div>`;
      break;
    case "trust":
      inner = `
        <div class="wf-trust">
          ${[1,2,3,4].map(() => `<div class="wf-trust-badge">${wfPlaceholder("badge", "1/1")}</div>`).join("")}
        </div>`;
      break;
    case "stats":
      inner = `
        <div class="wf-stats">
          ${[1,2,3].map(() => `<div class="wf-stat-box"><div class="wf-stat-num">99%</div>${wfLines(1, ["70%"])}</div>`).join("")}
        </div>`;
      break;
    case "faq":
      inner = `
        <div class="wf-faq">
          ${[1,2,3,4].map(() => `<div class="wf-faq-item"><span class="wf-q">Q</span>${wfLines(1, ["80%"])}</div>`).join("")}
        </div>`;
      break;
    case "form":
      inner = `
        <div class="wf-form">
          ${wfLines(1, ["40%"])}
          <div class="wf-input"></div><div class="wf-input"></div><div class="wf-input"></div>
          ${wfButton(hearing.ctaLabel || "無料相談する")}
        </div>`;
      break;
    case "cta":
      inner = `
        <div class="wf-cta-inner">
          ${wfLines(2, ["70%", "50%"])}
          ${wfButton(hearing.ctaLabel || "今すぐ申し込む")}
        </div>`;
      break;
    default:
      inner = wfLines(3);
  }

  return `
    <section class="wf-section wf-type-${section.type}" data-section-id="${section.id}">
      <div class="wf-section-label">${escapeHtml(section.name)}</div>
      ${inner}
    </section>`;
}

function generateWireframeHtml(hearing, modelKey, chosenCatchphrase) {
  const model = PDL_MODELS[modelKey];
  const sectionsHtml = model.sections
    .map((s) => renderSectionWireframe(s, hearing, modelKey, s.type === "hero" ? chosenCatchphrase : null))
    .join("\n");

  return `
  <div class="wireframe-page" style="--model-color:${model.color};">
    <div class="wf-browser-bar">
      <span class="wf-dot"></span><span class="wf-dot"></span><span class="wf-dot"></span>
      <div class="wf-url-bar">${escapeHtml(hearing.productName || "product")}-lp.example.com</div>
    </div>
    ${sectionsHtml}
  </div>`;
}

if (typeof module !== "undefined") {
  module.exports = { generateWireframeHtml };
}
