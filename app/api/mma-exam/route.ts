import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 3600;

// 병무청 병역판정 신체검사 정보 OpenAPI (data.go.kr 3064321) — 2026 수검자 개인단위 신장·체중·BMI·시력
// GET https://apis.data.go.kr/1300000/jBGSSCJeongBo2/getlist?serviceKey&numOfRows&pageNo (XML)
const URL_BASE = "https://apis.data.go.kr/1300000/jBGSSCJeongBo2/getlist";

export interface ExamRecord { birth: number; year: number; region: string; height: number; weight: number; bmi: number; leftSight: number; rightSight: number }

const FALLBACK: ExamRecord[] = [
  { birth: 2007, year: 2026, region: "서울", height: 174.6, weight: 97.4, bmi: 31.9, leftSight: 0.1, rightSight: 0.1 },
  { birth: 2007, year: 2026, region: "서울", height: 178.3, weight: 68.7, bmi: 21.6, leftSight: 0.3, rightSight: 0.2 },
  { birth: 2007, year: 2026, region: "서울", height: 170.8, weight: 89.2, bmi: 30.5, leftSight: 1.0, rightSight: 0.8 },
];

function parseItems(xml: string): ExamRecord[] {
  const items: ExamRecord[] = [];
  const re = /<item>([\s\S]*?)<\/item>/g;
  let m: RegExpExecArray | null;
  const tag = (s: string, t: string) => { const mm = s.match(new RegExp(`<${t}>([^<]*)</${t}>`)); return mm ? mm[1] : ""; };
  while ((m = re.exec(xml))) {
    const s = m[1];
    items.push({
      birth: Number(tag(s, "birth")) || 0,
      year: Number(tag(s, "geomsaDt")) || 0,
      region: tag(s, "jbceong"),
      height: Number(tag(s, "height")) || 0,
      weight: Number(tag(s, "weight")) || 0,
      bmi: Number(tag(s, "bmi")) || 0,
      leftSight: Number(tag(s, "leftSight")) || 0,
      rightSight: Number(tag(s, "rightSight")) || 0,
    });
  }
  return items.filter((r) => r.height > 0);
}

export async function GET() {
  const key = process.env.DATA_GO_KR_SERVICE_KEY;
  const fallback = (reason: string) =>
    NextResponse.json({ source: "sample", api: "병무청_병역판정 신체검사 정보(3064321) · 표본 폴백", note: reason, totalCount: 96360, records: FALLBACK });
  if (!key) return fallback("키 미설정");
  try {
    const url = `${URL_BASE}?serviceKey=${encodeURIComponent(key)}&numOfRows=60&pageNo=1`;
    const r = await fetch(url, { next: { revalidate: 3600 } });
    if (!r.ok) return fallback(`HTTP ${r.status}`);
    const xml = await r.text();
    if (!xml.includes("<resultCode>00</resultCode>")) return fallback("비정상 응답");
    const records = parseItems(xml);
    if (!records.length) return fallback("항목 없음");
    const total = Number((xml.match(/<totalCount>(\d+)<\/totalCount>/) || [])[1]) || records.length;
    const avg = (f: (r: ExamRecord) => number) => records.reduce((a, c) => a + f(c), 0) / records.length;
    return NextResponse.json({
      source: "live",
      api: "병무청_병역판정 신체검사 정보(3064321) · /getlist",
      asOf: `${records[0].year} 수검`,
      totalCount: total,
      stats: { avgHeight: avg((r) => r.height), avgWeight: avg((r) => r.weight), avgBmi: avg((r) => r.bmi), obeseShare: records.filter((r) => r.bmi >= 30).length / records.length },
      records: records.slice(0, 12),
    });
  } catch {
    return fallback("호출 예외");
  }
}
