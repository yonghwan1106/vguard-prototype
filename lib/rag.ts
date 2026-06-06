// 경량 RAG — 질병관리청/국가건강정보포털 검증 콘텐츠 코퍼스 + 키워드 코사인 검색.
// 외부 임베딩 의존 없이 동작(환각방지: 코퍼스 근거 없으면 모른다고 답하도록 프롬프트 강제).
export type Doc = { id: string; title: string; source: string; url: string; text: string };

export const CORPUS: Doc[] = [
  { id: "obesity", title: "비만과 건강", source: "질병관리청 국가건강정보포털", url: "https://health.kdca.go.kr", text: "체질량지수(BMI) 25 이상은 과체중·비만으로 분류됩니다. 비만은 고혈압·당뇨·이상지질혈증 위험을 높입니다. 주 150분 이상 중강도 유산소 운동과 식이조절로 체중을 정상범위(BMI 18.5~24.9)로 관리하는 것이 권장됩니다." },
  { id: "bmi-grade", title: "병역판정 신체등급과 체중", source: "병무청 병역판정 신체검사 기준", url: "https://www.mma.go.kr", text: "병역판정 신체검사에서 체질량지수(BMI)는 신체등급 판정 요소입니다. 고도비만 또는 저체중은 보충역(4급) 이상으로 판정될 수 있습니다. 입영 전 체중관리로 신체등급이 달라질 수 있습니다." },
  { id: "hypertension", title: "고혈압 예방과 관리", source: "질병관리청 국가건강정보포털", url: "https://health.kdca.go.kr", text: "수축기 140 또는 이완기 90mmHg 이상이면 고혈압입니다. 나트륨 섭취 줄이기, 규칙적 유산소 운동, 금연·절주, 체중관리가 혈압을 낮춥니다. 청년기 고혈압도 합병증 위험이 있어 관리가 필요합니다." },
  { id: "myopia", title: "근시와 눈 건강", source: "질병관리청 국가건강정보포털", url: "https://health.kdca.go.kr", text: "고도근시(굴절도 -6디옵터 초과)는 망막박리·녹내장 위험을 높입니다. 정기 안과 검진과 적절한 교정이 필요합니다. 굴절도가 매우 높으면 병역판정 신체등급에 영향을 줄 수 있습니다." },
  { id: "smoking", title: "금연", source: "질병관리청 국민건강영양조사·금연정책", url: "https://health.kdca.go.kr", text: "흡연은 폐질환·심혈관질환의 주요 위험요인입니다. 20대 남성 흡연율은 전국 평균보다 높습니다. 금연은 시작 시점과 무관하게 건강 이득이 크며, 금연상담전화(1544-9030)와 보건소 금연클리닉을 이용할 수 있습니다." },
  { id: "drinking", title: "절주", source: "질병관리청 국민건강영양조사", url: "https://health.kdca.go.kr", text: "고위험 음주는 간질환·고혈압 위험을 높입니다. 남성 기준 1회 7잔 이상 주 2회 이상 음주는 고위험 음주에 해당합니다. 음주량을 줄이고 음주 빈도를 낮추는 것이 권장됩니다." },
  { id: "activity", title: "신체활동", source: "질병관리청 국가건강정보포털", url: "https://health.kdca.go.kr", text: "주 150분 이상의 중강도 유산소 신체활동 또는 75분 이상의 고강도 활동이 권장됩니다. 규칙적 운동은 체중·혈압·혈당 관리와 정신건강에 도움이 됩니다." },
  { id: "vaccine", title: "성인 예방접종", source: "질병관리청 예방접종 안내", url: "https://nip.kdca.go.kr", text: "입영을 앞둔 청년은 인플루엔자(매년), Tdap(파상풍·디프테리아·백일해), A형간염(항체 미보유 시), MMR(항체 확인) 접종이 권장됩니다. 단체생활에서 감염병 집단발생 예방에 중요합니다." },
  { id: "influenza", title: "인플루엔자", source: "질병관리청 감염병포털", url: "https://dportal.kdca.go.kr", text: "인플루엔자는 겨울철에 유행하며 단체생활에서 빠르게 전파됩니다. 매년 예방접종과 손씻기·기침예절이 예방에 효과적입니다." },
  { id: "tb", title: "결핵", source: "질병관리청 결핵정보", url: "https://dportal.kdca.go.kr", text: "결핵은 공기로 전파되는 감염병입니다. 2주 이상 기침이 지속되면 검사를 받는 것이 좋습니다. 잠복결핵은 증상이 없어도 향후 발병할 수 있어 치료가 권고될 수 있습니다." },
  { id: "mental", title: "청년 정신건강", source: "질병관리청 지역사회건강조사", url: "https://chs.kdca.go.kr", text: "우울감·스트레스가 지속되면 전문기관 상담이 도움이 됩니다. 정신건강 위기상담 전화(1577-0199)를 이용할 수 있습니다. 규칙적 수면·운동·사회적 지지가 정신건강에 도움이 됩니다." },
  { id: "diabetes", title: "당뇨병 예방", source: "질병관리청 국민건강통계", url: "https://health.kdca.go.kr", text: "당뇨병은 비만·운동부족과 관련이 깊습니다. 정상 체중 유지, 규칙적 운동, 당류 섭취 줄이기가 예방에 도움이 됩니다. 공복혈당 126mg/dL 이상이면 당뇨로 진단될 수 있습니다." },
];

