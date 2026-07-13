/**
 * LP構成ドキュメント生成ロジック
 * ヒアリング内容＋選定モデルから、実務で使える「LP構成の考え方＆ポイント」ドキュメントをHTMLで生成する。
 * 出典：『PDLモデル完全解説ガイド』『成果を創出するLP企画完全ガイド』の原文内容を反映。
 */

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function generateCatchphrases(hearing, modelKey) {
  const model = PDL_MODELS[modelKey];
  const h = {
    productName: hearing.productName || "本商品",
    usp: hearing.usp || "独自の強み",
    painFocus: hearing.coreFocus || hearing.persona || "その悩み",
    desireFocus: hearing.coreFocus || "理想"
  };
  return model.catchphraseFormulas.map((fn) => fn(h));
}

function generateDocumentHtml(hearing, diagnosis, modelKey) {
  const model = PDL_MODELS[modelKey];
  const otherModels = ["P", "D", "L"].filter((k) => k !== modelKey);
  const catchphrases = generateCatchphrases(hearing, modelKey);
  const reasons = (diagnosis && diagnosis.reasons && diagnosis.reasons[modelKey]) || [];

  const sectionRows = model.sections
    .map(
      (s, i) => `
      <tr>
        <td class="doc-num">${i + 1}</td>
        <td class="doc-section-name">${escapeHtml(s.name)}</td>
        <td class="doc-purpose">${escapeHtml(s.purpose)}</td>
        <td class="doc-points">
          <ul>${s.points.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>
        </td>
      </tr>`
    )
    .join("");

  const checklist = model.designChecklist.map((c) => `<li><i class="fa-regular fa-square-check"></i> ${escapeHtml(c)}</li>`).join("");
  const catchphraseList = catchphrases.map((c) => `<li class="catchphrase-item">「${escapeHtml(c)}」</li>`).join("");
  const corePrinciples = LP_CORE_PRINCIPLES
    .map((p, i) => `<li><strong>${i + 1}. ${escapeHtml(p.title)}</strong>：${escapeHtml(p.body)}</li>`)
    .join("");

  // マイクロモーメント選定基準表（3モデル比較）
  const selectionTableRows = MODEL_SELECTION_TABLE_ROWS
    .map((row) => `
      <tr>
        <th>${escapeHtml(row.label)}</th>
        <td class="current-model-col">${escapeHtml(model[row.key])}</td>
        ${otherModels.map((k) => `<td>${escapeHtml(PDL_MODELS[k][row.key])}</td>`).join("")}
      </tr>`)
    .join("");

  // 12の伝え方
  const techniquesHtml = TWELVE_TECHNIQUES
    .map((t) => `
      <div class="technique-card">
        <div class="technique-cat">${escapeHtml(t.category)}</div>
        <ul>${t.techniques.map((tech) => `<li>${escapeHtml(tech)}</li>`).join("")}</ul>
      </div>`)
    .join("");

  // 二大要素
  const twoElementsHtml = TWO_KEY_ELEMENTS
    .map((e) => `<div class="two-element-card"><h3>${escapeHtml(e.title)}</h3><p>${escapeHtml(e.body)}</p></div>`)
    .join("");

  // 戦略チェックリスト
  const strategyChecklistHtml = STRATEGY_CHECKLIST
    .map((c) => `<li><i class="fa-regular fa-square"></i> ${escapeHtml(c)}</li>`)
    .join("");

  // LP vs 一般Webサイト比較表
  const lpVsWebRows = LP_VS_WEBSITE_TABLE
    .map((r) => `<tr><th>${escapeHtml(r.item)}</th><td>${escapeHtml(r.website)}</td><td class="current-model-col">${escapeHtml(r.lp)}</td></tr>`)
    .join("");

  // モデル特有の戦略ノート（セカンドオピニオン／リード獲得／権威のロジック）
  let modelSpecificNoteHtml = "";
  if (model.secondOpinionStrategy) {
    modelSpecificNoteHtml = `<div class="doc-strategic-note"><strong><i class="fa-solid fa-stethoscope"></i> セカンドオピニオンの戦略性：</strong><p>${escapeHtml(model.secondOpinionStrategy)}</p></div>`;
  } else if (model.leadGenNote) {
    modelSpecificNoteHtml = `<div class="doc-strategic-note"><strong><i class="fa-solid fa-lightbulb"></i> リード獲得LPへの転用：</strong><p>${escapeHtml(model.leadGenNote)}</p></div>`;
  } else if (model.authorityLogicNote) {
    modelSpecificNoteHtml = `<div class="doc-strategic-note"><strong><i class="fa-solid fa-scale-balanced"></i> 権威のロジック：</strong><p>${escapeHtml(model.authorityLogicNote)}</p></div>`;
  }

  return `
  <div class="lp-doc" style="--model-color:${model.color}; --model-light:${model.lightColor};">
    <header class="doc-header">
      <div class="doc-header-badge"><i class="fa-solid ${model.icon}"></i> ${model.name}｜${escapeHtml(model.fullName)}</div>
      <h1>${escapeHtml(hearing.productName || "商品・サービス")} LP構成戦略ドキュメント</h1>
      <p class="doc-tagline">${escapeHtml(model.tagline)}</p>
    </header>

    <section class="doc-section">
      <h2><i class="fa-solid fa-clipboard-list"></i> 1. ヒアリング概要</h2>
      <table class="doc-hearing-table">
        <tr><th>商品・サービス名</th><td>${escapeHtml(hearing.productName)}</td></tr>
        <tr><th>ユニークセリングポイント（USP）</th><td>${escapeHtml(hearing.usp)}</td></tr>
        <tr><th>競合の商品・サービス</th><td>${escapeHtml(hearing.competitor)}</td></tr>
        <tr><th>競合LPのURL</th><td>${escapeHtml(hearing.competitorUrl)}</td></tr>
        <tr><th>ゴール・目的</th><td>${escapeHtml(hearing.goal)}</td></tr>
        <tr><th>ターゲットペルソナ</th><td>${escapeHtml(hearing.persona)}</td></tr>
        <tr><th>スケジュール</th><td>${escapeHtml(hearing.schedule)}</td></tr>
      </table>
    </section>

    <section class="doc-section">
      <h2><i class="fa-solid fa-book-open"></i> 2. LPの本質的定義（共通指針）</h2>
      <p>マーケターとデザイナーが着手前に共有すべき「LPの絶対基準」です。LPは単なる縦長のWebページではなく、ビジネスチャンスを倍増させ売上を最短距離で最大化させるための戦略的武器です。</p>
      <ul class="doc-core-principles">${corePrinciples}</ul>
      <table class="doc-compare-table">
        <thead><tr><th>比較項目</th><th>ホームページ・ネットショップ</th><th>ランディングページ（LP）</th></tr></thead>
        <tbody>${lpVsWebRows}</tbody>
      </table>
    </section>

    <section class="doc-section">
      <h2><i class="fa-solid fa-diagram-project"></i> 3. 採用モデルとその根拠</h2>
      <p>本プロジェクトは <strong>${model.name}（${escapeHtml(model.fullName)}）</strong> を採用します。</p>
      <p class="doc-persona-desc">${escapeHtml(model.personaDesc)}</p>
      <div class="doc-psychology"><strong>心理プロセス：</strong>${escapeHtml(model.psychologyFlow)}</div>
      ${
        reasons.length
          ? `<div class="doc-reasons"><strong>診断根拠：</strong><ul>${reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul></div>`
          : ""
      }
      <div class="doc-case">
        <strong><i class="fa-solid fa-trophy"></i> 参考成功事例：${escapeHtml(model.caseStudy.title)}</strong>
        <p>${escapeHtml(model.caseStudy.body)}</p>
      </div>
      <div class="doc-strategic-note"><strong><i class="fa-solid fa-chess"></i> 戦略的示唆（So What?）：</strong><p>${escapeHtml(model.strategicNote)}</p></div>
      ${modelSpecificNoteHtml}
    </section>

    <section class="doc-section">
      <h2><i class="fa-solid fa-table-cells"></i> 4. PDLモデル選定基準（マイクロモーメントの視点）</h2>
      <p>いかに優れたモデルでも、ターゲットのフェーズとズレていれば機能しません。選定の鍵は、ユーザーが接触する「マイクロモーメント（何かをしたい、知りたい、買いたいと思う瞬間）」の特定にあります。採用モデル「${model.name}」を軸に、他モデルとの違いを確認してください。</p>
      <table class="doc-selection-table">
        <thead><tr><th>選定基準</th><th class="current-model-col">${model.name}（採用）</th>${otherModels.map((k) => `<th>${PDL_MODELS[k].name}</th>`).join("")}</tr></thead>
        <tbody>${selectionTableRows}</tbody>
      </table>
      <p class="doc-suitable"><strong>${model.name}が適した商材：</strong>${escapeHtml(model.suitableProducts)}</p>
    </section>

    <section class="doc-section">
      <h2><i class="fa-solid fa-bullhorn"></i> 5. ファーストビュー・キャッチフレーズ案</h2>
      <p>${model.name}の心理特性に基づき、以下のキャッチフレーズを提案します。実際の採用時は、USPの具体性・数値の有無を確認し調整してください。</p>
      <ul class="doc-catchphrase-list">${catchphraseList}</ul>
    </section>

    <section class="doc-section">
      <h2><i class="fa-solid fa-list-ol"></i> 6. LP構成（セクション設計）の考え方</h2>
      <table class="doc-section-table">
        <thead><tr><th>#</th><th>セクション</th><th>目的・役割</th><th>設計ポイント</th></tr></thead>
        <tbody>${sectionRows}</tbody>
      </table>
    </section>

    <section class="doc-section">
      <h2><i class="fa-solid fa-scale-balanced"></i> 7. 企画段階で明確にすべき「二大要素」</h2>
      <p>デザインに着手する前に、マーケターとデザイナーは「納得のロジック」と「共感の情緒」を言語化し、完全に合意しておく必要があります。</p>
      <div class="two-elements-grid">${twoElementsHtml}</div>
    </section>

    <section class="doc-section">
      <h2><i class="fa-solid fa-toolbox"></i> 8. 成果を加速させる「12の伝え方」</h2>
      <p>ユーザーの心理変容を促すための「武器」です。${model.name}の設計において、特に重視すべき技法を選んで活用してください。</p>
      <div class="techniques-grid">${techniquesHtml}</div>
    </section>

    <section class="doc-section">
      <h2><i class="fa-solid fa-square-check"></i> 9. ${model.name}設計チェックリスト</h2>
      <ul class="doc-checklist">${checklist}</ul>
    </section>

    <section class="doc-section">
      <h2><i class="fa-solid fa-people-arrows"></i> 10. マーケター・デザイナー共通の戦略チェックリスト</h2>
      <p>LP制作の成功を再現可能なものにするため、着手前にこのリストで最終合意を形成してください。</p>
      <ul class="doc-checklist strategy-checklist">${strategyChecklistHtml}</ul>
    </section>

    <footer class="doc-footer">
      <p>本ドキュメントは『PDLモデル完全解説ガイド：成約率を最大化するランディングページ戦略』および『成果を創出するLP企画完全ガイド：マーケターとデザイナーが共通認識を持つべき「戦略的指針」』の内容に基づき生成されました。承認後、この構成に基づいたワイヤーフレームを作成します。</p>
    </footer>
  </div>`;
}

if (typeof module !== "undefined") {
  module.exports = { generateDocumentHtml, generateCatchphrases };
}
