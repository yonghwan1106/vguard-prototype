import Link from "next/link";
import { nationalTrend, activeDecline, getRow } from "@/lib/mma";
import { bmiCauseLatest } from "@/lib/extra";
import { LineChart, fmt } from "@/components/charts";
import { Seal } from "@/components/Nav";
import { SectionHead, Panel, Tag, Stat } from "@/components/ui";

export default function Home() {
  const trend = nationalTrend();
  const decline = activeDecline();
  const y2025 = getRow(2025, "전체")!;
  const bmi = bmiCauseLatest();

  const features = [
    { href: "/simulator", no: "01", title: "예상 병역등급 시뮬레이터", desc: "키·체중·혈압·시력으로 현역/보충역 확률을 추정하고 영향 요인을 정량 설명.", tag: "학습된 로지스틱 · 정확도 94.6%" },
    { href: "/coach", no: "02", title: "AI 건강 코칭", desc: "등급에 영향 주는 개선가능 요인을 LLM이 우선순위로 코칭.", tag: "질병청 국민건강통계" },
    { href: "/chat", no: "03", title: "RAG 건강·병역 상담", desc: "검증 콘텐츠 근거로만 답하고 출처를 표기 (환각 방지).", tag: "Claude + 검증 코퍼스" },
    { href: "/policy", no: "05", title: "지역 현역자원 정책 시뮬", desc: "건강개입이 회복시키는 현역 자원과 비용을 추정.", tag: "병무청×질병청 융합" },
    { href: "/logistics", no: "06", title: "병력-군수 연계 시뮬레이터", desc: "입영 자원 변동이 군수 조달(급식·피복) 수요에 미치는 영향을 추정.", tag: "방위사업청 융합 · 3기관 완성" },
    { href: "/local", no: "04", title: "우리동네 감염병·예방접종", desc: "질병청 감염병 발생현황·예방접종 정보 라이브 연동 브리핑.", tag: "질병청 OpenAPI 2종 라이브" },
  ];

  return (
    <div>
      {/* ── HERO ── */}
      <section className="relative z-[1] overflow-hidden panel-pine">
        <div className="pointer-events-none absolute -right-16 -top-10 opacity-[0.08]">
          <Seal className="h-[460px] w-[460px] text-paper" />
        </div>
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <div className="rise kicker !text-brass">MMA · DAPA · KDCA 합동 공공데이터·AI 경진대회 — 제품·서비스 개발 부문</div>
          <h1 className="rise d1 mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.15] tracking-tight text-paper md:text-5xl">
            청년의 건강이 곧<br />국가의 국방력입니다
          </h1>
          <p className="rise d2 mt-5 max-w-2xl text-[15px] leading-relaxed text-paper/80">
            브이가드는 <b className="text-paper">병무청 병역판정검사</b> 실데이터와 <b className="text-paper">질병관리청 건강·감염병</b> 데이터를 융합해,
            청년에게는 예상 병역등급 시뮬레이션과 건강 코칭을, 지자체·병무청에는 현역자원 손실 진단을 제공하는 AI 코파일럿입니다.
          </p>
          <div className="rise d3 mt-7 flex flex-wrap gap-3">
            <Link href="/simulator" className="btn-brass px-6 py-3 text-sm">내 예상 등급 확인 →</Link>
            <Link href="/policy" className="btn-outline px-6 py-3 text-sm font-semibold text-paper hover:bg-paper/10">정책 시뮬레이터</Link>
          </div>
          <div className="rise d4 mt-9 flex flex-wrap gap-x-8 gap-y-2 border-t border-paper/15 pt-5 font-mono text-[11px] text-paper/55">
            <span>DATA · 병무청 8종 (실데이터+라이브 신검)</span>
            <span>· 질병청 3종 (감염병·예방접종 라이브)</span>
            <span>· 방위사업청 3종 (군수 조달)</span>
            <span>· AI · 다항 로지스틱 5-fold CV · 라이브 RAG</span>
          </div>
        </div>
      </section>

      {/* ── §00 현황 ── */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <SectionHead no="00" kicker="현황 진단 / STATUS" title="인구절벽 + 청년 건강 악화 = 현역자원 이중 위기"
          sub="병무청 병역판정검사 실데이터가 보여주는 현역 자원의 구조적 감소." />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rise">
            <p className="text-sm leading-relaxed text-ink/80">
              현역 처분 인원은 <b>2019년 {fmt(decline.from)}명</b>에서 <b>2025년 {fmt(decline.to)}명</b>으로
              <b className="text-oxblood"> {decline.pct.toFixed(1)}%</b> 감소했습니다. 인구 감소에 더해 비만·정신건강 등 청년 건강요인이
              병역등급에 영향을 미치면 가용 자원은 더 줄어듭니다.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <Stat label="2025 현역 처분" value={`${fmt(y2025.active)}`} sub="명" tone="pine" />
              <Stat label="2025 현역률" value={`${((y2025.active / y2025.total) * 100).toFixed(1)}%`} tone="pine" />
              <Stat label="6년간 현역 감소" value={`−${fmt(Math.abs(decline.diff))}`} sub="명" tone="oxblood" />
            </div>
            <div className="mt-3 border-l-2 border-brass2 bg-paper2/50 px-4 py-3">
              <p className="text-sm text-ink/85">
                그런데 4급(보충역) 처분의 <b className="font-mono tnum text-oxblood">{(bmi.share * 100).toFixed(1)}%</b>는
                <b className="text-ink"> 체질량지수(BMI) 사유</b>입니다({bmi.year}년 {fmt(bmi.bmiG4)}명 / 최근 {bmi.years}년 누적 {fmt(bmi.cumulative)}명).
                즉 <b className="text-pine">상당수의 등급 하락은 건강관리로 되돌릴 수 있습니다.</b>
              </p>
              <p className="mt-1 font-mono text-[10px] text-muted">SRC · 병무청 체질량지수(BMI) 사유 4급 판정 (data.go.kr 15063936)</p>
            </div>
          </div>
          <Panel tab="FIG.01 — 현역 처분 추이" className="rise d1 p-5 pt-8">
            <p className="kicker mb-2">전국 현역 처분 인원 (2019–2025, 실데이터)</p>
            <LineChart points={trend.map((t) => ({ label: `${t.year}`, value: t.active }))} yLabel={(v) => `${Math.round(v / 1000)}천`} color="#2c4536" fill="rgba(44,69,54,0.10)" />
            <p className="mt-1 font-mono text-[10px] text-muted">SRC · 병무청 병역판정검사 현황 (data.go.kr 15062500)</p>
          </Panel>
        </div>
      </section>

      {/* ── 기능 ── */}
      <section className="mx-auto max-w-6xl px-5 pb-16">
        <SectionHead kicker="기능 / MODULES" title="브이가드 모듈" />
        <div className="grid gap-px bg-line sm:grid-cols-2">
          {features.map((f, i) => (
            <Link key={f.href} href={f.href} className={`rise d${i + 1} group relative bg-panel p-6 transition-colors hover:bg-paper2`}>
              <div className="flex items-start justify-between">
                <span className="font-mono text-2xl font-semibold text-line2 group-hover:text-brass">{f.no}</span>
                <span className="font-mono text-brass2 opacity-0 transition group-hover:opacity-100">→</span>
              </div>
              <h3 className="mt-3 font-display text-lg font-bold text-ink group-hover:text-pine">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{f.desc}</p>
              <div className="mt-3"><Tag tone="brass">{f.tag}</Tag></div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
