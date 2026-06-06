"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { predictGrade, predictGradeTrajectory, GRADE_LABELS, type GradeKey, BASELINE_2024, MODEL_METRICS } from "@/lib/gradeModel";
import { Donut, StackedBar, LineChart } from "@/components/charts";

const GRADE_COLORS: Record<GradeKey, string> = { active: "#059669", supplement: "#d97706", wartime: "#dc2626" };
const GRADES: GradeKey[] = ["active", "supplement", "wartime"];

export default function SimulatorPage() {
  const [height, setHeight] = useState(174);
  const [weight, setWeight] = useState(72);
  const [sbp, setSbp] = useState(118);
  const [dbp, setDbp] = useState(76);
  const [refraction, setRefraction] = useState(2);

  const input = { heightCm: height, weightKg: weight, systolic: sbp, diastolic: dbp, refractionD: refraction };
  const result = useMemo(() => predictGrade(input), [height, weight, sbp, dbp, refraction]);
  // 되돌릴 수 있는 등급: 체중 -1.5kg/월 + 혈압 -10 개입 6개월 시뮬
  const traj = useMemo(() => predictGradeTrajectory(input, { weightLossPerMonth: 1.5, bpReductionTotal: 10 }, 6), [height, weight, sbp, dbp, refraction]);
  const improvable = result.dominant !== "active" && traj[traj.length - 1].activeProb - traj[0].activeProb > 0.03;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-zinc-800">예상 병역등급 시뮬레이터</h1>
      <p className="mt-2 text-sm text-zinc-600">
        <b>학습된 다항 로지스틱 회귀</b>(병역판정 신체등급 규정 라벨로 5-fold CV 학습)로 현역/보충역/전시근로역 확률을 추정합니다.
        모델 성능: 정확도 {(MODEL_METRICS.accuracy * 100).toFixed(1)}% · AUC {MODEL_METRICS.aucActiveOvR.toFixed(2)} (<Link href="/validation" className="text-emerald-700 underline">검증</Link>).
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-700 mb-4">신체 정보 입력</h2>
          <Slider label="키" unit="cm" min={150} max={200} value={height} onChange={setHeight} />
          <Slider label="체중" unit="kg" min={40} max={130} value={weight} onChange={setWeight} />
          <Slider label="수축기 혈압" unit="mmHg" min={90} max={215} value={sbp} onChange={setSbp} />
          <Slider label="이완기 혈압" unit="mmHg" min={50} max={135} value={dbp} onChange={setDbp} />
          <Slider label="근시 굴절도" unit="D" min={0} max={16} step={0.5} value={refraction} onChange={setRefraction} />
          <p className="mt-3 text-xs text-zinc-500">BMI <b className="tabular">{result.bmi.toFixed(1)}</b></p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-700 mb-2">예측 결과</h2>
          <div className="flex items-center gap-4">
            <Donut value={result.probs[result.dominant]} label={GRADE_LABELS[result.dominant]} color={GRADE_COLORS[result.dominant]} />
            <div className="flex-1">
              <div className="text-sm text-zinc-500">가장 가능성 높은 처분</div>
              <div className="text-xl font-bold" style={{ color: GRADE_COLORS[result.dominant] }}>{GRADE_LABELS[result.dominant]}</div>
              <div className="mt-3 space-y-1">
                {GRADES.map((g) => (
                  <div key={g} className="flex items-center gap-2 text-xs">
                    <span className="w-28 text-zinc-600">{GRADE_LABELS[g]}</span>
                    <div className="flex-1 h-2 rounded bg-zinc-100 overflow-hidden">
                      <div className="h-full rounded" style={{ width: `${result.probs[g] * 100}%`, background: GRADE_COLORS[g] }} />
                    </div>
                    <span className="w-10 text-right tabular text-zinc-700">{(result.probs[g] * 100).toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 정량 기여도 (XAI) */}
      <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-700 mb-3">영향 요인 정량 분석 (설명가능 AI · ablation 기여도)</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          {result.factors.map((f, i) => (
            <div key={i} className="rounded-lg border border-zinc-100 bg-zinc-50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-700">{f.name}</span>
                <span className={`text-[11px] rounded px-1.5 py-0.5 ${f.effect === "현역↑" ? "bg-emerald-100 text-emerald-700" : f.effect === "현역↓" ? "bg-rose-100 text-rose-700" : "bg-zinc-200 text-zinc-600"}`}>
                  {f.contributionPP >= 0 ? "+" : ""}{f.contributionPP.toFixed(1)}%p
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">{f.detail}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-zinc-400">※ 각 요인을 '정상값'으로 되돌렸을 때 현역 확률 변화(퍼센트포인트)로 기여도를 산출.</p>
        <div className="mt-4">
          <p className="text-xs text-zinc-500 mb-1">전국 베이스라인 분포 (2024 병무청 실데이터)</p>
          <StackedBar segments={[
            { label: "현역", value: BASELINE_2024.active, color: GRADE_COLORS.active },
            { label: "보충역", value: BASELINE_2024.supplement, color: GRADE_COLORS.supplement },
            { label: "전시근로역·면제", value: BASELINE_2024.wartime, color: GRADE_COLORS.wartime },
          ]} />
        </div>
      </div>

      {/* 되돌릴 수 있는 등급 — 시간축 개입 시뮬레이션 */}
      <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
        <h2 className="font-semibold text-emerald-800 mb-1">되돌릴 수 있는 등급 — 6개월 건강개입 시뮬레이션</h2>
        <p className="text-xs text-zinc-600 mb-3">체중 −1.5kg/월 + 혈압 관리(−10) 개입 시 현역 전환 확률 변화. <b>예측을 넘어 '바꿀 수 있는' 처방까지.</b></p>
        <div className="grid gap-4 md:grid-cols-2 items-center">
          <LineChart points={traj.map((t) => ({ label: `${t.month}월`, value: t.activeProb * 100 }))} yLabel={(v) => `${v.toFixed(0)}%`} color="#059669" />
          <div>
            {improvable ? (
              <div className="rounded-lg bg-white border border-emerald-200 p-3">
                <div className="text-sm text-zinc-600">현역 확률</div>
                <div className="text-lg font-bold text-emerald-700 tabular">
                  {(traj[0].activeProb * 100).toFixed(1)}% → {(traj[traj.length - 1].activeProb * 100).toFixed(1)}%
                  <span className="ml-1 text-sm">(+{((traj[traj.length - 1].activeProb - traj[0].activeProb) * 100).toFixed(1)}%p)</span>
                </div>
                <p className="mt-1 text-xs text-zinc-500">개선 가능한 등급입니다. 건강관리로 현역 전환 가능성이 높아집니다.</p>
              </div>
            ) : (
              <div className="rounded-lg bg-white border border-zinc-200 p-3 text-sm text-zinc-500">
                현재 입력 기준 6개월 개입의 등급 변화 여지가 크지 않거나, 이미 현역 범위입니다.
              </div>
            )}
            <Link href="/coach" className="mt-3 inline-block text-sm font-semibold text-emerald-700 hover:underline">맞춤 건강 코칭 받기 →</Link>
          </div>
        </div>
      </div>

      <p className="mt-4 text-[11px] text-zinc-400">※ 참고용 추정입니다. 실제 판정은 병무청 신체검사 기준을 따릅니다. 운영 모델은 데이터안심구역 295만건으로 재학습 예정.</p>
    </div>
  );
}

function Slider({ label, unit, min, max, step = 1, value, onChange }: { label: string; unit: string; min: number; max: number; step?: number; value: number; onChange: (v: number) => void }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between text-sm">
        <span className="text-zinc-600">{label}</span>
        <span className="font-semibold text-zinc-800 tabular">{value} {unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full accent-emerald-600" />
    </div>
  );
}
