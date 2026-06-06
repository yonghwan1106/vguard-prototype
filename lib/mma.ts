// 병무청 병역판정검사 실데이터 파생 헬퍼 (순수 함수, 서버/클라이언트 공용)
import { MMA_EXAM_DATA, MMA_YEARS, MMA_REGIONS, type ExamRow } from "./mmaData";

export function getRow(year: number, region: string): ExamRow | undefined {
  return MMA_EXAM_DATA.find((r) => r.year === year && r.region === region);
}

export function activeRate(r: ExamRow): number {
  return r.total > 0 ? r.active / r.total : 0;
}

/** 연도별 전국('전체') 추이 + 현역률 */
export function nationalTrend() {
  return MMA_YEARS.map((y) => {
    const r = getRow(y, "전체")!;
    return {
      year: y,
      total: r.total,
      active: r.active,
      supplement: r.supplement,
      wartime: r.wartime,
      exempt: r.exempt,
      activeRate: activeRate(r),
    };
  });
}

/** 특정 연도 지방청별 현역률(전체 제외), 정렬 옵션 */
export function regionsByYear(year: number, sort: "active" | "name" = "active") {
  const rows = MMA_REGIONS.map((region) => {
    const r = getRow(year, region)!;
    return {
      region,
      total: r.total,
      active: r.active,
      supplement: r.supplement,
      activeRate: activeRate(r),
    };
  });
  if (sort === "active") rows.sort((a, b) => b.activeRate - a.activeRate);
  return rows;
}

/** 최신 연도 */
export const LATEST_YEAR = MMA_YEARS[MMA_YEARS.length - 1];

/** 현역 자원 변화: 2019 대비 최신연도 현역 처분 감소 */
export function activeDecline() {
  const a = getRow(2019, "전체")!;
  const b = getRow(LATEST_YEAR, "전체")!;
  const diff = b.active - a.active;
  return {
    from: a.active,
    to: b.active,
    diff,
    pct: (diff / a.active) * 100,
    fromYear: 2019,
    toYear: LATEST_YEAR,
  };
}

/**
 * 정책 시뮬레이터: 특정 지방청에서 현역률이 dPP(퍼센트포인트)만큼 변하면
 * 연간 현역 처분 인원이 몇 명 변하는지(최신 처분인원 기준).
 */
export function resourceLossSim(region: string, dPP: number, year = LATEST_YEAR) {
  const r = getRow(year, region) ?? getRow(year, "전체")!;
  const base = activeRate(r);
  const newRate = Math.max(0, Math.min(1, base + dPP / 100));
  const baseActive = Math.round(base * r.total);
  const newActive = Math.round(newRate * r.total);
  return {
    region: r.region,
    year,
    total: r.total,
    baseRate: base,
    newRate,
    baseActive,
    newActive,
    delta: newActive - baseActive,
  };
}

export { MMA_YEARS, MMA_REGIONS };
export type { ExamRow };
