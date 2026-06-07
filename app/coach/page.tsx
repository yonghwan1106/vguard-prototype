"use client";
import { useState } from "react";
import { HEALTH_INDICATORS } from "@/lib/health";
import { SectionHead, Panel, Tag } from "@/components/ui";

export default function CoachPage() {
  const [form, setForm] = useState({ heightCm: 174, weightKg: 78, systolic: 122, diastolic: 80, refractionD: 4 });
  const [advice, setAdvice] = useState<string[] | null>(null);
  const [source, setSource] = useState<string>("");
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    setAdvice(null);
    try {
      const r = await fetch("/api/coach", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await r.json();
      setAdvice(data.advice ?? []);
      setSource(data.source ?? "");
    } catch {
      setAdvice(["일시적으로 코칭을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <SectionHead no="02" kicker="AI 건강 코칭 / COACH" title="AI 건강 코칭"
        sub="예상 등급에 영향을 주는 개선 가능한 요인을 LLM이 우선순위로 코칭합니다. (질병관리청 국민건강 권고 기반)" />

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Panel tab="FORM — 신체 정보" className="rise p-5 pt-8">
          <p className="kicker mb-3">측정값 입력</p>
          {([
            ["heightCm", "키(cm)"], ["weightKg", "체중(kg)"], ["systolic", "수축기 혈압"], ["diastolic", "이완기 혈압"], ["refractionD", "근시 굴절도(D)"],
          ] as const).map(([k, label]) => (
            <div key={k} className="mb-2 flex items-center justify-between gap-3">
              <label className="text-sm text-muted">{label}</label>
              <input
                type="number"
                value={form[k]}
                onChange={(e) => setForm({ ...form, [k]: parseFloat(e.target.value) || 0 })}
                className="w-28 border border-line bg-panel px-3 py-1.5 text-right font-mono text-sm tnum text-ink outline-pine focus:outline focus:outline-1"
              />
            </div>
          ))}
          <button
            onClick={run}
            disabled={loading}
            className="btn-brass mt-3 w-full px-4 py-2.5 text-sm disabled:opacity-50"
          >
            {loading ? "분석 중…" : "AI 코칭 받기"}
          </button>
        </Panel>

        <Panel tab="OUT — 코칭 결과" className="rise d1 p-5 pt-8">
          <p className="kicker mb-3">우선순위 코칭</p>
          {!advice && <p className="text-sm text-line2">신체 정보를 입력하고 코칭을 요청하세요.</p>}
          {advice && (
            <>
              <ol className="space-y-2.5">
                {advice.map((a, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-ink">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-brass2 bg-brass/10 font-mono text-[11px] font-bold text-brass2 tnum">{i + 1}</span>
                    <span className="leading-relaxed">{a}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-4">
                <Tag tone={source === "llm" ? "pine" : "line"}>
                  {source === "llm" ? "생성: Claude (Anthropic) · 질병관리청 권고 기반" : "생성: 규칙기반 엔진 (LLM 키 미설정 시 폴백)"}
                </Tag>
              </div>
            </>
          )}
        </Panel>
      </div>

      <div className="mt-10">
        <SectionHead no="02·1" kicker="참고 지표 / REFERENCE" title="국민건강 지표 (질병관리청 공표)" />
        <div className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
          {HEALTH_INDICATORS.map((h) => (
            <div key={h.key} className="bg-panel p-3">
              <div className="kicker text-[10px] !tracking-[0.1em]">{h.label}</div>
              <div className="mt-1 text-sm">
                <span className="font-mono text-base font-semibold tnum text-ink">{h.national}{h.unit}</span>
                {h.youthMale !== undefined && <span className="ml-2 font-mono text-[11px] tnum text-pine">20대男 {h.youthMale}{h.unit}</span>}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 font-mono text-[10px] text-muted">SRC · 질병관리청 국민건강영양조사 / 지역사회건강조사 공표 통계</p>
      </div>
    </div>
  );
}
