import Link from "next/link";
import { nationalTrend, activeDecline, getRow } from "@/lib/mma";
import { LineChart, fmt } from "@/components/charts";

export default function Home() {
  const trend = nationalTrend();
  const decline = activeDecline();
  const y2025 = getRow(2025, "전체")!;

  const features = [
    { href: "/simulator", emoji: "🪖", title: "예상 병역등급 시뮬레이터", desc: "키·체중·혈압·시력으로 현역/보충역 확률을 추정하고 영향 요인을 설명합니다.", tag: "병무청 신검 실데이터 캘리브레이션" },
    { href: "/coach", emoji: "💪", title: "AI 건강 코칭", desc: "등급에 영향 주는 개선가능 요인을 우선순위로 코칭합니다. (LLM)", tag: "질병청 국민건강통계" },
    { href: "/local", emoji: "🦠", title: "우리동네 감염병 브리핑", desc: "거주지 기준 감염병 발생·예방접종 정보를 안내합니다.", tag: "질병청 감염병 발생현황 API" },
    { href: "/policy", emoji: "📊", title: "지역 현역자원 정책 시뮬레이터", desc: "지역 청년 건강격차가 현역 자원에 미치는 영향을 시뮬레이션합니다.", tag: "병무청×질병청 융합" },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-b from-emerald-900 to-emerald-700 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            병무청 × 질병관리청 공공데이터 융합 · AI 코파일럿
          </span>
          <h1 className="mt-4 text-3xl sm:text-4xl font-bold leading-tight">
            청년의 건강이 곧 국가의 국방력입니다
          </h1>
          <p className="mt-3 max-w-2xl text-emerald-50/90 leading-relaxed">
            브이가드는 <b>병무청 병역판정검사</b> 실데이터와 <b>질병관리청 건강·감염병</b> 데이터를 융합해,
            청년에게는 <b>예상 병역등급 시뮬레이션과 건강 코칭</b>을, 지자체·병무청에는 <b>현역자원 손실 진단</b>을 제공하는 AI 코파일럿입니다.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/simulator" className="rounded-lg bg-white px-5 py-2.5 font-semibold text-emerald-800 hover:bg-emerald-50">
              내 예상 등급 확인하기 →
            </Link>
            <Link href="/policy" className="rounded-lg border border-white/40 px-5 py-2.5 font-semibold hover:bg-white/10">
              정책 시뮬레이터
            </Link>
          </div>
        </div>
      </section>

      {/* 문제 제기 — 실데이터 */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-6 md:grid-cols-2 items-center">
          <div>
            <h2 className="text-xl font-bold text-zinc-800">인구절벽 + 청년 건강 악화 = 현역자원 이중 위기</h2>
            <p className="mt-3 text-sm text-zinc-600 leading-relaxed">
              병무청 병역판정검사 실데이터를 보면 현역 처분 인원은 <b>2019년 {fmt(decline.from)}명</b>에서{" "}
              <b>2025년 {fmt(decline.to)}명</b>으로 <b className="text-rose-600">{decline.pct.toFixed(1)}%</b> 감소했습니다.
              인구 감소에 더해 비만·정신건강 등 청년 건강요인이 병역등급에 영향을 미치면 가용 자원은 더 줄어듭니다.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <Stat label="2025 현역 처분" value={`${fmt(y2025.active)}명`} />
              <Stat label="2025 현역률" value={`${((y2025.active / y2025.total) * 100).toFixed(1)}%`} />
              <Stat label="6년간 현역 감소" value={`${fmt(Math.abs(decline.diff))}명`} accent />
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <p className="text-sm font-semibold text-zinc-700 mb-2">전국 현역 처분 인원 추이 (실데이터)</p>
            <LineChart points={trend.map((t) => ({ label: `${t.year}`, value: t.active }))} yLabel={(v) => `${Math.round(v / 1000)}천`} />
            <p className="mt-1 text-[11px] text-zinc-400">출처: 병무청 병역판정검사 현황(data.go.kr 15062500)</p>
          </div>
        </div>
      </section>

      {/* 기능 카드 */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="text-lg font-bold text-zinc-800 mb-4">브이가드 기능</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {features.map((f) => (
            <Link key={f.href} href={f.href} className="group rounded-xl border border-zinc-200 bg-white p-5 hover:border-emerald-400 hover:shadow-sm transition">
              <div className="flex items-start gap-3">
                <span className="text-2xl">{f.emoji}</span>
                <div>
                  <h3 className="font-semibold text-zinc-800 group-hover:text-emerald-800">{f.title}</h3>
                  <p className="mt-1 text-sm text-zinc-600">{f.desc}</p>
                  <span className="mt-2 inline-block rounded bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">{f.tag}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-lg border p-3 ${accent ? "border-rose-200 bg-rose-50" : "border-zinc-200 bg-white"}`}>
      <div className="text-[11px] text-zinc-500">{label}</div>
      <div className={`mt-0.5 text-base font-bold tabular ${accent ? "text-rose-600" : "text-zinc-800"}`}>{value}</div>
    </div>
  );
}
