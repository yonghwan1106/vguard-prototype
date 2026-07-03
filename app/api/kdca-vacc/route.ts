import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 86400;

// 질병관리청 예방접종(대상 감염병 관련) 정보 OpenAPI (data.go.kr 15084296)
// GET https://apis.data.go.kr/1790387/vcninfo/getCondVcnCd?serviceKey&pageNo&numOfRows (XML) — 국가예방접종 대상 감염병 코드·명
const URL_BASE = "https://apis.data.go.kr/1790387/vcninfo/getCondVcnCd";

// 입영 전 권장 접종과의 매칭 키워드
const PRE_ENLIST = ["인플루엔자", "파상풍", "디프테리아", "백일해", "A형간염", "홍역", "유행성이하선염", "풍진", "수두", "폐렴구균"];

const FALLBACK = ["결핵 (Tuberculosis)", "B형간염 (Hepatitis B)", "디프테리아 (Diphtheria)", "파상풍 (Tetanus)", "백일해 (Pertussis)", "홍역 (Measles)", "유행성이하선염 (Mumps)", "풍진 (Rubella)", "수두 (Varicella)", "인플루엔자 (Influenza)", "A형간염 (Hepatitis A)", "폐렴구균 감염증(Streptococcus pneumoniae)"];

export async function GET() {
  const key = process.env.DATA_GO_KR_SERVICE_KEY;
  const build = (source: string, names: string[], note?: string) =>
    NextResponse.json({
      source,
      api: "질병관리청_예방접종(대상 감염병 관련) 정보(15084296) · /getCondVcnCd",
      note,
      total: names.length,
      diseases: names.map((n) => ({ name: n, preEnlist: PRE_ENLIST.some((k) => n.includes(k)) })),
    });
  if (!key) return build("fallback", FALLBACK, "키 미설정");
  try {
    const url = `${URL_BASE}?serviceKey=${encodeURIComponent(key)}&pageNo=1&numOfRows=30`;
    const r = await fetch(url, { next: { revalidate: 86400 } });
    if (!r.ok) return build("fallback", FALLBACK, `HTTP ${r.status}`);
    const xml = await r.text();
    if (!xml.includes("<resultCode>00</resultCode>")) return build("fallback", FALLBACK, "비정상 응답");
    const names = [...xml.matchAll(/<cdNm>([^<]+)<\/cdNm>/g)].map((m) => m[1].trim());
    if (!names.length) return build("fallback", FALLBACK, "항목 없음");
    return build("live", names);
  } catch {
    return build("fallback", FALLBACK, "호출 예외");
  }
}
