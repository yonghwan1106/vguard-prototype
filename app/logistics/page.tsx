"use client";
import { useMemo, useState } from "react";
import { enlistTotals, contractTotals, logisticsImpact, DAPA_BIDS, ENLIST_LATEST } from "@/lib/extra";
import { LineChart, RankBars, fmt } from "@/components/charts";
import { SectionHead, Panel, Tag, Stat } from "@/components/ui";

const 억 = (won: number) => (won / 1e8).toFixed(1);

export default function LogisticsPage() {
  const [deltaPct, setDeltaPct] = useState(-10);
  const enlist = useMemo(() => enlistTotals(), []);
  const contracts = useMemo(() => contractTotals(), []);
  const impact = useMemo(() => logisticsImpact(deltaPct), [deltaPct]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <SectionHead
        no="06"
        kicker="병력·군수 연계 / DAPA LOGISTICS"
        title="병력-군수 연계 시뮬레이터"
        sub="방위사업청 군수품 조달 실데이터(군별 계약집행·식재료/피복 입찰)와 병무청 입영 시계열을 결합해, 현역자원 변동이 군수 조달 수요에 미치는 영향을 추정합니다. — 3개 개최기관 데이터 완전 융합"
      />
      <div className="mb-5 flex flex-wrap gap-2">
        <Tag tone="pine">병무청 입영현황 1998–2024 (15076839)</Tag>
        <Tag tone="brass">방위사업청 군별 계약집행 (15070269)</Tag>
        <Tag tone="brass">방위사업청 식재료·피복 입찰 (15061923·15061924)</Tag>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel tab="FIG.01 — 입영 자원 27년 추이" className="rise p-5 pt-8">
          <p className="kicker mb-2">현역병 입영 인원 (징집+모집, 병무청 실데이터)</p>
          <LineChart points={enlist.filter((e) => e.year % 2 === 0).map((e) => ({ label: `'${String(e.year).slice(2)}`, value: e.total }))} yLabel={(v) => `${Math.round(v / 10000)}만`} color="#2c4536" fill="rgba(44,69,54,0.10)" />
          <p className="mt-1 font-mono text-[10px] text-muted">1998년 {fmt(enlist[0].total)}명 → {ENLIST_LATEST.year}년 {fmt(ENLIST_LATEST.total)}명 · SRC 병무청 15076839</p>
        </Panel>
        <Panel tab="FIG.02 — 군수 계약 규모" className="rise d1 p-5 pt-8">
          <p className="kicker mb-2">방위사업청 계약집행 총액 (억원, 2015–2024)</p>
          <LineChart points={contracts.map((c) => ({ label: `'${String(c.year).slice(2)}`, value: c.total }))} yLabel={(v) => `${Math.round(v / 10000)}조`} color="#7a5b16" fill="rgba(176,114,25,0.10)" />
          <p className="mt-1 font-mono text-[10px] text-muted">SRC 방위사업청 군별 계약집행 현황(15070269)</p>
        </Panel>
      </div>

      <Panel tab="FIG.03 — 병력 변동 → 조달 영향 추정" className="rise d2 mt-6 border-l-2 border-l-brass2 p-5 pt-8">
        <p className="kicker mb-1">시나리오 시뮬레이션 / WHAT-IF</p>
        <h2 className="font-display text-lg font-bold text-pine">입영 자원이 변하면 병력 유지형 군수 수요는 얼마나 변하는가</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div>
            <div className="flex justify-between text-sm">
              <span className="text-muted">입영 자원 변화 (기준 {ENLIST_LATEST.year}년 {fmt(ENLIST_LATEST.total)}명)</span>
              <span className="font-mono font-semibold tnum text-oxblood">{deltaPct}%</span>
            </div>
            <input type="range" min={-25} max={0} step={1} value={deltaPct} onChange={(e) => setDeltaPct(parseInt(e.target.value))} className="w-full accent-pine" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Stat label="입영 자원 변화" value={`${fmt(impact.deltaHeads)}명`} tone="oxblood" />
              <Stat label="급식·피복 조달 영향(표본기준)" value={`${억(impact.totalDelta)}억원/년`} tone="brass" />
              {impact.items.map((it) => (
                <Stat key={it.label} label={it.label} value={`${억(it.deltaAmt)}억원`} sub="입찰 표본 스케일링" />
              ))}
            </div>
          </div>
          <div className="text-sm leading-relaxed text-ink/80">
            <p>
              방위사업청 <b>식재료 입찰 {DAPA_BIDS[0].count}건({억(DAPA_BIDS[0].totalAmt)}억원)</b>·<b>피복/보급품 {DAPA_BIDS[1].count}건({억(DAPA_BIDS[1].totalAmt)}억원)</b> 표본에서
              1인당 병력 유지 조달 단가를 도출하고, 병무청 입영 시계열과 결합해 병력 변동의 조달 영향을 추정합니다.
            </p>
            <p className="mt-2 text-xs text-muted">
              ※ 입찰 표본 기반 하한 추정치입니다(전체 급식·피복 예산의 일부). 운영 단계에서는 방위사업청 조달계획 OpenAPI 연동으로 전량 정밀화합니다.
              함의: 현역자원 감소는 병력 유지형 조달 축소와 1인당 유지비 상승 압력으로 이어지므로, <b className="text-ink">청년 건강개입(4급 예방)은 국방 조달 효율의 문제</b>이기도 합니다.
            </p>
          </div>
        </div>
      </Panel>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {DAPA_BIDS.map((b, i) => (
          <Panel key={b.label} tab={`FIG.0${4 + i} — ${b.label} 발주 상위`} className={`rise d${i + 2} p-5 pt-8`}>
            <p className="kicker mb-3">{b.label} 입찰 발주처 상위 (금액 기준)</p>
            <RankBars rows={b.topOrgs.map((o) => ({ label: o.org.length > 9 ? o.org.slice(0, 9) : o.org, value: o.amt / 1e8, sub: `${o.count}건` }))} unit="억" color={i === 0 ? "#2c4536" : "#7a5b16"} />
            <p className="mt-2 font-mono text-[10px] text-muted">SRC 방위사업청 {i === 0 ? "식재료 입찰정보(15061923)" : "피복및보급품 입찰정보(15061924)"} · 2024–25 공고</p>
          </Panel>
        ))}
      </div>

      <p className="mt-4 text-[11px] text-line2">※ 본 페이지로 병무청·방위사업청·질병관리청 3개 개최기관 공공데이터가 하나의 서비스 안에서 완전 융합됩니다.</p>
    </div>
  );
}
