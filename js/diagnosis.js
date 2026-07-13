/**
 * PDLモデル診断ロジック
 * ヒアリング内容（USP・ゴール・ペルソナ・自由記述・価格帯・動機タイプ）から
 * P / D / L の適合度をスコアリングし、根拠付きで推奨モデルを提示する。
 */

function diagnosePDL(hearing) {
  const text = [
    hearing.usp || "",
    hearing.goal || "",
    hearing.persona || "",
    hearing.coreFocus || "",
    hearing.freeNotes || ""
  ].join(" 、 ");

  const scores = { P: 0, D: 0, L: 0 };
  const matchedKeywords = { P: [], D: [], L: [] };

  ["P", "D", "L"].forEach((key) => {
    const model = PDL_MODELS[key];
    model.triggerKeywords.forEach((kw) => {
      if (text.includes(kw)) {
        scores[key] += 9;
        matchedKeywords[key].push(kw);
      }
    });
  });

  const reasons = { P: [], D: [], L: [] };

  // 価格帯・検討度による重み付け
  if (hearing.priceRange) {
    const opt = DIAGNOSIS_QUESTIONS.priceOptions.find((o) => o.value === hearing.priceRange);
    if (opt) {
      Object.keys(opt.weight).forEach((k) => {
        scores[k] += opt.weight[k];
        if (opt.weight[k] > 0) reasons[k].push(`価格帯・検討度の傾向：「${opt.label}」`);
      });
    }
  }

  // 動機タイプによる重み付け
  if (hearing.motivation) {
    const opt = DIAGNOSIS_QUESTIONS.motivationOptions.find((o) => o.value === hearing.motivation);
    if (opt) {
      Object.keys(opt.weight).forEach((k) => {
        scores[k] += opt.weight[k];
        if (opt.weight[k] > 0) reasons[k].push(`購買動機の傾向：「${opt.label}」`);
      });
    }
  }

  ["P", "D", "L"].forEach((key) => {
    if (matchedKeywords[key].length > 0) {
      reasons[key].push(`ヒアリング文中に${PDL_MODELS[key].name}特有のキーワードを検出：${matchedKeywords[key].slice(0, 6).join("／")}`);
    }
  });

  const total = scores.P + scores.D + scores.L;
  const percentages = {
    P: total > 0 ? Math.round((scores.P / total) * 100) : 33,
    D: total > 0 ? Math.round((scores.D / total) * 100) : 33,
    L: total > 0 ? Math.round((scores.L / total) * 100) : 34
  };

  let top = "P";
  if (scores.D > scores[top]) top = "D";
  if (scores.L > scores[top]) top = "L";
  if (total === 0) top = null; // 判定材料不足

  return {
    scores,
    percentages,
    reasons,
    matchedKeywords,
    recommended: top
  };
}

if (typeof module !== "undefined") {
  module.exports = { diagnosePDL };
}
