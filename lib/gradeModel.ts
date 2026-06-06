// 예상 병역등급 예측 — 학습된 다항 로지스틱 회귀(softmax) 모델.
// 계수·표준화·성능지표는 scripts/train.mjs 가 병역판정 신체등급 규정 라벨(+노이즈)로 5-fold CV 학습해 산출(lib/eval/metrics.json).
// ※ 운영 단계는 데이터안심구역 병역판정검사 병리정보 295만건(31항목)으로 재학습 예정.
import metrics from "./eval/metrics.json";
import { getRow, activeRate } from "./mma";

export type GradeKey = "active" | "supplement" | "wartime";

export const GRADE_LABELS: Record<GradeKey, string> = {
  active: "현역 (1~3급)",
  supplement: "보충역 (4급)",
  wartime: "전시근로역·면제 (5~6급)",
};

export type GradeInput = {
  heightCm: number;
  weightKg: number;
  systolic: number;
  diastolic: number;
  refractionD: number;
};

export type Factor = {
  name: string;
  effect: "현역↑" | "현역↓" | "중립";
  detail: string;
  contributionPP: number; // 이 요인이 현역 확률에 기여한 퍼센트포인트(ablation 기반)
};

export type GradeResult = {
  bmi: number;
  probs: Record<GradeKey, number>;
  dominant: GradeKey;
  factors: Factor[];
};

const CLASSES = metrics.classes as GradeKey[];
const { mean, std } = metrics.standardizer as { mean: number[]; std: number[] };
const W = metrics.coefficients.W as number[][];
const B = metrics.coefficients.b as number[];

const relu = (x: number) => (x > 0 ? x : 0);

// scripts/train.mjs 의 features() 와 반드시 동일
function features(bmi: number, refraction: number, sbp: number, dbp: number): number[] {
  const d = Math.abs(refraction);
  return [
    relu(16.5 - bmi), relu(14 - bmi), relu(bmi - 33), relu(bmi - 45),
    relu(d - 11), relu(d - 15),
    relu(sbp - 180) / 10, relu(sbp - 210) / 10, relu(dbp - 110) / 10, relu(dbp - 130) / 10,
  ];
}

function proba(bmi: number, refraction: number, sbp: number, dbp: number): Record<GradeKey, number> {
  const f = features(bmi, refraction, sbp, dbp);
  const z = f.map((v, j) => (v - mean[j]) / (std[j] || 1));
  const logits = W.map((wk, k) => B[k] + wk.reduce((a, w, j) => a + w * z[j], 0));
  const m = Math.max(...logits);
  const e = logits.map((l) => Math.exp(l - m));
  const s = e.reduce((a, b) => a + b, 0);
  const p = e.map((v) => v / s);
  const out = {} as Record<GradeKey, number>;
  CLASSES.forEach((c, k) => (out[c] = p[k]));
  return out;
}

function bmiOf(input: GradeInput): number {
  const h = input.heightCm / 100;
  return h > 0 ? input.weightKg / (h * h) : 0;
}

export function predictGrade(input: GradeInput): GradeResult {
  const bmi = bmiOf(input);
  const probs = proba(bmi, input.refractionD, input.systolic, input.diastolic);
  const pActive = probs.active;

  // ablation 기반 정량 기여도: 해당 요인을 '정상'으로 되돌렸을 때 현역확률 변화
  const NORMAL = { bmi: 21.5, refraction: 0, sbp: 118, dbp: 76 };
  const factorSpec: { name: string; ablate: () => number; detail: (pp: number) => string }[] = [
    {
      name: `BMI ${bmi.toFixed(1)}`,
      ablate: () => proba(NORMAL.bmi, input.refractionD, input.systolic, input.diastolic).active,
      detail: () =>
        bmi >= 33 ? "비만 — 보충역 경계, 체중관리 시 현역 전환 여지" :
        bmi >= 25 ? "과체중 — 현역 확률 저하 요인, 개선 가능" :
        bmi < 16.5 ? "저체중 — 보충역 경계" : "정상 체질량지수",
    },
    {
      name: `근시 -${Math.abs(input.refractionD).toFixed(1)}D`,
      ablate: () => proba(bmi, 0, input.systolic, input.diastolic).active,
      detail: () =>
        Math.abs(input.refractionD) >= 11 ? "고도근시 — 4급 가능(개선 어려움)" :
        Math.abs(input.refractionD) >= 6 ? "중등도 근시 — 통상 현역" : "경도/정상 시력",
    },
    {
      name: `혈압 ${input.systolic}/${input.diastolic}`,
      ablate: () => proba(bmi, input.refractionD, NORMAL.sbp, NORMAL.dbp).active,
      detail: () =>
        input.systolic >= 180 || input.diastolic >= 110 ? "고도 고혈압 — 등급 하향 요인, 관리 필요" :
        input.systolic >= 140 || input.diastolic >= 90 ? "고혈압 단계 — 관리 권고" : "정상 혈압",
    },
  ];

  const factors: Factor[] = factorSpec.map((fs) => {
    const pp = (pActive - fs.ablate()) * 100; // +면 현역에 유리, -면 불리
    return {
      name: fs.name,
      effect: pp > 0.5 ? "현역↑" : pp < -0.5 ? "현역↓" : "중립",
      detail: fs.detail(pp),
      contributionPP: pp,
    };
  });

  let dominant: GradeKey = CLASSES[0];
  for (const k of CLASSES) if (probs[k] > probs[dominant]) dominant = k;

  return { bmi, probs, dominant, factors };
}

// 시간축 개입 시뮬레이션 — '되돌릴 수 있는 등급'(reversibility)
export type InterventionPlan = { weightLossPerMonth: number; bpReductionTotal: number };
export function predictGradeTrajectory(input: GradeInput, plan: InterventionPlan, months = 6) {
  const series: { month: number; activeProb: number; bmi: number; dominant: GradeKey }[] = [];
  for (let mth = 0; mth <= months; mth++) {
    const w = Math.max(40, input.weightKg - plan.weightLossPerMonth * mth);
    const sbp = Math.max(110, input.systolic - (plan.bpReductionTotal * mth) / months);
    const dbp = Math.max(70, input.diastolic - (plan.bpReductionTotal * 0.6 * mth) / months);
    const r = predictGrade({ ...input, weightKg: w, systolic: sbp, diastolic: dbp });
    series.push({ month: mth, activeProb: r.probs.active, bmi: r.bmi, dominant: r.dominant });
  }
  return series;
}

// 베이스라인(전국 2024 실데이터, 3-class: 전시근로역+면제 병합)
function baseline(): Record<GradeKey, number> {
  const r = getRow(2024, "전체")!;
  const denom = r.active + r.supplement + r.wartime + r.exempt;
  return {
    active: r.active / denom,
    supplement: r.supplement / denom,
    wartime: (r.wartime + r.exempt) / denom,
  };
}
export const BASELINE_2024 = baseline();

// 모델 성능지표(학습·검증) — /about·/validation 렌더용
export const MODEL_METRICS = metrics.cv as {
  folds: number; accuracy: number; macroF1: number; aucActiveOvR: number; brier: number; logloss: number;
};
export const MODEL_META = { n: metrics.n as number, model: metrics.model as string, note: metrics.generatedNote as string };
export const MODEL_CALIBRATION = metrics.calibration as { predicted: number; observed: number; n: number }[];

export function calibrationTable() {
  const r = getRow(2024, "전체")!;
  return { year: 2024, activeRate: activeRate(r), counts: { active: r.active, supplement: r.supplement, wartime: r.wartime + r.exempt, total: r.total } };
}
