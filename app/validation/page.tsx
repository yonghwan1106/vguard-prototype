import { nationalRateForecast, gradeModelCalibration, regionFitR2 } from "@/lib/validation";
import { MODEL_METRICS, MODEL_META, MODEL_CALIBRATION } from "@/lib/gradeModel";
import { LineChart, RankBars } from "@/components/charts";
import { SectionHead, Panel, Tag, Stat } from "@/components/ui";

export const metadata = { title: "AI 모델 성능 검증 | 브이가드" };

export default function ValidationPage() {
  const fc = nationalRateForecast();
  const cal = gradeModelCalibration();
  const regions = regionFitR2();

  const points = fc.years.map((y, i) => ({ label: `${y}`, value: fc.rates[i] * 100 }));
  const projPoints = fc.projection.map((p) => ({ label: `${p.year}*`, value: p.rate * 100 }));

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <SectionHead
        no="06"
        kicker="모델검증 / VALIDATION"
        title="AI 모델 성능 검증"
        sub="평가기준 「AI 모델 성능(정확도·효율성)이 검증되었는가」에 대응. 모든 지표는 코드에서 라이브 재현 가능합니다."
      />

      {/* ① 등급 분류기 5-fold CV */}
      <section className="rise">
        <Panel tab="FIG.01 — 등급 분류기 CV" className="border-brass2 p-5 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-pine">① 병역등급 분류기 — 5-fold 교차검증</h2>
            <span className="font-mono text-[11px] text-line2">다항 로지스틱 회귀 · n={MODEL_META.n.toLocaleString()}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="정확도" value={`${(MODEL_METRICS.accuracy * 100).toFixed(1)}%`} tone="brass" />
            <Stat label="Macro-F1" value={MODEL_METRICS.macroF1.toFixed(3)} tone="pine" />
            <Stat label="AUC (현역 OvR)" value={MODEL_METRICS.aucActiveOvR.toFixed(3)} tone="pine" />
            <Stat label="Brier score" value={MODEL_METRICS.brier.toFixed(3)} tone="pine" />
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <p className="kicker mb-1">신뢰도 캘리브레이션 (현역 예측확률 vs 실제 관측비율)</p>
              <LineChart
                points={MODEL_CALIBRATION.map((c) => ({ label: `${(c.predicted * 100).toFixed(0)}`, value: c.observed * 100 }))}
                yLabel={(v) => `${v.toFixed(0)}%`} color="#b07219" fill="rgba(176,114,25,0.10)"
              />
              <p className="mt-1 font-mono text-[10px] text-muted">x=예측확률 구간, y=실제 현역 비율 (대각선에 가까울수록 잘 보정됨)</p>
            </div>
            <div className="text-xs leading-relaxed text-muted">
              <p className="mb-1 font-display text-sm font-bold text-ink">검증 방법</p>
              <p>병역판정 신체등급 규정(BMI·굴절·혈압)으로 라벨링한 현실 신체분포 표본 <span className="font-mono tnum text-ink">{MODEL_META.n.toLocaleString()}</span>건을 5겹으로 나눠, 각 겹을 검증셋으로 둔 교차검증 평균.</p>
              <p className="mt-2 text-line2">{MODEL_META.note}</p>
            </div>
          </div>
        </Panel>
      </section>

      {/* ② 현역률 시계열 예측 홀드아웃 */}
      <section className="rise d1 mt-6">
        <Panel tab="FIG.02 — 시계열 홀드아웃" className="p-5 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-ink">② 현역률 시계열 예측 (홀드아웃 검증)</h2>
            <div className="flex flex-wrap gap-1.5">
              <Tag tone="pine">홀드아웃 MAPE <b className="ml-1 font-mono tnum">{`${(fc.mape * 100).toFixed(2)}%`}</b></Tag>
              <Tag tone="pine">학습 R² <b className="ml-1 font-mono tnum">{fc.model.r2.toFixed(3)}</b></Tag>
            </div>
          </div>
          <p className="mt-1.5 text-xs text-muted">학습 {fc.trainYears[0]}~{fc.trainYears[fc.trainYears.length - 1]} → 검증 {fc.holdout.map((h) => h.year).join("·")} (병무청 실데이터).</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <LineChart points={[...points, ...projPoints]} yLabel={(v) => `${v.toFixed(0)}%`} color="#2c4536" fill="rgba(44,69,54,0.10)" />
              <p className="mt-1 font-mono text-[10px] text-muted">실선=실데이터, 끝 2점(*)=2026~2027 전망</p>
            </div>
            <div className="overflow-hidden border border-line">
              <table className="w-full text-sm">
                <thead className="bg-paper2 text-muted"><tr><th className="px-3 py-2 text-left font-medium">연도</th><th className="px-3 py-2 text-right font-medium">예측</th><th className="px-3 py-2 text-right font-medium">실제</th><th className="px-3 py-2 text-right font-medium">APE</th></tr></thead>
                <tbody>
                  {fc.holdout.map((h) => (
                    <tr key={h.year} className="border-t border-line">
                      <td className="px-3 py-2">{h.year} <span className="font-mono text-[10px] text-brass2">홀드아웃</span></td>
                      <td className="px-3 py-2 text-right font-mono tnum">{(h.predicted * 100).toFixed(2)}%</td>
                      <td className="px-3 py-2 text-right font-mono tnum">{(h.actual * 100).toFixed(2)}%</td>
                      <td className="px-3 py-2 text-right font-mono tnum text-pine">{(h.ape * 100).toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Panel>
      </section>

      {/* ③ 집계 캘리브레이션 */}
      <section className="rise d2 mt-6">
        <Panel tab="FIG.03 — 집계 캘리브레이션" className="p-5 pt-8">
          <h2 className="font-display text-lg font-bold text-ink">③ 등급모델 집계 캘리브레이션</h2>
          <p className="mt-1.5 text-xs text-muted">국민건강영양조사 기반 합성 모집단의 모델 예측 현역률 vs 2024 실제 현역률.</p>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Stat label="모델 예측 현역률" value={`${(cal.predictedActiveRate * 100).toFixed(1)}%`} tone="pine" />
            <Stat label="실제 현역률(2024)" value={`${(cal.actualActiveRate * 100).toFixed(1)}%`} tone="pine" />
            <Stat label="오차" value={`${cal.gap.toFixed(1)}%p`} tone={cal.gap < 5 ? "pine" : "oxblood"} sub={cal.gap < 5 ? "허용 오차 이내" : "허용 초과"} />
          </div>
        </Panel>
      </section>

      {/* ④ 지역 일반화 */}
      <section className="rise d3 mt-6">
        <Panel tab="FIG.04 — 지역 일반화 R²" className="p-5 pt-8">
          <h2 className="font-display text-lg font-bold text-ink">④ 지역별 추세모델 적합도 (일반화)</h2>
          <p className="mb-3 mt-1.5 text-xs text-muted">현역률 추세 회귀를 14개 지방청에 적용한 R².</p>
          <RankBars rows={regions.map((r) => ({ label: r.region, value: r.r2 }))} unit="" color="#2c4536" />
        </Panel>
      </section>

      <p className="mt-6 font-mono text-[11px] text-line2">※ 지표는 라이브 재계산(lib/validation.ts, lib/eval/metrics.json). 운영: 데이터안심구역 295만건으로 재학습·AUC 산출 예정.</p>
    </div>
  );
}
