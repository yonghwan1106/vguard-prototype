import React from "react";

/** 섹션 헤더 — 모노 키커 + 명조 타이틀 + 헤어라인 */
export function SectionHead({ no, kicker, title, sub }: { no?: string; kicker?: string; title: string; sub?: string }) {
  return (
    <div className="mb-5">
      <div className="flex items-baseline gap-3">
        {no && <span className="font-mono text-xs text-brass2">§{no}</span>}
        {kicker && <span className="kicker">{kicker}</span>}
      </div>
      <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">{title}</h2>
      {sub && <p className="mt-1.5 max-w-3xl text-sm text-muted">{sub}</p>}
      <hr className="hairline mt-3" />
    </div>
  );
}

/** 판정서 패널 — 좌상단 파일탭 옵션 */
export function Panel({ tab, className = "", children }: { tab?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`panel ${tab ? "pt-7" : ""} ${className}`}>
      {tab && <span className="filetab">{tab}</span>}
      {children}
    </div>
  );
}

/** 모노 태그/배지 */
export function Tag({ children, tone = "line" }: { children: React.ReactNode; tone?: "line" | "pine" | "brass" | "oxblood" }) {
  const tones: Record<string, string> = {
    line: "border-line2 text-muted",
    pine: "border-pine text-pine bg-pine/5",
    brass: "border-brass2 text-brass2 bg-brass/10",
    oxblood: "border-oxblood text-oxblood bg-oxblood/5",
  };
  return (
    <span className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[11px] ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** 수치 블록 (모노 탭ular) */
export function Stat({ label, value, sub, tone = "ink" }: { label: string; value: string; sub?: string; tone?: "ink" | "brass" | "oxblood" | "pine" }) {
  const tones: Record<string, string> = { ink: "text-ink", brass: "text-brass2", oxblood: "text-oxblood", pine: "text-pine" };
  return (
    <div className="border border-line bg-paper2/40 px-3 py-2.5">
      <div className="kicker text-[10px] !tracking-[0.1em]">{label}</div>
      <div className={`mt-1 font-mono text-xl font-semibold tnum ${tones[tone]}`}>{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-muted">{sub}</div>}
    </div>
  );
}
