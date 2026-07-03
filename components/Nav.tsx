"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "현황", no: "00" },
  { href: "/simulator", label: "등급 시뮬레이터", no: "01" },
  { href: "/coach", label: "건강 코칭", no: "02" },
  { href: "/chat", label: "RAG 상담", no: "03" },
  { href: "/local", label: "우리동네", no: "04" },
  { href: "/policy", label: "정책 시뮬", no: "05" },
  { href: "/logistics", label: "병력·군수", no: "06" },
  { href: "/validation", label: "모델검증", no: "07" },
  { href: "/about", label: "데이터·AI", no: "08" },
];

export function Seal({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <path id="seal-arc-top" d="M 50 50 m -34 0 a 34 34 0 1 1 68 0" fill="none" />
        <path id="seal-arc-bot" d="M 50 50 m 34 0 a 34 34 0 1 1 -68 0" fill="none" />
      </defs>
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="0.8" />
      <text fontFamily="var(--font-mono)" fontSize="8.5" letterSpacing="2.4" fill="currentColor">
        <textPath href="#seal-arc-top" startOffset="50%" textAnchor="middle">V·GUARD · 병역건강</textPath>
      </text>
      <text fontFamily="var(--font-mono)" fontSize="7.5" letterSpacing="2.2" fill="currentColor">
        <textPath href="#seal-arc-bot" startOffset="50%" textAnchor="middle">판정 콘솔 · 2026</textPath>
      </text>
      <text x="50" y="58" textAnchor="middle" fontFamily="var(--font-display)" fontSize="30" fontWeight="700" fill="currentColor">V</text>
    </svg>
  );
}

export default function Nav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/92 backdrop-blur-sm">
      <nav className="mx-auto flex max-w-6xl items-center gap-4 px-5 h-16">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <Seal className="h-9 w-9 text-pine" />
          <span className="leading-none">
            <span className="block font-display text-base font-bold tracking-tight text-ink">브이가드</span>
            <span className="block text-[10px] font-mono tracking-[0.25em] text-brass2">V-GUARD</span>
          </span>
        </Link>
        <ul className="flex flex-1 items-stretch justify-end gap-0 overflow-x-auto text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <li key={l.href} className="shrink-0">
                <Link
                  href={l.href}
                  className={`group flex h-16 items-center gap-1.5 whitespace-nowrap border-l border-line px-3 transition-colors ${
                    active ? "bg-pine text-paper" : "text-ink hover:bg-paper2"
                  }`}
                >
                  <span className={`font-mono text-[10px] ${active ? "text-brass" : "text-line2 group-hover:text-brass2"}`}>{l.no}</span>
                  <span className="font-medium">{l.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
