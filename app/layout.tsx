import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";

export const metadata: Metadata = {
  title: "브이가드 V-GUARD · 청년 건강·병역 판정 콘솔",
  description:
    "병무청 병역판정검사 + 질병관리청 건강·감염병 공공데이터를 융합한 청년 건강·병역 AI 코파일럿. 2026 병무청·방위사업청·질병관리청 공공데이터·AI 활용 경진대회 출품작.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&family=IBM+Plex+Sans+KR:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <Nav />
        <main className="flex-1">{children}</main>
        <footer className="relative z-[1] mt-10 border-t-2 border-ink bg-paper2">
          <div className="mx-auto max-w-6xl px-5 py-8">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div>
                <div className="font-display text-lg font-bold text-ink">브이가드 <span className="text-brass">V-GUARD</span></div>
                <p className="mt-1 text-xs text-muted">청년 건강·병역 판정 콘솔 · 공공데이터 AI 코파일럿</p>
              </div>
              <div className="kicker">FILE No. MMA·DAPA·KDCA — 2026 · 제품·서비스 개발 부문</div>
            </div>
            <hr className="hairline my-5" />
            <p className="text-[11px] leading-relaxed text-muted">
              활용 공공데이터: 병무청 8종(병역판정검사 현황 15062500 · 병역판정 신체검사 정보 3064321 라이브 외) · 방위사업청 3종(군별 계약집행 15070269 · 식재료/피복 입찰 15061923·15061924) ·
              질병관리청 3종(전수신고 감염병 발생현황 15139178 라이브 · 예방접종 정보 15084296 라이브 · 국민건강통계) = 3개 개최기관 14종 융합 · (검증) 데이터안심구역 병역판정검사 병리정보 295만건
            </p>
            <p className="mt-1.5 text-[11px] text-muted">
              2026년 병무청·방위사업청·질병관리청 합동 공공데이터·AI 활용 경진대회 출품 프로토타입. 본 서비스는 참고용이며 실제 병역등급 판정은 병무청 신체검사를 따릅니다.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
