"use client";
import { useState, useMemo } from "react";
import { regionsByYear, MMA_REGIONS, LATEST_YEAR } from "@/lib/mma";
import { interventionROI, UPLIFT_PER_PERSON, PER_CAPITA_INTERVENTION_COST } from "@/lib/policy";
import { obesityRanking } from "@/lib/extra";
import { RankBars, fmt } from "@/components/charts";
import { SectionHead, Panel, Tag, Stat } from "@/components/ui";

export default function PolicyPage() {
  const [region, setRegion] = useState<string>("전체");
  const [riskPP, setRiskPP] = useState(2);

  const ranking = useMemo(
    () => regionsByYear(LATEST_YEAR, "active").map((r) => ({ label: r.region, value: r.activeRate * 100, sub: `${fmt(r.active)}명` })),
    []
  );
  const roi = useMemo(() => interventionROI(region, riskPP), [region, riskPP]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <SectionHead
        no="05"
        kicker="정책 시뮬 / POLICY"
        title="지역 현역자원 정책 시뮬레이터"
        sub="병무청 현역률 실데이터와 등급모델 유래 개입 탄력성을 결합해, 청년 건강개입의 현역자원 회복 효과·비용을 추정합니다. (지자체·병무청 정책 의사결정 지원)"
      />

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Panel tab="FIG.01 — 지방청별 현역률" className="rise p-5 pt-8">
          <p className="kicker mb-3">지방청별 현역률 ({LATEST_YEAR}, 실데이터)</p>
          <RankBars rows={ranking} unit="%" color="#2c4536" />
          <p className="mt-3 font-mono text-[10px] text-line2">출처: 병무청 병역판정검사 현황(data.go.kr 15062500)</p>
        </Panel>

        <Panel tab="FIG.02 — ROI 시뮬레이션" className="rise d1 p-5 pt-8">
          <p className="kicker mb-3">건강개입 ROI 시뮬레이션</p>
          <label className="block text-sm text-muted">대상 지역</label>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="mt-1 w-full border border-line bg-panel px-3 py-2 text-sm text-ink outline-pine"
          >
            <option value="전체">전체(전국)</option>
            {MMA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>

          <div className="mt-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted">고위험 신체요인(고도비만·고도근시·고혈압) 보유율 개선</span>
              <span className="font-mono font-semibold tnum text-pine">−{riskPP}%p</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={10}
              step={0.5}
              value={riskPP}
              onChange={(e) => setRiskPP(parseFloat(e.target.value))}
              className="w-full accent-pine"
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Stat label="개입 대상" value={`${fmt(Math.round(roi.convertedPersons))}명`} sub={`전체 ${fmt(roi.total)}명 중`} />
            <Stat label="회복 현역자원" value={`+${fmt(Math.round(roi.deltaActive))}명/년`} tone="pine" />
            <Stat label="총 개입비용" value={`${fmt(Math.round(roi.costTotal / 1e8) / 10)}억원`} sub={`1인당 ${fmt(PER_CAPITA_INTERVENTION_COST)}원 가정`} />
            <Stat label="회복 현역 1명당 비용" value={`${fmt(Math.round(roi.costPerRecovered / 1e4) / 10)}만원`} tone="brass" />
          </div>
        </Panel>
      </div>

      <Panel tab="FIG.03 — 지방청별 비만율 (개입 타깃)" className="rise d2 mt-6 p-5 pt-8">
        <p className="kicker mb-3">지방청별 BMI 30 이상 비만율 (2024 병역판정검사 실측)</p>
        <div className="grid gap-5 md:grid-cols-2">
          <RankBars rows={obesityRanking().map((r) => ({ label: r.region, value: r.obesePct, sub: `${fmt(r.obese)}명` }))} unit="%" color="#8a2b2b" />
          <div className="text-sm leading-relaxed text-ink/80">
            <p>
              수검자 비만율이 높은 지방청일수록 BMI 사유 4급 전환 위험 자원이 큽니다.
              비만율 상위 지역(<b className="text-oxblood">{obesityRanking()[0].region} {obesityRanking()[0].obesePct}%</b> 등)을
              건강개입 우선 타깃으로 지정하면 같은 예산으로 더 많은 현역 자원을 회복할 수 있습니다.
            </p>
            <p className="mt-2 font-mono text-[10px] text-muted">SRC · 병무청 병역판정검사 신체질량지수(BMI) 및 청별 현황 (data.go.kr 15117369) — 지역 격차 실측 레이어</p>
          </div>
        </div>
      </Panel>

      <Panel className="rise d3 mt-6 p-5">
        <div className="mb-2 flex items-center gap-2">
          <Tag tone="pine">추정 근거</Tag>
          <span className="kicker">투명성 / METHODOLOGY</span>
        </div>
        <p className="text-sm leading-relaxed text-ink/80">
          고위험 신체요인 보유 청년 1명을 정상 범위로 개선하면 등급모델 기준 현역 확률이 평균 <b className="font-mono tnum text-pine">{(UPLIFT_PER_PERSON * 100).toFixed(0)}%p</b> 상승합니다(학습된 로지스틱 분류기 유래).
          이를 지역 처분인원·개입 단가 가정과 결합해 <b className="font-mono tnum text-ink">ΔActive = 개입대상 × {(UPLIFT_PER_PERSON * 100).toFixed(0)}%p</b>, 회복 1명당 비용 = 개입비용 ÷ ΔActive 로 산출합니다.
          단가(1인당 <span className="font-mono tnum">{fmt(PER_CAPITA_INTERVENTION_COST)}</span>원/년)는 정책 가정값이며, 운영 단계에서 질병관리청 지역사회건강조사 시군구 지표와 회귀해 지역별 탄력성으로 정밀화합니다.
        </p>
      </Panel>
    </div>
  );
}
