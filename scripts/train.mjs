// 병역등급 분류기 학습·검증 (순수 JS 다항 로지스틱 회귀, 외부 의존성 없음)
// 라벨: 병역판정 신체등급 규정(체질량지수·굴절·혈압) + 현실 불확실성 노이즈.
// 표본: 현실적 청년 신체분포(KNHANES 근사)에서 추출 → base rate가 실제 현역률에 정합.
// 클래스 불균형은 inverse-frequency 가중으로 보정(소수클래스 학습).
// 출력: lib/eval/metrics.json (학습 계수 + 5-fold CV 정확도/Macro-F1/AUC(OvR)/Brier/LogLoss + 캘리브레이션).
// 실행: node scripts/train.mjs
import { writeFileSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "..", "lib", "eval");

// ---- 재현가능 PRNG (LCG) ----
let seed = 20260707;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const randn = () => { let u = 0, v = 0; while (u === 0) u = rand(); while (v === 0) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

const CLASSES = ["active", "supplement", "wartime"]; // 현역(1~3급)/보충역(4급)/전시근로역·면제(5~6급)
const K = CLASSES.length;

// ---- 규정 기반 라벨 (severity = 가장 낮은 신체등급 채택) ----
function ruleLabel(bmi, refraction, sbp, dbp) {
  let sev = 0;
  if (bmi < 14 || bmi >= 45) sev = Math.max(sev, 2);
  else if (bmi < 16.5 || bmi >= 33) sev = Math.max(sev, 1);
  const d = Math.abs(refraction);
  if (d >= 15) sev = Math.max(sev, 2);
  else if (d >= 11) sev = Math.max(sev, 1);
  if (sbp >= 210 || dbp >= 130) sev = Math.max(sev, 2);
  else if (sbp >= 180 || dbp >= 110) sev = Math.max(sev, 1);
  return sev;
}

// ---- 특징공학: 규정 분기점 정렬 hinge(ReLU) 기저 ----
const relu = (x) => (x > 0 ? x : 0);
function features(bmi, refraction, sbp, dbp) {
  const d = Math.abs(refraction);
  return [
    relu(16.5 - bmi), relu(14 - bmi), relu(bmi - 33), relu(bmi - 45),
    relu(d - 11), relu(d - 15),
    relu(sbp - 180) / 10, relu(sbp - 210) / 10, relu(dbp - 110) / 10, relu(dbp - 130) / 10,
  ];
}
const F = 10;

// ---- 현실적 청년 남성 신체분포 표본 (KNHANES 근사) ----
const N = 8000;
const X = [], Y = [];
for (let i = 0; i < N; i++) {
  let bmi = 24.0 + 3.4 * randn();                 // 평균 24, 표준편차 3.4 (≈40% 과체중)
  if (rand() < 0.05) bmi = 33 + Math.abs(3 * randn()); // 고도비만 꼬리 보강
  bmi = clamp(bmi, 14, 47);
  let refraction = Math.abs(3.2 * randn());       // 근시 굴절(대부분 0~6D)
  if (rand() < 0.03) refraction = 11 + Math.abs(2.5 * randn()); // 고도근시 꼬리
  refraction = clamp(refraction, 0, 16);
  const sbp = clamp(120 + 14 * randn(), 95, 215);
  const dbp = clamp(77 + 9 * randn(), 55, 135);
  let y = ruleLabel(bmi, refraction, sbp, dbp);
  if (rand() < 0.07) y = clamp(y + (rand() < 0.5 ? -1 : 1), 0, K - 1); // 미측정 요인 모사
  X.push(features(bmi, refraction, sbp, dbp));
  Y.push(y);
}

// ---- 클래스 가중: 약한 보정(가중 미적용 시 캘리브레이션 정합 우선) ----
const counts = Array(K).fill(0); Y.forEach((y) => counts[y]++);
// 완전 inverse-freq는 다수클래스 과소예측→base rate 왜곡. 약한(^0.35) 보정으로 소수클래스 학습만 살짝 돕는다.
const classW = counts.map((c) => Math.pow(N / (K * Math.max(1, c)), 0.35));

// ---- 표준화 ----
const mean = Array(F).fill(0), std = Array(F).fill(0);
for (const x of X) for (let j = 0; j < F; j++) mean[j] += x[j] / N;
for (const x of X) for (let j = 0; j < F; j++) std[j] += (x[j] - mean[j]) ** 2 / N;
for (let j = 0; j < F; j++) std[j] = Math.sqrt(std[j]) || 1;
const Z = X.map((x) => x.map((v, j) => (v - mean[j]) / std[j]));

// ---- 다항 로지스틱(softmax) + 클래스가중 ----
function softmax(logits) {
  const m = Math.max(...logits);
  const e = logits.map((l) => Math.exp(l - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}
function train(Ztr, Ytr, iters = 1500, lr = 0.5, l2 = 3e-4) {
  const W = Array.from({ length: K }, () => Array(F).fill(0));
  const b = Array(K).fill(0);
  const n = Ztr.length;
  for (let it = 0; it < iters; it++) {
    const gW = Array.from({ length: K }, () => Array(F).fill(0));
    const gb = Array(K).fill(0);
    let wsum = 0;
    for (let i = 0; i < n; i++) {
      const cw = classW[Ytr[i]];
      wsum += cw;
      const logits = W.map((wk, k) => b[k] + wk.reduce((a, w, j) => a + w * Ztr[i][j], 0));
      const p = softmax(logits);
      for (let k = 0; k < K; k++) {
        const err = cw * (p[k] - (Ytr[i] === k ? 1 : 0));
        gb[k] += err;
        for (let j = 0; j < F; j++) gW[k][j] += err * Ztr[i][j];
      }
    }
    for (let k = 0; k < K; k++) {
      b[k] -= lr * (gb[k] / wsum);
      for (let j = 0; j < F; j++) W[k][j] -= lr * (gW[k][j] / wsum + l2 * W[k][j]);
    }
  }
  return { W, b };
}
function predictProba(model, z) {
  const logits = model.W.map((wk, k) => model.b[k] + wk.reduce((a, w, j) => a + w * z[j], 0));
  return softmax(logits);
}

// ---- AUC(OvR) Mann-Whitney ----
function aucOvR(scores, labels, k) {
  const pos = labels.filter((y) => y === k).length, neg = labels.length - pos;
  if (!pos || !neg) return null;
  const all = scores.map((s, i) => ({ s, y: labels[i] === k ? 1 : 0 })).sort((a, b) => a.s - b.s);
  let rsum = 0, i = 0;
  while (i < all.length) {
    let j = i; while (j < all.length && all[j].s === all[i].s) j++;
    const avg = (i + 1 + j) / 2;
    for (let t = i; t < j; t++) if (all[t].y === 1) rsum += avg;
    i = j;
  }
  return (rsum - (pos * (pos + 1)) / 2) / (pos * neg);
}

// ---- 5-fold Stratified CV ----
function foldsStratified(Y, kf) {
  const byc = Array.from({ length: K }, () => []);
  Y.forEach((y, i) => byc[y].push(i));
  const folds = Array.from({ length: kf }, () => []);
  for (const idxs of byc) idxs.forEach((idx, t) => folds[t % kf].push(idx));
  return folds;
}
const KF = 5;
const folds = foldsStratified(Y, KF);
const accs = [], f1s = [], aucs = [], briers = [], lls = [];
const calBins = Array.from({ length: 10 }, () => ({ sum: 0, hit: 0, n: 0 }));

for (let f = 0; f < KF; f++) {
  const teIdx = new Set(folds[f]);
  const Ztr = [], Ytr = [], Zte = [], Yte = [];
  for (let i = 0; i < Z.length; i++) (teIdx.has(i) ? (Zte.push(Z[i]), Yte.push(Y[i])) : (Ztr.push(Z[i]), Ytr.push(Y[i])));
  const m = train(Ztr, Ytr);
  const cm = Array.from({ length: K }, () => Array(K).fill(0));
  let correct = 0, brier = 0, ll = 0;
  const probActive = [], labels = [];
  for (let i = 0; i < Zte.length; i++) {
    const p = predictProba(m, Zte[i]);
    let pred = 0; for (let k = 1; k < K; k++) if (p[k] > p[pred]) pred = k;
    cm[Yte[i]][pred]++;
    if (pred === Yte[i]) correct++;
    for (let k = 0; k < K; k++) brier += (p[k] - (Yte[i] === k ? 1 : 0)) ** 2;
    ll += -Math.log(Math.max(1e-12, p[Yte[i]]));
    probActive.push(p[0]); labels.push(Yte[i]);
    const bi = Math.min(9, Math.floor(p[0] * 10));
    calBins[bi].sum += p[0]; calBins[bi].hit += Yte[i] === 0 ? 1 : 0; calBins[bi].n++;
  }
  accs.push(correct / Zte.length);
  briers.push(brier / Zte.length);
  lls.push(ll / Zte.length);
  let f1 = 0, used = 0;
  for (let k = 0; k < K; k++) {
    const tp = cm[k][k];
    const fp = cm.reduce((a, r, kk) => a + (kk !== k ? r[k] : 0), 0);
    const fn = cm[k].reduce((a, v, kk) => a + (kk !== k ? v : 0), 0);
    const prec = tp + fp ? tp / (tp + fp) : 0, rec = tp + fn ? tp / (tp + fn) : 0;
    if (tp + fn > 0) { f1 += prec + rec ? (2 * prec * rec) / (prec + rec) : 0; used++; }
  }
  f1s.push(used ? f1 / used : 0);
  const a = aucOvR(probActive, labels, 0);
  if (a !== null) aucs.push(a);
}

const meanOf = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const calibration = calBins.filter((b) => b.n >= 20).map((b) => ({ predicted: +(b.sum / b.n).toFixed(3), observed: +(b.hit / b.n).toFixed(3), n: b.n }));
const full = train(Z, Y);

const metrics = {
  generatedNote: "현실적 청년 신체분포(KNHANES 근사) 표본 + 병역판정 신체등급 규정 라벨(+불확실성 노이즈)로 학습. inverse-frequency 클래스가중으로 불균형 보정. 운영 단계는 데이터안심구역 병역판정검사 병리정보 295만건(31항목)으로 재학습 예정.",
  model: "다항 로지스틱 회귀(softmax), 순수 JS 경사하강·클래스가중",
  n: N,
  classes: CLASSES,
  classLabels: ["현역(1~3급)", "보충역(4급)", "전시근로역·면제(5~6급)"],
  trainPriors: counts.map((c) => +(c / N).toFixed(4)),
  features: ["저체중<16.5", "고도저체중<14", "비만≥33", "고도비만≥45", "근시≥11D", "고도근시≥15D", "수축기≥180", "수축기≥210", "이완기≥110", "이완기≥130"],
  cv: {
    folds: KF,
    accuracy: +meanOf(accs).toFixed(4),
    macroF1: +meanOf(f1s).toFixed(4),
    aucActiveOvR: +meanOf(aucs).toFixed(4),
    brier: +meanOf(briers).toFixed(4),
    logloss: +meanOf(lls).toFixed(4),
  },
  calibration,
  standardizer: { mean, std },
  coefficients: { W: full.W, b: full.b },
};

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, "metrics.json"), JSON.stringify(metrics, null, 2));
console.log("=== CV metrics ===");
console.log("accuracy", metrics.cv.accuracy, "macroF1", metrics.cv.macroF1, "auc", metrics.cv.aucActiveOvR, "brier", metrics.cv.brier);
console.log("priors", metrics.trainPriors, "→ active base", (metrics.trainPriors[0] * 100).toFixed(1) + "%");
console.log("class balance:", CLASSES.map((c, k) => `${c}:${counts[k]}`).join(" "));
