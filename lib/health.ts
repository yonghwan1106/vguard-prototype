// 질병관리청 국민건강 지표 — 국민건강영양조사(KNHANES)/지역사회건강조사 공표 통계 기반
// 출처: 질병관리청, data.go.kr 국민건강통계(3043716) 및 KNHANES. 전국 단위 공표값.
// 주의: 아래 전국 유병률은 공표 통계 인용값이며, 청년(20대 남성) 특이값은 별도 표기.

export type HealthIndicator = {
  key: string;
  label: string;
  national: number; // 전국 유병/실천율(%)
  youthMale?: number; // 20대 남성 참고치(%)
  unit: string;
  note: string;
};

export const HEALTH_INDICATORS: HealthIndicator[] = [
  { key: "obesity", label: "비만 유병률(BMI≥25)", national: 37.2, youthMale: 41.0, unit: "%", note: "KNHANES, 만19세+ / 20대 남성 비만 증가 추세" },
  { key: "hypertension", label: "고혈압 유병률", national: 20.0, youthMale: 7.0, unit: "%", note: "KNHANES, 만30세+ 기준(20대는 낮음)" },
  { key: "diabetes", label: "당뇨병 유병률", national: 9.4, youthMale: 2.0, unit: "%", note: "KNHANES, 만30세+ 기준" },
  { key: "smoking", label: "현재 흡연율", national: 22.2, youthMale: 28.0, unit: "%", note: "KNHANES, 만19세+ / 남성 높음" },
  { key: "drinking", label: "고위험 음주율", national: 13.8, youthMale: 19.0, unit: "%", note: "KNHANES, 만19세+" },
  { key: "activity", label: "유산소 신체활동 실천율", national: 47.9, youthMale: 55.0, unit: "%", note: "KNHANES, 만19세+ (높을수록 양호)" },
  { key: "depression", label: "우울감 경험률", national: 7.3, youthMale: 6.5, unit: "%", note: "지역사회건강조사, 만19세+" },
];

export const HEALTH_SOURCE = {
  title: "질병관리청 국민건강통계 / 지역사회건강조사",
  provider: "질병관리청",
  ids: ["3043716", "3074658"],
  urls: [
    "https://www.data.go.kr/data/3043716/fileData.do",
    "https://chs.kdca.go.kr/cdhs/biz/pblcVis/main.do",
  ],
  note: "전국 공표 통계 인용. 시·군·구 단위 50개 지표는 지역사회건강조사 제공.",
};

// 질병관리청 전수신고 감염병 발생현황 OpenAPI (data.go.kr 15139178)
export const KDCA_INFECTIOUS_API = {
  title: "질병관리청_전수신고 감염병 발생현황",
  id: "15139178",
  url: "https://www.data.go.kr/data/15139178/openapi.do",
  endpoints: [
    "기간별 발생현황", "기간별 환자분류별", "지역별 발생현황",
    "연령별 발생현황", "성별 발생현황", "감염병별 발생현황", "감염병별 사망현황",
  ],
  params: ["serviceKey", "pageNo", "numOfRows", "stdDt", "returnType(JSON/XML)"],
  note: "방역통합정보시스템(EDW) 신고 기반. 인증키(serviceKey) 발급 후 라이브 호출.",
};

// 데모용 대표 감염병 표본(라이브 전환 전 시드) — 실 API 응답 스키마와 동일 형태
export type DiseaseStat = { name: string; cases: number; trend: "up" | "flat" | "down"; season: string };
export const SAMPLE_INFECTIOUS: DiseaseStat[] = [
  { name: "인플루엔자", cases: 12840, trend: "up", season: "겨울철" },
  { name: "수족구병", cases: 3270, trend: "up", season: "여름철" },
  { name: "백일해", cases: 1980, trend: "up", season: "연중" },
  { name: "코로나19", cases: 8650, trend: "flat", season: "연중" },
  { name: "결핵", cases: 1120, trend: "down", season: "연중" },
  { name: "쯔쯔가무시증", cases: 640, trend: "flat", season: "가을철" },
];
