import { NextResponse } from "next/server";
import { SAMPLE_INFECTIOUS } from "@/lib/health";

export const runtime = "nodejs";
export const revalidate = 3600;

// 질병관리청 전수신고 감염병 발생현황 OpenAPI (data.go.kr 15139178)
// 엔드포인트: https://apis.data.go.kr/1790387/EIDAPIService/Disease (감염병별 발생현황)
// 오퍼레이션: /PeriodBasic /PeriodPtnt /PeriodRegion /Region /Age /Gender /Disease /death
// DATA_GO_KR_SERVICE_KEY(원본/디코딩) 설정 + data.go.kr 활용신청 승인 시 실시간, 미승인/실패 시 공표값 폴백.
const BASE = "https://apis.data.go.kr/1790387/EIDAPIService";

function publishedFallback(reason: string) {
  return NextResponse.json({
    source: "published",
    api: "질병관리청_전수신고 감염병 발생현황(15139178) · 공표값 폴백",
    note: `DATA_GO_KR_SERVICE_KEY 설정 + 해당 API(15139178) 활용신청 승인 시 실시간 전환. (${reason})`,
    asOf: "2025 공표 기준",
    diseases: SAMPLE_INFECTIOUS,
  });
}

export async function GET() {
  const key = process.env.DATA_GO_KR_SERVICE_KEY;
  if (!key) return publishedFallback("키 미설정");

  const year = 2024;
  const url = `${BASE}/Disease?serviceKey=${encodeURIComponent(key)}&pageNo=1&numOfRows=20&resType=json&searchStartYear=${year}&searchEndYear=${year}`;
  try {
    const r = await fetch(url, { next: { revalidate: 3600 } });
    if (!r.ok) return publishedFallback(`HTTP ${r.status}`);
    const text = await r.text();
    let data: unknown;
    try { data = JSON.parse(text); } catch { return publishedFallback("비JSON 응답"); }

    // 응답 스키마 방어적 파싱: items 배열에서 감염병명/발생건수 추출
    const root = data as Record<string, unknown>;
    const body = (root?.response as Record<string, unknown>)?.body ?? root;
    const itemsRaw = (body as Record<string, unknown>)?.items ?? (body as Record<string, unknown>)?.item ?? [];
    const items = Array.isArray(itemsRaw) ? itemsRaw : [itemsRaw];
    const diseases = items
      .map((it) => {
        const o = it as Record<string, unknown>;
        const name = (o.dissNm ?? o.dissKorNm ?? o.diseaseName ?? o.dissCdNm ?? o.name) as string | undefined;
        const cases = Number(o.occrCnt ?? o.dissCnt ?? o.cnt ?? o.totCnt ?? o.cases ?? 0);
        if (!name) return null;
        return { name, cases: isFinite(cases) ? cases : 0, trend: "flat" as const, season: "연중" };
      })
      .filter(Boolean)
      .slice(0, 12);

    if (!diseases.length) return publishedFallback("항목 없음");
    return NextResponse.json({
      source: "live",
      api: "질병관리청_전수신고 감염병 발생현황(15139178) · /Disease",
      asOf: `${year} 발생현황`,
      diseases,
    });
  } catch (e) {
    return publishedFallback("호출 예외");
  }
}
