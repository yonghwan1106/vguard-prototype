"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "홈" },
  { href: "/simulator", label: "등급 시뮬레이터" },
  { href: "/coach", label: "건강 코칭" },
  { href: "/chat", label: "RAG 상담" },
  { href: "/local", label: "우리동네 브리핑" },
  { href: "/policy", label: "정책 시뮬레이터" },
  { href: "/validation", label: "모델검증" },
  { href: "/about", label: "데이터·AI" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center gap-3 px-4 h-14">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-bold text-emerald-800">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-emerald-700 text-white text-sm">V</span>
          <span className="whitespace-nowrap">브이가드 <span className="text-zinc-400 font-normal text-xs">V-Guard</span></span>
        </Link>
        <ul className="flex flex-1 items-center justify-end gap-0.5 overflow-x-auto text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <li key={l.href} className="shrink-0">
                <Link
                  href={l.href}
                  className={`block whitespace-nowrap rounded-md px-2.5 py-1.5 transition-colors ${
                    active ? "bg-emerald-50 text-emerald-800 font-semibold" : "text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
