"use client";
import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { predictGrade, predictGradeTrajectory, GRADE_LABELS, type GradeKey, BASELINE_2024, MODEL_METRICS } from "@/lib/gradeModel";
import { heightPercentile, weightPercentile } from "@/lib/extra";
import { DISEASE_456_TOP, DISEASE_456_TOTALS } from "@/lib/extraData";
import { Donut, StackedBar, LineChart, RankBars, fmt } from "@/components/charts";
import { SectionHead, Panel, Tag } from "@/components/ui";

type LiveExam = { source: string; totalCount: number; asOf?: string; stats?: { avgHeight: number; avgWeight: number; avgBmi: number; obeseShare: number } };

const GRADE_COLORS: Record<GradeKey, string> = { active: "#2c4536", supplement: "#b07219", wartime: "#8a2b2b" };
const GRADES: GradeKey[] = ["active", "supplement", "wartime"];

export default function SimulatorPage() {
  const [height, setHeight] = useState(174);
  const [weight, setWeight] = useState(72);
  const [sbp, setSbp] = useState(118);
  const [dbp, setDbp] = useState(76);
  const [refraction, setRefraction] = useState(2);

  const [liveExam, setLiveExam] = useState<LiveExam | null>(null);
  useEffect(() => {
    fetch("/api/mma-exam").then((r) => r.json()).then(setLiveExam).catch(() => {});
  }, []);

  const input = { heightCm: height, weightKg: weight, systolic: sbp, diastolic: dbp, refractionD: refraction };
  const result = useMemo(() => predictGrade(input), [height, weight, sbp, dbp, refraction]);
  const hPct = useMemo(() => heightPercentile(height), [height]);
  const wPct = useMemo(() => weightPercentile(weight), [weight]);
  // 되돌릴 수 있는 등급: 체중 -1.5kg/월 + 혈압 -10 개입 6개월 시뮬
  const traj = useMemo(() => predictGradeTrajectory(input, { weightLossPerMonth: 1.5, bpReductionTotal: 10 }, 6), [height, weight, sbp, dbp, refraction]);
  const improvable = result.dominant !== "active" && traj[traj.length - 1].activeProb - traj[0].activeProb > 0.03;

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <SectionHead
        no="01"
        kicker="시뮬레이터 / GRADE PREDICTION"
        title="예상 병역등급 시뮬레이터"
        sub="학습된 다항 로지스틱 회귀(병역판정 신체등급 규정 라벨로 5-fold CV 학습)로 현역/보충역/전시근로역 확률을 추정합니다."
      />
      <p className="-mt-2 mb-6 flex flex-wrap items-center gap-2 text-sm text-muted">
        <Tag tone="pine">정확도 <span className="font-mono tnum">{(MODEL_METRICS.accuracy * 100).toFixed(1)}%</span></Tag>
        <Tag tone="brass">AUC <span className="font-mono tnum">{MODEL_METRICS.aucActiveOvR.toFixed(2)}</span></Tag>
        <Link href="/validation" className="font-mono text-xs text-brass2 underline underline-offset-2 hover:text-pine">검증 보고서 →</Link>
      </p>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel tab="FIG.01 — 신체 정보 입력" className="rise p-5 pt-8">
          <p className="kicker mb-4">측정값 입력 / INPUT</p>
          <Slider label="키" unit="cm" min={150} max={200} value={height} onChange={setHeight} />
          <Slider label="체중" unit="kg" min={40} max={130} value={weight} onChange={setWeight} />
          <Slider label="수축기 혈압" unit="mmHg" min={90} max={215} value={sbp} onChange={setSbp} />
          <Slider label="이완기 혈압" unit="mmHg" min={50} max={135} value={dbp} onChange={setDbp} />
          <Slider label="근시 굴절도" unit="D" min={0} max={16} step={0.5} value={refraction} onChange={setRefraction} />
          <p className="mt-3 text-xs text-muted">
            BMI <b className="font-mono tnum text-ink">{result.bmi.toFixed(1)}</b>
            <span className="ml-3">신장 하위 <b className="font-mono tnum text-pine">{hPct.toFixed(0)}%</b> · 체중 하위 <b className="font-mono tnum text-pine">{wPct.toFixed(0)}%</b></span>
          </p>
          <p className="mt-1 font-mono text-[10px] text-line2">백분위: 2024 병역판정검사 신장·체중 전국 실분포 약 22만명 (병무청 15117367·15117371)</p>
          {liveExam?.source === "live" && liveExam.stats && (
            <div className="mt-3 border border-pine/30 bg-pine/5 px-3 py-2 text-xs text-ink/80">
              <Tag tone="pine">🟢 라이브</Tag>
              <span className="ml-2">{liveExam.asOf} 실수검 <b className="font-mono tnum">{fmt(liveExam.totalCount)}</b>명(병무청 3064321) — 표본 평균 신장 <b className="font-mono tnum">{liveExam.stats.avgHeight.toFixed(1)}</b>cm · 체중 <b className="font-mono tnum">{liveExam.stats.avgWeight.toFixed(1)}</b>kg · BMI <b className="font-mono tnum">{liveExam.stats.avgBmi.toFixed(1)}</b></span>
            </div>
          )}
        </Panel>

        <Panel tab="FIG.02 — 예측 결과" className="rise d1 p-5 pt-8">
          <p className="kicker mb-2">판정 확률 추정 / OUTPUT</p>
          <div className="flex items-center gap-4">
            <Donut value={result.probs[result.dominant]} label={GRADE_LABELS[result.dominant]} color={GRADE_COLORS[result.dominant]} />
            <div className="flex-1">
              <div className="text-sm text-muted">가장 가능성 높은 처분</div>
              <div className="font-display text-xl font-bold" style={{ color: GRADE_COLORS[result.dominant] }}>{GRADE_LABELS[result.dominant]}</div>
              <div className="mt-3 space-y-1">
                {GRADES.map((g) => (
                  <div key={g} className="flex items-center gap-2 text-xs">
                    <span className="w-28 text-muted">{GRADE_LABELS[g]}</span>
                    <div className="flex-1 h-2 bg-paper2 overflow-hidden">
                      <div className="h-full" style={{ width: `${result.probs[g] * 100}%`, background: GRADE_COLORS[g] }} />
                    </div>
                    <span className="w-12 text-right font-mono tnum text-ink">{(result.probs[g] * 100).toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </div>

      {/* 정량 기여도 (XAI) */}
      <Panel tab="FIG.03 — 영향 요인 정량 분석" className="rise d2 mt-6 p-5 pt-8">
        <p className="kicker mb-3">설명가능 AI / XAI · ablation 기여도</p>
        <div className="grid gap-px bg-line sm:grid-cols-3">
          {result.factors.map((f, i) => (
            <div key={i} className="bg-paper2/40 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-ink">{f.name}</span>
                <span className={`font-mono text-[11px] tnum border px-1.5 py-0.5 ${f.effect === "현역↑" ? "border-pine text-pine bg-pine/5" : f.effect === "현역↓" ? "border-oxblood text-oxblood bg-oxblood/5" : "border-line2 text-muted"}`}>
                  {f.contributionPP >= 0 ? "+" : ""}{f.contributionPP.toFixed(1)}%p
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">{f.detail}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-line2">※ 각 요인을 '정상값'으로 되돌렸을 때 현역 확률 변화(퍼센트포인트)로 기여도를 산출.</p>
        <hr className="hairline my-4" />
        <div>
          <p className="kicker mb-2">전국 베이스라인 분포 / 2024 병무청 실데이터</p>
          <StackedBar segments={[
            { label: "현역", value: BASELINE_2024.active, color: GRADE_COLORS.active },
            { label: "보충역", value: BASELINE_2024.supplement, color: GRADE_COLORS.supplement },
            { label: "전시근로역·면제", value: BASELINE_2024.wartime, color: GRADE_COLORS.wartime },
          ]} />
        </div>
      </Panel>

      {/* 되돌릴 수 있는 등급 — 시간축 개입 시뮬레이션 */}
      <Panel tab="FIG.04 — 6개월 건강개입 시뮬레이션" className="rise d3 mt-6 border-l-2 border-l-brass2 p-5 pt-8">
        <p className="kicker mb-1">되돌릴 수 있는 등급 / REVERSIBILITY</p>
        <h2 className="font-display text-lg font-bold text-pine">되돌릴 수 있는 등급 — 6개월 건강개입 시뮬레이션</h2>
        <p className="mb-3 mt-1 text-xs text-muted">체중 −1.5kg/월 + 혈압 관리(−10) 개입 시 현역 전환 확률 변화. <b className="text-ink">예측을 넘어 '바꿀 수 있는' 처방까지.</b></p>
        <div className="grid gap-4 md:grid-cols-2 items-center">
          <LineChart points={traj.map((t) => ({ label: `${t.month}월`, value: t.activeProb * 100 }))} yLabel={(v) => `${v.toFixed(0)}%`} color="#2c4536" fill="rgba(44,69,54,0.10)" />
          <div>
            {improvable ? (
              <div className="panel-pine p-4">
                <div className="kicker !text-brass">현역 확률 / ACTIVE PROB</div>
                <div className="mt-1 font-mono text-lg font-bold tnum text-paper">
                  {(traj[0].activeProb * 100).toFixed(1)}% → {(traj[traj.length - 1].activeProb * 100).toFixed(1)}%
                  <span className="ml-1 text-sm text-brass">(+{((traj[traj.length - 1].activeProb - traj[0].activeProb) * 100).toFixed(1)}%p)</span>
                </div>
                <p className="mt-1 text-xs text-paper/70">개선 가능한 등급입니다. 건강관리로 현역 전환 가능성이 높아집니다.</p>
              </div>
            ) : (
              <div className="border border-line bg-paper2/40 p-4 text-sm text-muted">
                현재 입력 기준 6개월 개입의 등급 변화 여지가 크지 않거나, 이미 현역 범위입니다.
              </div>
            )}
            <Link href="/coach" className="mt-3 inline-block font-mono text-sm font-semibold text-brass2 hover:text-pine hover:underline">맞춤 건강 코칭 받기 →</Link>
          </div>
        </div>
      </Panel>

      {/* 실데이터 근거: 무엇이 등급을 바꾸는가 */}
      <Panel tab="FIG.05 — 4·5·6급 처분 사유 실데이터" className="rise d4 mt-6 p-5 pt-8">
        <p className="kicker mb-1">무엇이 등급을 바꾸는가 / EVIDENCE</p>
        <p className="mb-3 text-sm text-ink/80">
          병무청 병역판정검사 결과(4·5·6급) <b className="font-mono tnum">{fmt(DISEASE_456_TOTALS.total)}</b>건 중
          1위는 <b className="text-oxblood">신장·체중(BMI)</b> — 4급 <b className="font-mono tnum">{fmt(DISEASE_456_TOP[0].g4)}</b>건.
          <b className="text-pine"> 가장 흔한 등급 하락 사유가 가장 개선 가능한 요인입니다.</b>
        </p>
        <RankBars rows={DISEASE_456_TOP.slice(0, 8).map((d) => ({ label: d.name.length > 10 ? d.name.slice(0, 10) : d.name, value: d.total, sub: `4급 ${fmt(d.g4)}` }))} unit="건" color="#8a2b2b" />
        <p className="mt-2 font-mono text-[10px] text-muted">SRC · 병무청 병역판정검사 결과 4급5급6급 (data.go.kr 15053161) · 질병명 기준 집계</p>
      </Panel>

      <p className="mt-4 text-[11px] text-line2">※ 참고용 추정입니다. 실제 판정은 병무청 신체검사 기준을 따릅니다. 운영 모델은 데이터안심구역 295만건으로 재학습 예정.</p>
    </div>
  );
}

function Slider({ label, unit, min, max, step = 1, value, onChange }: { label: string; unit: string; min: number; max: number; step?: number; value: number; onChange: (v: number) => void }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between text-sm">
        <span className="text-muted">{label}</span>
        <span className="font-mono font-semibold tnum text-ink">{value} {unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full accent-pine" />
    </div>
  );
}
