"use client";
import { useState } from "react";

type Msg = { role: "user" | "bot"; text: string; sources?: { title: string; source: string; url: string }[]; mode?: string };

const SUGGESTIONS = ["비만이 병역등급에 영향을 주나요?", "입영 전 어떤 예방접종이 필요한가요?", "고혈압은 어떻게 관리하나요?", "고도근시는 신체등급에 영향이 있나요?"];

export default function ChatPage() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send(q: string) {
    if (!q.trim() || loading) return;
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: q }) });
      const d = await r.json();
      setMsgs((m) => [...m, { role: "bot", text: d.answer ?? "응답 오류", sources: d.sources, mode: d.source }]);
    } catch {
      setMsgs((m) => [...m, { role: "bot", text: "일시적 오류가 발생했습니다." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold text-zinc-800">건강·병역 RAG 상담</h1>
      <p className="mt-2 text-sm text-zinc-600">
        질병관리청·국가건강정보포털 <b>검증 콘텐츠</b>를 근거로만 답합니다. 모든 답변에 <b>출처를 표기</b>하고, 근거 밖 질문은 답하지 않습니다(환각 방지).
      </p>

      <div className="mt-5 min-h-[280px] rounded-xl border border-zinc-200 bg-white p-4">
        {msgs.length === 0 && (
          <div className="text-sm text-zinc-400">
            <p className="mb-2">예시 질문:</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} className="rounded-full border border-zinc-200 px-3 py-1 text-xs text-zinc-600 hover:bg-zinc-50">{s}</button>
              ))}
            </div>
          </div>
        )}
        <div className="space-y-3">
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "user" ? "text-right" : ""}>
              <div className={`inline-block max-w-[85%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-line ${m.role === "user" ? "bg-emerald-700 text-white" : "bg-zinc-100 text-zinc-800"}`}>
                {m.text}
              </div>
              {m.sources && m.sources.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {m.sources.map((s, j) => (
                    <a key={j} href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700 hover:bg-emerald-100">
                      [{j + 1}] {s.source}
                    </a>
                  ))}
                </div>
              )}
              {m.mode && <div className="mt-0.5 text-[10px] text-zinc-400">{m.mode === "rag-llm" ? "RAG + Claude" : m.mode === "rag-retrieval" ? "RAG 검색(LLM 키 미설정 폴백)" : "RAG"}</div>}
            </div>
          ))}
          {loading && <div className="text-sm text-zinc-400">검증 콘텐츠 검색 중…</div>}
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="mt-3 flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="건강·병역 질문을 입력하세요" className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
        <button type="submit" disabled={loading} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">전송</button>
      </form>
      <p className="mt-2 text-[11px] text-zinc-400">※ 일반 건강정보 제공용이며 의학적 진단·처방이 아닙니다. 정확한 판정은 병무청 신체검사를 따릅니다.</p>
    </div>
  );
}
