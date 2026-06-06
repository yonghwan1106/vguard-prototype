"use client";
import { useState, useMemo } from "react";
import { regionsByYear, MMA_REGIONS, LATEST_YEAR } from "@/lib/mma";
import { interventionROI, UPLIFT_PER_PERSON, PER_CAPITA_INTERVENTION_COST } from "@/lib/policy";
import { RankBars, fmt } from "@/components/charts";

export default function PolicyPage() {
  const [region, setRegion] = useState<string>("전체");
  const [riskPP, setRiskPP] = useState(2);

  const ranking = useMemo(
    () => regionsByYear(LATEST_YEAR, "active").map((r) => ({ label: r.region, value: r.activeRate * 100, sub: `${fmt(r.active)}명` })),
    []
  );
  const roi = useMemo(() => interventionROI(region, riskPP), [region, riskPP]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-zinc-800">지역 현역자원 정책 시뮬레이터</h1>
      <p className="mt-2 text-sm text-zinc-600">
        병무청 현역률 실데이터와 <b>등급모델 유래 개입 탄력성</b>을 결합해, 청년 건강개입의 <b>현역자원 회복 효과·비용</b>을 추정합니다.
        (지자체·병무청 정책 의사결정 지원)
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-700 mb-3">지방청별 현역률 ({LATEST_YEAR}, 실데이터)</h2>
          <RankBars rows={ranking} unit="%" />
          <p className="mt-3 text-[11px] text-zinc-400">출처: 병무청 병역판정검사 현황(data.go.kr 15062500)</p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-700 mb-3">건강개입 ROI 시뮬레이션</h2>
          <label className="block text-sm text-zinc-600">대상 지역</label>
          <select value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm">
            <option value="전체">전체(전국)</option>
            {MMA_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>

          <div className="mt-4">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-600">고위험 신체요인(고도비만·고도근시·고혈압) 보유율 개선</span>
              <span className="font-semibold tabular text-emerald-600">−{riskPP}%p</span>
            </div>
            <input type="range" min={0.5} max={10} step={0.5} value={riskPP} onChange={(e) => setRiskPP(parseFloat(e.target.value))} className="w-full accent-emerald-600" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Metric label="개입 대상" value={`${fmt(Math.round(roi.convertedPersons))}명`} sub={`전체 ${fmt(roi.total)}명 중`} />
            <Metric label="회복 현역자원" value={`+${fmt(Math.round(roi.deltaActive))}명/년`} accent />
            <Metric label="총 개입비용" value={`${fmt(Math.round(roi.costTotal / 1e8) / 10)}억원`} sub={`1인당 ${fmt(PER_CAPITA_INTERVENTION_COST)}원 가정`} />
            <Metric label="회복 현역 1명당 비용" value={`${fmt(Math.round(roi.costPerRecovered / 1e4) / 10)}만원`} accent />
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50/50 p-5">
        <h2 className="font-semibold text-emerald-800 mb-1">추정 근거 (투명성)</h2>
        <p className="text-sm text-zinc-700 leading-relaxed">
          고위험 신체요인 보유 청년 1명을 정상 범위로 개선하면 등급모델 기준 현역 확률이 평균 <b>{(UPLIFT_PER_PERSON * 100).toFixed(0)}%p</b> 상승합니다(학습된 로지스틱 분류기 유래).
          이를 지역 처분인원·개입 단가 가정과 결합해 <b>ΔActive = 개입대상 × {(UPLIFT_PER_PERSON * 100).toFixed(0)}%p</b>, 회복 1명당 비용 = 개입비용 ÷ ΔActive 로 산출합니다.
          단가(1인당 {fmt(PER_CAPITA_INTERVENTION_COST)}원/년)는 정책 가정값이며, 운영 단계에서 질병관리청 지역사회건강조사 시군구 지표와 회귀해 지역별 탄력성으로 정밀화합니다.
        </p>
      </div>
    </div>
  );
}

function Metric({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className={`rounded-lg border p-3 ${accent ? "border-emerald-200 bg-emerald-50" : "border-zinc-200"}`}>
      <div className="text-[11px] text-zinc-500">{label}</div>
      <div className={`mt-0.5 text-base font-bold tabular ${accent ? "text-emerald-700" : "text-zinc-800"}`}>{value}</div>
      {sub && <div className="text-[11px] text-zinc-400">{sub}</div>}
    </div>
  );
}
