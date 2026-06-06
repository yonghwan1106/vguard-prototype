import { NextResponse } from "next/server";
import { retrieve } from "@/lib/rag";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let query = "";
  try { query = (await req.json()).query ?? ""; } catch { /* */ }
  if (!query.trim()) return NextResponse.json({ error: "empty" }, { status: 400 });

  const hits = retrieve(query, 3);
  const sources = hits.map((h) => ({ title: h.doc.title, source: h.doc.source, url: h.doc.url }));

  // 근거 없음 → 환각 방지
  if (hits.length === 0) {
    return NextResponse.json({
      source: "rag",
      answer: "해당 질문에 대한 검증된 근거 문서를 찾지 못했습니다. 비만·혈압·시력·금연·예방접종·감염병 등 건강·병역 관련 질문을 해주세요.",
      sources: [],
    });
  }

  const context = hits.map((h, i) => `[${i + 1}] (${h.doc.source}) ${h.doc.title}: ${h.doc.text}`).join("\n");
  const key = process.env.ANTHROPIC_API_KEY;

  if (!key) {
    // 폴백: 검색된 근거를 그대로 요약 제시(출처 포함)
    return NextResponse.json({
      source: "rag-retrieval",
      answer: hits.map((h) => `• ${h.doc.text} [출처: ${h.doc.source}]`).join("\n"),
      sources,
    });
  }

  try {
    const prompt = `당신은 청년 건강·병역 상담 도우미입니다. 아래 '근거' 안의 내용만 사용해 한국어로 답하세요. 마크다운·제목·불릿 없이 2~4문장 평문으로 간결히 쓰고, 근거에 없는 내용은 답하지 말고 모른다고 하세요. 사용한 근거 번호는 문장 안에 [n] 형태로 표기하세요.\n\n[근거]\n${context}\n\n[질문] ${query}`;
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 500, temperature: 0, messages: [{ role: "user", content: prompt }] }),
    });
    if (!r.ok) throw new Error(`anthropic ${r.status}`);
    const data = await r.json();
    const answer = data?.content?.[0]?.text ?? "";
    return NextResponse.json({ source: "rag-llm", answer, sources });
  } catch {
    return NextResponse.json({
      source: "rag-retrieval",
      answer: hits.map((h) => `• ${h.doc.text} [출처: ${h.doc.source}]`).join("\n"),
      sources,
    });
  }
}
