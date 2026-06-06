"use client";
import { useEffect, useState } from "react";
import { KDCA_INFECTIOUS_API } from "@/lib/health";
import { fmt } from "@/components/charts";

const TREND_BADGE: Record<string, { t: string; c: string }> = {
  up: { t: "▲ 증가", c: "bg-rose-100 text-rose-700" },
  flat: { t: "― 보합", c: "bg-zinc-200 text-zinc-600" },
  down: { t: "▼ 감소", c: "bg-emerald-100 text-emerald-700" },
};

type Disease = { name: string; cases: number; trend: "up" | "flat" | "down"; season: string };

export default function LocalPage() {
  const [data, setData] = useState<{ source: string; api: string; asOf: string; diseases: Disease[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/kdca").then((r) => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-zinc-800">우리동네 감염병·예방접종 브리핑</h1>
      <p className="mt-2 text-sm text-zinc-600">
        질병관리청 <b>전수신고 감염병 발생현황 OpenAPI</b>(data.go.kr {KDCA_INFECTIOUS_API.id})를 <b>서버 라우트(/api/kdca)</b>에서 호출합니다.
        입영 전 청년의 감염병 리스크 관리를 지원합니다.
      </p>

      {data && (
        <div className={`mt-4 rounded-lg p-3 text-xs ${data.source === "live" ? "bg-sky-50 text-sky-800 border border-sky-200" : "bg-amber-50 text-amber-800 border border-amber-200"}`}>
          {data.source === "live" ? "🟢 라이브 API 응답" : "🟡 공표값 폴백"} · {data.api} · 기준 {data.asOf}
        </div>
      )}

      {loading ? (
        <p className="mt-6 text-sm text-zinc-400">감염병 발생현황 불러오는 중…</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.diseases ?? []).map((d, i) => {
            const b = TREND_BADGE[d.trend] ?? TREND_BADGE.flat;
            return (
              <div key={i} className="rounded-xl border border-zinc-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-zinc-800">{d.name}</h3>
                  <span className={`text-[11px] rounded px-1.5 py-0.5 ${b.c}`}>{b.t}</span>
                </div>
                <div className="mt-2 text-2xl font-bold text-zinc-800 tabular">{fmt(d.cases)}<span className="text-sm font-normal text-zinc-400"> 건</span></div>
                <div className="mt-1 text-xs text-zinc-500">유행 시기: {d.season}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-700 mb-2">입영 전 권장 예방접종</h2>
          <ul className="space-y-2 text-sm text-zinc-600">
            <li>• 인플루엔자(매년) — 단체생활 집단발생 예방</li>
            <li>• Tdap(파상풍·디프테리아·백일해) — 백일해 유행 대응</li>
            <li>• A형간염 — 항체 미보유 시 권장</li>
            <li>• MMR(홍역·유행성이하선염·풍진) — 항체 확인</li>
          </ul>
          <p className="mt-3 text-[11px] text-zinc-400">출처: 질병관리청 예방접종 정보 · 성인 국가예방접종 안내</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-700 mb-2">연동 OpenAPI 명세</h2>
          <p className="text-sm text-zinc-600">{KDCA_INFECTIOUS_API.title}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {KDCA_INFECTIOUS_API.endpoints.map((e) => (
              <span key={e} className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">{e}</span>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-zinc-400">params: {KDCA_INFECTIOUS_API.params.join(", ")}</p>
          <a href={KDCA_INFECTIOUS_API.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm text-emerald-700 hover:underline">data.go.kr API 페이지 →</a>
        </div>
      </div>
    </div>
  );
}
