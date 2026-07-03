// 추가 공공데이터 파생 헬퍼 (extraData.ts는 자동생성 — 이 파일에 로직 유지)
import { BMI_CAUSE_G4, HEIGHT_DIST_2024, WEIGHT_DIST_2024, REGION_BMI_2024, ENLIST_TREND, DAPA_CONTRACT, DAPA_BIDS } from "./extraData";

/** "138미만" / "171-175.9" / "201이상" 구간 파서 → [lo, hi) */
function parseBin(bin: string): [number, number] | null {
  const m1 = bin.match(/^([\d.]+)미만/);
  if (m1) return [-Infinity, parseFloat(m1[1])];
  const m2 = bin.match(/^([\d.]+)이상/);
  if (m2) return [parseFloat(m2[1]), Infinity];
  const m3 = bin.match(/^([\d.]+)-([\d.]+)/);
  if (m3) return [parseFloat(m3[1]), parseFloat(m3[2]) + 0.1];
  return null; // 기타
}

/** 2024 병무청 실측 분포 기준 백분위(하위 %) — 병무청 15117367/15117371 */
export function percentileOf(dist: ReadonlyArray<{ bin: string; count: number }>, value: number): number {
  let below = 0, inBin = 0, total = 0;
  for (const d of dist) {
    const r = parseBin(d.bin);
    if (!r) continue;
    total += d.count;
    if (r[1] <= value) below += d.count;
    else if (r[0] <= value && value < r[1]) inBin = d.count;
  }
  if (total === 0) return 50;
  return Math.min(99.9, Math.max(0.1, ((below + inBin / 2) / total) * 100));
}
export const heightPercentile = (cm: number) => percentileOf(HEIGHT_DIST_2024, cm);
export const weightPercentile = (kg: number) => percentileOf(WEIGHT_DIST_2024, kg);

/** BMI 사유 4급 최신 통계 — 병무청 15063936 */
export function bmiCauseLatest() {
  const last = BMI_CAUSE_G4[BMI_CAUSE_G4.length - 1];
  const sum = BMI_CAUSE_G4.reduce((a, r) => a + r.bmiG4, 0);
  return { ...last, share: last.bmiG4 / last.g4, cumulative: sum, years: BMI_CAUSE_G4.length };
}

/** 지방청별 비만율 랭킹 — 병무청 15117369 */
export function obesityRanking() {
  return [...REGION_BMI_2024].sort((a, b) => b.obesePct - a.obesePct);
}

/** 입영 총원 추이(징집+모집) — 병무청 15076839 */
export function enlistTotals() {
  return ENLIST_TREND.map((r) => ({ year: r.year, total: r.draft + r.recruit }));
}
export const ENLIST_LATEST = (() => { const t = ENLIST_TREND[ENLIST_TREND.length - 1]; return { year: t.year, total: t.draft + t.recruit }; })();

/** 방사청 연도별 계약 총액(억원) — 15070269 */
export function contractTotals() {
  return DAPA_CONTRACT.map((r) => ({
    year: r.year,
    total: Object.entries(r).filter(([k]) => k !== "year").reduce((a, [, v]) => a + (v as number), 0),
  }));
}

/** 병력→군수 연계 추정 — 방사청 입찰 표본(15061923/15061924) 기반 1인당 단가 스케일링 */
export function logisticsImpact(deltaPct: number) {
  const perHead = DAPA_BIDS.map((b) => ({ label: b.label, perHead: b.totalAmt / ENLIST_LATEST.total }));
  const deltaHeads = Math.round(ENLIST_LATEST.total * (deltaPct / 100));
  const items = perHead.map((p) => ({ label: p.label, deltaAmt: p.perHead * deltaHeads }));
  return { deltaHeads, items, totalDelta: items.reduce((a, c) => a + c.deltaAmt, 0), base: ENLIST_LATEST };
}

export { BMI_CAUSE_G4, REGION_BMI_2024, HEIGHT_DIST_2024, WEIGHT_DIST_2024, ENLIST_TREND, DAPA_CONTRACT, DAPA_BIDS };
