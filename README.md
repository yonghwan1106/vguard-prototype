# 브이가드 (V-Guard) — 청년 건강·병역 코파일럿

2026년 병무청·방위사업청·질병관리청 합동 공공데이터·AI 활용 경진대회 **제품·서비스 개발 부문** 출품 프로토타입.

병무청 병역판정검사 데이터 + 질병관리청 건강·감염병 데이터를 융합해, 청년에게 **예상 병역등급 시뮬레이션·AI 건강 코칭**을, 지자체·병무청에 **현역자원 손실 진단**을 제공하는 양면형 AI 서비스.

## 기능
- `/simulator` 예상 병역등급 시뮬레이터 (설명가능 AI)
- `/coach` AI 건강 코칭 (Claude LLM, 키 없으면 규칙기반 폴백)
- `/local` 우리동네 감염병·예방접종 브리핑
- `/policy` 지역 현역자원 정책 시뮬레이터
- `/about` 데이터·AI 모델카드·출처

## 활용 공공데이터 (실데이터)
- 병무청 병역판정검사 현황 — data.go.kr 15062500 (2019~2025, 105행 임베드)
- 질병관리청 전수신고 감염병 발생현황 — data.go.kr 15139178 (OpenAPI)
- 질병관리청 국민건강통계/지역사회건강조사 — 3043716 / 3074658
- (검증) 데이터안심구역 병역판정검사 병리정보 295만건

## 로컬 실행
```bash
npm install
npm run dev      # http://localhost:3000 (webpack — 한글 경로 Turbopack panic 회피)
npm run build    # 프로덕션 빌드 (webpack)
```
> ⚠️ 상위 폴더명이 한글이라 **반드시 webpack**(`--webpack`)으로 실행합니다. Turbopack은 한글 경로에서 panic이 발생합니다(package.json 스크립트에 이미 적용).

## 환경변수 (라이브 전환 시)
`.env.local` 생성 (`.env.example` 참조):
```
ANTHROPIC_API_KEY=sk-ant-...      # F2 AI 코칭 (없으면 규칙기반 폴백)
DATA_GO_KR_SERVICE_KEY=...        # 질병청 감염병 OpenAPI 라이브 호출(15139178)
```

## Vercel 배포
1. GitHub 저장소 push (yonghwan1106/vguard 등)
2. Vercel New Project → 저장소 선택
3. Environment Variables에 위 키 등록
4. Build Command 기본값(`next build --webpack`) 사용 → Deploy

## 기술
Next.js 16 (App Router) · TypeScript · Tailwind v4 · 외부 차트 의존성 없는 SVG 시각화.
