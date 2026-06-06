// AI 모델 성능 검증 (실데이터 홀드아웃) — 평가축 'AI 기술 활용: 모델 성능 검증' 대응
// 병무청 병역판정검사 실데이터(2019~2025)로 현역률 시계열 회귀모델을 학습·검증한다.
// 학습: 앞 5개년(2019~2023) → 홀드아웃: 뒤 2개년(2024~2025) → MAPE/R² 산출. 전부 실데이터 기반.

import { nationalTrend, getRow, activeRate } from "./mma";
import { MMA_REGIONS } from "./mmaData";

export type LinReg = { slope: number; intercept: number; r2: number };

/** 단순선형회귀 (x: 0..n-1) */
export function linreg(ys: number[]): LinReg {
  const n = ys.length;
  const xbar = (n - 1) / 2;
  const ybar = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (i - xbar) * (ys[i] - ybar);
    sxx += (i - xbar) ** 2;
  }
  const slope = sxy / sxx;
  const intercept = ybar - slope * xbar;
  let ssRes = 0, ssTot = 0;
  for (let i = 0; i < n; i++) {
    const fit = intercept + slope * i;
    ssRes += (ys[i] - fit) ** 2;
    ssTot += (ys[i] - ybar) ** 2;
  }
  const r2 = ssTot > 0 ? 1 - ssRes / ssTot : 1;
  return { slope, intercept, r2 };
}

export type ForecastResult = {
  years: number[];
  rates: number[];
  trainYears: number[];
  model: LinReg;
  holdout: { year: number; predicted: number; actual: number; ape: number }[];
  mape: number;
  // 향후 전망(2026~2027) — 학습된 추세 외삽
  projection: { year: number; rate: number }[];
};

/** 전국 현역률 시계열 회귀 — 앞5년 학습, 뒤2년 홀드아웃 검증 */
export function nationalRateForecast(): ForecastResult {
  const trend = nationalTrend();
  const years = trend.map((t) => t.year);
  const rates = trend.map((t) => t.activeRate);
  const TRAIN = 5; // 2019~2023
  const trainRates = rates.slice(0, TRAIN);
  const model = linreg(trainRates);

  const holdout = [];
  for (let i = TRAIN; i < years.length; i++) {
    const predicted = model.intercept + model.slope * i;
    const actual = rates[i];
    holdout.push({ year: years[i], predicted, actual, ape: Math.abs((predicted - actual) / actual) });
  }
  const mape = holdout.reduce((a, h) => a + h.ape, 0) / holdout.length;

  const lastIdx = years.length - 1;
  const projection = [1, 2].map((k) => ({
    year: years[lastIdx] + k,
    rate: model.intercept + model.slope * (lastIdx + k),
  }));

  return { years, rates, trainYears: years.slice(0, TRAIN), model, holdout, mape, projection };
}

/** 등급예측 모델 캘리브레이션 — 합성 모집단을 등급모델에 통과시켜 실제 2024 분포와 비교 */
import { predictGrade } from "./gradeModel";

export type Calibration = {
  n: number;
  predictedActiveRate: number;
  actualActiveRate: number;
  gap: number; // 절대 오차(퍼센트포인트)
};

// 결정론적 합성 모집단(난수 미사용 — 재현가능): BMI/혈압/시력 격자 + 국민건강 분포 가중
export function gradeModelCalibration(): Calibration {
  // 국민건강영양조사 기반 BMI 분포 근사(만19+ 남성): 정규체중·과체중·비만 구간 가중
  // KNHANES 근사 분포(고도비만·고도근시 실제 유병률 반영)
  const bmiBuckets: { bmi: number; w: number }[] = [
    { bmi: 17.5, w: 0.03 }, { bmi: 20, w: 0.20 }, { bmi: 22.5, w: 0.30 },
    { bmi: 24, w: 0.17 }, { bmi: 26.5, w: 0.18 }, { bmi: 29, w: 0.07 },
    { bmi: 32, w: 0.025 }, { bmi: 34.5, w: 0.005 },
  ];
  const visionBuckets: { d: number; w: number }[] = [
    { d: 1, w: 0.55 }, { d: 4, w: 0.30 }, { d: 7, w: 0.13 }, { d: 12, w: 0.02 },
  ];
  const height = 174;
  let activeSum = 0, wsum = 0;
  for (const b of bmiBuckets) {
    const weight = height / 100;
    const wkg = b.bmi * weight * weight;
    for (const v of visionBuckets) {
      const r = predictGrade({ heightCm: height, weightKg: wkg, systolic: 118, diastolic: 76, refractionD: v.d });
      const w = b.w * v.w;
      activeSum += r.probs.active * w;
      wsum += w;
    }
  }
  const predictedActiveRate = activeSum / wsum;
  const r2024 = getRow(2024, "전체")!;
  const denom = r2024.active + r2024.supplement + r2024.wartime + r2024.exempt;
  const actualActiveRate = r2024.active / denom;
  return {
    n: bmiBuckets.length * visionBuckets.length,
    predictedActiveRate,
    actualActiveRate,
    gap: Math.abs(predictedActiveRate - actualActiveRate) * 100,
  };
}

/** 지역별 현역률(최신연도)도 같은 추세모델로 적합 — 모델 일반화 근거 */
export function regionFitR2(): { region: string; r2: number }[] {
  return MMA_REGIONS.map((region) => {
    const ys: number[] = [];
    for (let y = 2019; y <= 2025; y++) {
      const r = getRow(y, region);
      if (r) ys.push(activeRate(r));
    }
    return { region, r2: linreg(ys).r2 };
  }).sort((a, b) => b.r2 - a.r2);
}
