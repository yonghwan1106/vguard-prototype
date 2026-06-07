"use client";
import { useEffect, useState } from "react";
import { KDCA_INFECTIOUS_API } from "@/lib/health";
import { fmt } from "@/components/charts";
import { SectionHead, Panel, Tag } from "@/components/ui";

const TREND_BADGE: Record<string, { t: string; tone: "line" | "pine" | "oxblood" }> = {
  up: { t: "▲ 증가", tone: "oxblood" },
  flat: { t: "― 보합", tone: "line" },
  down: { t: "▼ 감소", tone: "pine" },
};

type Disease = { name: string; cases: number; trend: "up" | "flat" | "down"; season: string };

export default function LocalPage() {
  const [data, setData] = useState<{ source: string; api: string; asOf: string; diseases: Disease[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/kdca").then((r) => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <SectionHead
        no="06"
        kicker="감염병 브리핑 / INFECTIOUS"
        title="우리동네 감염병·예방접종 브리핑"
        sub="질병관리청 전수신고 감염병 발생현황 OpenAPI를 서버 라우트에서 호출해, 입영 전 청년의 감염병 리스크 관리를 지원합니다."
      />

      <p className="rise text-sm leading-relaxed text-ink/80">
        질병관리청 <b>전수신고 감염병 발생현황 OpenAPI</b>(data.go.kr {KDCA_INFECTIOUS_API.id})를 <b>서버 라우트(/api/kdca)</b>에서 호출합니다.
        입영 전 청년의 감염병 리스크 관리를 지원합니다.
      </p>

      {data && (
        <div className="rise d1 mt-4 flex flex-wrap items-center gap-2">
          {data.source === "live"
            ? <Tag tone="pine">🟢 라이브 API 응답</Tag>
            : <Tag tone="brass">🟡 공표값 폴백</Tag>}
          <span className="font-mono text-[11px] text-muted">{data.api} · 기준 {data.asOf}</span>
        </div>
      )}

      {loading ? (
        <p className="mt-6 font-mono text-sm text-line2">감염병 발생현황 불러오는 중…</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.diseases ?? []).map((d, i) => {
            const b = TREND_BADGE[d.trend] ?? TREND_BADGE.flat;
            return (
              <Panel key={i} className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-ink">{d.name}</h3>
                  <Tag tone={b.tone}>{b.t}</Tag>
                </div>
                <div className="mt-2 font-mono text-2xl font-semibold tnum text-ink">
                  {fmt(d.cases)}<span className="text-sm font-normal text-muted"> 건</span>
                </div>
                <div className="mt-1 text-xs text-muted">유행 시기: {d.season}</div>
              </Panel>
            );
          })}
        </div>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Panel tab="FIG.06 — 입영 전 권장 접종" className="p-5 pt-8">
          <p className="kicker mb-2">입영 전 권장 예방접종</p>
          <ul className="space-y-2 text-sm text-ink/80">
            <li>• 인플루엔자(매년) — 단체생활 집단발생 예방</li>
            <li>• Tdap(파상풍·디프테리아·백일해) — 백일해 유행 대응</li>
            <li>• A형간염 — 항체 미보유 시 권장</li>
            <li>• MMR(홍역·유행성이하선염·풍진) — 항체 확인</li>
          </ul>
          <p className="mt-3 font-mono text-[10px] text-muted">출처: 질병관리청 예방접종 정보 · 성인 국가예방접종 안내</p>
        </Panel>
        <Panel tab="FIG.07 — 연동 OpenAPI 명세" className="p-5 pt-8">
          <p className="kicker mb-2">연동 OpenAPI 명세</p>
          <p className="text-sm text-ink/80">{KDCA_INFECTIOUS_API.title}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {KDCA_INFECTIOUS_API.endpoints.map((e) => (
              <Tag key={e} tone="pine">{e}</Tag>
            ))}
          </div>
          <p className="mt-3 font-mono text-[10px] text-muted">params: {KDCA_INFECTIOUS_API.params.join(", ")}</p>
          <a href={KDCA_INFECTIOUS_API.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-pine hover:text-brass2 hover:underline">data.go.kr API 페이지 →</a>
        </Panel>
      </div>
    </div>
  );
}
