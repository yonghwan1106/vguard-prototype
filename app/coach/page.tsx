"use client";
import { useState } from "react";
import { HEALTH_INDICATORS } from "@/lib/health";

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
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-zinc-800">AI 건강 코칭</h1>
      <p className="mt-2 text-sm text-zinc-600">
        예상 등급에 영향을 주는 <b>개선 가능한 요인</b>을 LLM이 우선순위로 코칭합니다. (질병관리청 국민건강 권고 기반)
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-700 mb-3">신체 정보</h2>
          {([
            ["heightCm", "키(cm)"], ["weightKg", "체중(kg)"], ["systolic", "수축기 혈압"], ["diastolic", "이완기 혈압"], ["refractionD", "근시 굴절도(D)"],
          ] as const).map(([k, label]) => (
            <div key={k} className="mb-2 flex items-center justify-between gap-3">
              <label className="text-sm text-zinc-600">{label}</label>
              <input
                type="number"
                value={form[k]}
                onChange={(e) => setForm({ ...form, [k]: parseFloat(e.target.value) || 0 })}
                className="w-28 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-right tabular"
              />
            </div>
          ))}
          <button
            onClick={run}
            disabled={loading}
            className="mt-3 w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {loading ? "분석 중…" : "AI 코칭 받기"}
          </button>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-700 mb-3">코칭 결과</h2>
          {!advice && <p className="text-sm text-zinc-400">신체 정보를 입력하고 코칭을 요청하세요.</p>}
          {advice && (
            <>
              <ol className="space-y-2">
                {advice.map((a, i) => (
                  <li key={i} className="flex gap-2 text-sm text-zinc-700">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-700">{i + 1}</span>
                    <span>{a}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-[11px] text-zinc-400">
                {source === "llm" ? "생성: Claude (Anthropic) · 질병관리청 권고 기반" : "생성: 규칙기반 엔진 (LLM 키 미설정 시 폴백)"}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-700 mb-3">참고: 국민건강 지표 (질병관리청 공표)</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {HEALTH_INDICATORS.map((h) => (
            <div key={h.key} className="rounded-lg border border-zinc-100 bg-zinc-50 p-3">
              <div className="text-xs text-zinc-500">{h.label}</div>
              <div className="mt-0.5 text-sm">
                <span className="font-bold text-zinc-800 tabular">{h.national}{h.unit}</span>
                {h.youthMale !== undefined && <span className="ml-2 text-[11px] text-emerald-700">20대男 {h.youthMale}{h.unit}</span>}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-zinc-400">출처: 질병관리청 국민건강영양조사/지역사회건강조사 공표 통계</p>
      </div>
    </div>
  );
}
