// 정책 시뮬레이터 근거 — 건강개입→현역자원 회복 추정(등급모델 유래 탄력성).
// 임의 슬라이더 곱셈이 아니라, 학습된 등급모델로 '고위험 신체요인 개선의 현역 전환 효과'를 산출한다.
import { predictGrade } from "./gradeModel";
import { getRow, activeRate, LATEST_YEAR } from "./mma";

// 가정: 청년 1인당 연간 건강관리(검진·상담·생활습관 개입) 단가. ※ 정책 가정값(출처 표기 필요).
export const PER_CAPITA_INTERVENTION_COST = 300_000;

const NORMAL = { heightCm: 174, weightKg: 67, systolic: 115, diastolic: 75, refractionD: 1 }; // BMI 22
const HIGHRISK = { heightCm: 174, weightKg: 103, systolic: 150, diastolic: 95, refractionD: 8 }; // BMI 34, 고혈압

// 고위험 청년 1명을 정상 범위로 개선했을 때 현역 확률 상승폭(등급모델 기반)
export const UPLIFT_PER_PERSON =
  predictGrade(NORMAL).probs.active - predictGrade(HIGHRISK).probs.active;

export type ROIResult = {
  region: string;
  total: number;
  baseRate: number;
  riskReductionPP: number;
  convertedPersons: number;
  deltaActive: number;
  costTotal: number;
  costPerRecovered: number;
};

/** 고위험 신체요인 보유율을 riskReductionPP(%p) 낮출 때의 현역자원 회복·비용 */
export function interventionROI(region: string, riskReductionPP: number): ROIResult {
  const r = getRow(LATEST_YEAR, region) ?? getRow(LATEST_YEAR, "전체")!;
  const converted = (riskReductionPP / 100) * r.total;
  const deltaActive = converted * UPLIFT_PER_PERSON;
  const costTotal = converted * PER_CAPITA_INTERVENTION_COST;
  return {
    region: r.region,
    total: r.total,
    baseRate: activeRate(r),
    riskReductionPP,
    convertedPersons: converted,
    deltaActive,
    costTotal,
    costPerRecovered: deltaActive > 0 ? costTotal / deltaActive : 0,
  };
}
