import { NextResponse } from "next/server";
import { predictGrade } from "@/lib/gradeModel";

export const runtime = "nodejs";

type Body = {
  heightCm: number; weightKg: number; systolic: number; diastolic: number; refractionD: number;
};

function ruleBasedAdvice(b: Body, bmi: number): string[] {
  const tips: string[] = [];
  if (bmi >= 25) tips.push(`현재 BMI ${bmi.toFixed(1)}로 과체중·비만 범위입니다. 체중을 정상범위(BMI 18.5~24.9)로 관리하면 현역 판정 가능성이 높아지고 만성질환 위험도 낮아집니다. 주 150분 이상 유산소 + 식이조절을 권장합니다.`);
  else if (bmi < 18.5) tips.push(`현재 BMI ${bmi.toFixed(1)}로 저체중입니다. 근육량 증가를 위한 단백질 섭취와 근력운동으로 체중을 정상범위로 끌어올리는 것이 좋습니다.`);
  else tips.push(`BMI ${bmi.toFixed(1)}는 정상범위로 양호합니다. 현 상태를 유지하세요.`);

  if (b.systolic >= 140 || b.diastolic >= 90) tips.push(`혈압 ${b.systolic}/${b.diastolic}는 고혈압 단계입니다. 나트륨 섭취 줄이기, 규칙적 유산소운동, 금연·절주로 관리하고 지속 시 진료를 받으세요.`);
  if (Math.abs(b.refractionD) >= 6) tips.push(`근시 굴절 -${Math.abs(b.refractionD)}D는 중등도 이상입니다. 정기 안과 검진으로 진행을 관리하고, 고도근시(−11D 초과)는 망막 합병증 위험이 있어 추적이 필요합니다.`);
  tips.push("금연·절주·규칙적 수면은 신체등급과 무관하게 청년 건강의 기본입니다. 질병관리청 국가건강정보포털에서 검증된 정보를 확인하세요.");
  return tips.map((t) => (t.includes("질병관리청") ? t : t + " [출처: 질병관리청 국가건강정보포털]"));
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const result = predictGrade(body);
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ source: "rule", grade: result.dominant, advice: ruleBasedAdvice(body, result.bmi) });
  }

  try {
    const prompt = `당신은 청년 건강·병역 코치입니다. 아래 신체정보와 예측 결과를 바탕으로, 병역등급과 건강에 도움이 되는 '개선 가능한' 행동을 우선순위로 3~4개 제시하세요. 의학적 단정·진단은 피하고, 질병관리청 국민건강 권고에 근거해 실천 가능한 조언만 하세요. 각 항목은 한 문장.\n\n신체정보: 키 ${body.heightCm}cm, 체중 ${body.weightKg}kg, BMI ${result.bmi.toFixed(1)}, 혈압 ${body.systolic}/${body.diastolic}, 근시 -${Math.abs(body.refractionD)}D\n예측 처분: ${result.dominant}\n주요 요인: ${result.factors.map((f) => `${f.name}(${f.effect})`).join(", ")}\n\nJSON 배열(문자열들)로만 답하세요.`;

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 600,
        temperature: 0,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!r.ok) throw new Error(`anthropic ${r.status}`);
    const data = await r.json();
    const text: string = data?.content?.[0]?.text ?? "";
    let advice: string[];
    try {
      advice = JSON.parse(text.slice(text.indexOf("["), text.lastIndexOf("]") + 1));
    } catch {
      advice = text.split("\n").map((s) => s.replace(/^[-*\d.\s]+/, "").trim()).filter(Boolean);
    }
    return NextResponse.json({ source: "llm", grade: result.dominant, advice });
  } catch {
    return NextResponse.json({ source: "rule", grade: result.dominant, advice: ruleBasedAdvice(body, result.bmi) });
  }
}
