import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "브이가드 V-Guard | 청년 건강·병역 코파일럿",
  description:
    "병무청 병역판정검사 + 질병관리청 건강·감염병 공공데이터를 융합한 청년 건강·병역 AI 코파일럿. 2026 병무청·방위사업청·질병관리청 공공데이터·AI 활용 경진대회 출품작.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50">
        <Nav />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-zinc-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-zinc-500 leading-relaxed">
            <p className="font-semibold text-zinc-700">브이가드(V-Guard) · 청년 건강·병역 코파일럿</p>
            <p className="mt-1">
              활용 공공데이터: 병무청 병역판정검사 현황(data.go.kr 15062500) · 질병관리청 전수신고 감염병 발생현황(15139178) ·
              국민건강통계/지역사회건강조사 · (검증) 데이터안심구역 병역판정검사 병리정보
            </p>
            <p className="mt-1 text-zinc-400">
              2026년 병무청·방위사업청·질병관리청 합동 공공데이터·AI 활용 경진대회 출품 프로토타입. 본 서비스는 참고용이며 실제 병역등급 판정은 병무청 신체검사를 따릅니다.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