// 한국어 조사(비만이/병역등급에 등)에 강건하도록 문자 bigram + 영숫자 토큰 사용.
// ※ 정규식에 raw 한글을 쓰면 번들러(SWC)가 손상시키므로, 한글 판별은 charCode(0xAC00~0xD7A3)로 한다.
function isHangul(ch: string): boolean {
  const c = ch.charCodeAt(0);
  return c >= 0xac00 && c <= 0xd7a3;
}
function tokenize(s: string): string[] {
  const lower = s.toLowerCase();
  let clean = "";
  for (const ch of lower) if (isHangul(ch) || /[0-9a-z]/.test(ch)) clean += ch;
  const grams: string[] = [];
  for (let i = 0; i < clean.length - 1; i++) {
    const g = clean.slice(i, i + 2);
    if (isHangul(g[0]) || isHangul(g[1])) grams.push(g); // 한글 포함 bigram만
  }
  (lower.match(/[a-z]{2,}/g) || []).forEach((w) => grams.push(w)); // 영문 단어(bmi 등)
  return grams;
}

// 역문서빈도(IDF) 사전
const DF: Record<string, number> = {};
for (const d of CORPUS) { const seen = new Set(tokenize(d.title + " " + d.text)); seen.forEach((t) => (DF[t] = (DF[t] || 0) + 1)); }
const idf = (t: string) => Math.log((CORPUS.length + 1) / ((DF[t] || 0) + 1)) + 1;

function vec(tokens: string[]): Record<string, number> {
  const tf: Record<string, number> = {};
  tokens.forEach((t) => (tf[t] = (tf[t] || 0) + 1));
  const v: Record<string, number> = {};
  for (const t in tf) v[t] = tf[t] * idf(t);
  return v;
}
function cosine(a: Record<string, number>, b: Record<string, number>): number {
  let dot = 0, na = 0, nb = 0;
  for (const t in a) { na += a[t] * a[t]; if (b[t]) dot += a[t] * b[t]; }
  for (const t in b) nb += b[t] * b[t];
  return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

const DOC_VECS = CORPUS.map((d) => ({ doc: d, v: vec(tokenize(d.title + " " + d.text)) }));

export function retrieve(query: string, k = 3): { doc: Doc; score: number }[] {
  const qv = vec(tokenize(query));
  const ranked = DOC_VECS.map(({ doc, v }) => ({ doc, score: cosine(qv, v) })).sort((a, b) => b.score - a.score);
  // 최상위 점수가 유의미할 때만 반환(긴 문서로 코사인이 작아질 수 있어 낮은 floor 사용)
  if (!ranked.length || ranked[0].score < 0.01) return [];
  return ranked.filter((r) => r.score >= ranked[0].score * 0.3).slice(0, k);
}
