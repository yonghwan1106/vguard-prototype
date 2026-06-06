import { nationalRateForecast, gradeModelCalibration, regionFitR2 } from "@/lib/validation";
import { MODEL_METRICS, MODEL_META, MODEL_CALIBRATION } from "@/lib/gradeModel";
import { LineChart, RankBars } from "@/components/charts";

export const metadata = { title: "AI 모델 성능 검증 | 브이가드" };

export default function ValidationPage() {
  const fc = nationalRateForecast();
  const cal = gradeModelCalibration();
  const regions = regionFitR2();

  const points = fc.years.map((y, i) => ({ label: `${y}`, value: fc.rates[i] * 100 }));
  const projPoints = fc.projection.map((p) => ({ label: `${p.year}*`, value: p.rate * 100 }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-zinc-800">AI 모델 성능 검증</h1>
      <p className="mt-2 text-sm text-zinc-600">
        평가기준 <b>「AI 모델 성능(정확도·효율성)이 검증되었는가」</b>에 대응. 모든 지표는 코드에서 재현 가능합니다.
      </p>

      {/* ① 등급 분류기 5-fold CV */}
      <section className="mt-6 rounded-xl border border-emerald-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-zinc-700">① 병역등급 분류기 — 5-fold 교차검증</h2>
          <span className="text-[11px] text-zinc-400">다항 로지스틱 회귀 · n={MODEL_META.n.toLocaleString()}</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Metric k="정확도" v={`${(MODEL_METRICS.accuracy * 100).toFixed(1)}%`} />
          <Metric k="Macro-F1" v={MODEL_METRICS.macroF1.toFixed(3)} />
          <Metric k="AUC (현역 OvR)" v={MODEL_METRICS.aucActiveOvR.toFixed(3)} />
          <Metric k="Brier score" v={MODEL_METRICS.brier.toFixed(3)} />
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-xs text-zinc-500 mb-1">신뢰도 캘리브레이션 (현역 예측확률 vs 실제 관측비율)</p>
            <LineChart
              points={MODEL_CALIBRATION.map((c) => ({ label: `${(c.predicted * 100).toFixed(0)}`, value: c.observed * 100 }))}
              yLabel={(v) => `${v.toFixed(0)}%`} color="#0d9488"
            />
            <p className="text-[11px] text-zinc-400">x=예측확률 구간, y=실제 현역 비율 (대각선에 가까울수록 잘 보정됨)</p>
          </div>
          <div className="text-xs text-zinc-600 leading-relaxed">
            <p className="font-medium text-zinc-700 mb-1">검증 방법</p>
            <p>병역판정 신체등급 규정(BMI·굴절·혈압)으로 라벨링한 현실 신체분포 표본 {MODEL_META.n.toLocaleString()}건을 5겹으로 나눠, 각 겹을 검증셋으로 둔 교차검증 평균.</p>
            <p className="mt-2 text-zinc-400">{MODEL_META.note}</p>
          </div>
        </div>
      </section>

      {/* ② 현역률 시계열 예측 홀드아웃 */}
      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-zinc-700">② 현역률 시계열 예측 (홀드아웃 검증)</h2>
          <div className="flex gap-2 text-xs">
            <Badge k="홀드아웃 MAPE" v={`${(fc.mape * 100).toFixed(2)}%`} />
            <Badge k="학습 R²" v={fc.model.r2.toFixed(3)} />
          </div>
        </div>
        <p className="mt-1 text-xs text-zinc-500">학습 {fc.trainYears[0]}~{fc.trainYears[fc.trainYears.length - 1]} → 검증 {fc.holdout.map((h) => h.year).join("·")} (병무청 실데이터).</p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div>
            <LineChart points={[...points, ...projPoints]} yLabel={(v) => `${v.toFixed(0)}%`} color="#059669" />
            <p className="text-[11px] text-zinc-400">실선=실데이터, 끝 2점(*)=2026~2027 전망</p>
          </div>
          <div className="overflow-hidden rounded-lg border border-zinc-100">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-zinc-500"><tr><th className="px-3 py-2 text-left">연도</th><th className="px-3 py-2 text-right">예측</th><th className="px-3 py-2 text-right">실제</th><th className="px-3 py-2 text-right">APE</th></tr></thead>
              <tbody>
                {fc.holdout.map((h) => (
                  <tr key={h.year} className="border-t border-zinc-100">
                    <td className="px-3 py-2">{h.year} <span className="text-[10px] text-amber-600">홀드아웃</span></td>
                    <td className="px-3 py-2 text-right tabular">{(h.predicted * 100).toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right tabular">{(h.actual * 100).toFixed(2)}%</td>
                    <td className="px-3 py-2 text-right tabular text-emerald-700">{(h.ape * 100).toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ③ 집계 캘리브레이션 */}
      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-700">③ 등급모델 집계 캘리브레이션</h2>
        <p className="mt-1 text-xs text-zinc-500">국민건강영양조사 기반 합성 모집단의 모델 예측 현역률 vs 2024 실제 현역률.</p>
        <div className="mt-3 grid grid-cols-3 gap-3">
          <Metric k="모델 예측 현역률" v={`${(cal.predictedActiveRate * 100).toFixed(1)}%`} />
          <Metric k="실제 현역률(2024)" v={`${(cal.actualActiveRate * 100).toFixed(1)}%`} />
          <Metric k="오차" v={`${cal.gap.toFixed(1)}%p`} good={cal.gap < 5} />
        </div>
      </section>

      {/* ④ 지역 일반화 */}
      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-700">④ 지역별 추세모델 적합도 (일반화)</h2>
        <p className="mt-1 mb-3 text-xs text-zinc-500">현역률 추세 회귀를 14개 지방청에 적용한 R².</p>
        <RankBars rows={regions.map((r) => ({ label: r.region, value: r.r2 }))} unit="" color="#0d9488" />
      </section>

      <p className="mt-6 text-[11px] text-zinc-400">※ 지표는 라이브 재계산(lib/validation.ts, lib/eval/metrics.json). 운영: 데이터안심구역 295만건으로 재학습·AUC 산출 예정.</p>
    </div>
  );
}

function Metric({ k, v, good }: { k: string; v: string; good?: boolean }) {
  return (
    <div className={`rounded-lg border p-3 text-center ${good ? "border-emerald-200 bg-emerald-50" : "border-zinc-200"}`}>
      <div className="text-[11px] text-zinc-500">{k}</div>
      <div className={`mt-0.5 text-lg font-bold tabular ${good ? "text-emerald-700" : "text-zinc-800"}`}>{v}</div>
    </div>
  );
}
function Badge({ k, v }: { k: string; v: string }) {
  return <span className="rounded bg-emerald-100 px-2 py-1 text-emerald-800">{k} <b className="tabular">{v}</b></span>;
}
