import { calibrationTable, MODEL_METRICS, MODEL_META } from "@/lib/gradeModel";
import { MMA_SOURCE } from "@/lib/mmaData";
import { HEALTH_SOURCE, KDCA_INFECTIOUS_API, HEALTH_INDICATORS } from "@/lib/health";
import { fmt } from "@/components/charts";

export const metadata = { title: "데이터·AI 모델카드 | 브이가드" };

const TIER: Record<string, { t: string; c: string }> = {
  embed: { t: "임베드 실데이터", c: "bg-emerald-100 text-emerald-700" },
  live: { t: "라이브 API", c: "bg-sky-100 text-sky-700" },
  cite: { t: "인용 공표통계", c: "bg-amber-100 text-amber-700" },
  plan: { t: "운영 적용예정", c: "bg-zinc-200 text-zinc-600" },
};

export default function AboutPage() {
  const cal = calibrationTable();

  const datasets = [
    { provider: "병무청", title: MMA_SOURCE.title, id: MMA_SOURCE.id, url: MMA_SOURCE.url, tier: "embed", rendered: "14개 지방청 × 7개년 = 105행 전량(등급모델 캘리브레이션·정책 시뮬·추이)" },
    { provider: "질병관리청", title: "전수신고 감염병 발생현황", id: KDCA_INFECTIOUS_API.id, url: KDCA_INFECTIOUS_API.url, tier: "live", rendered: "/local 실시간 호출(serviceKey, 무키 시 공표값 폴백)" },
    { provider: "질병관리청", title: "국민건강통계/지역사회건강조사", id: HEALTH_SOURCE.ids.join("·"), url: HEALTH_SOURCE.urls[0], tier: "cite", rendered: `${HEALTH_INDICATORS.length}개 건강지표 코칭 비교근거(/coach)` },
    { provider: "병무청", title: "병역판정검사 병리정보 295만건(31항목)", id: "데이터안심구역", url: "https://dsz.kdata.or.kr", tier: "plan", rendered: "운영 등급예측 모델 ML 재학습(반출심의 4~8주)" },
  ];

  const evalMap = [
    { axis: "공공데이터 활용", score: 30, where: "병무청 105행 임베드 + 질병청 라이브/인용 2종 = 2개 개최기관 화면 융합. 출처표·실행수 명시." },
    { axis: "AI 기술 활용", score: 30, where: `학습된 로지스틱(정확도 ${(MODEL_METRICS.accuracy * 100).toFixed(1)}%·AUC ${MODEL_METRICS.aucActiveOvR.toFixed(2)}) + 시계열 예측 검증 + 설명가능 기여도 + LLM 코칭.` },
    { axis: "독창성", score: 20, where: "병역등급×건강×정책 융합 + '되돌릴 수 있는 등급'(시간축 개입 시뮬) — 스냅샷 예측을 넘어선 처방." },
    { axis: "발전 가능성", score: 20, where: "라이브 서비스 + B2G/B2B/B2C 사업화 + 보건개입 ROI + 안심구역 고도화." },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-zinc-800">데이터 · AI · 모델카드</h1>

      <section className="mt-6">
        <h2 className="font-semibold text-zinc-700 mb-3">활용 공공데이터 (실측)</h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 text-zinc-500"><tr>
              <th className="px-3 py-2 text-left">제공기관</th><th className="px-3 py-2 text-left">데이터셋</th>
              <th className="px-3 py-2 text-left">유형</th><th className="px-3 py-2 text-left">화면 활용(실측)</th>
            </tr></thead>
            <tbody>
              {datasets.map((d, i) => (
                <tr key={i} className="border-t border-zinc-100">
                  <td className="px-3 py-2 font-medium text-emerald-800 whitespace-nowrap">{d.provider}</td>
                  <td className="px-3 py-2"><a href={d.url} target="_blank" rel="noopener noreferrer" className="text-zinc-700 hover:underline">{d.title}</a><span className="ml-1 text-[11px] text-zinc-400">({d.id})</span></td>
                  <td className="px-3 py-2"><span className={`rounded px-1.5 py-0.5 text-[11px] ${TIER[d.tier].c}`}>{TIER[d.tier].t}</span></td>
                  <td className="px-3 py-2 text-zinc-600 text-xs">{d.rendered}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="font-semibold text-zinc-700 mb-2">등급예측 모델카드</h2>
          <ul className="space-y-1.5 text-sm text-zinc-600">
            <li>• <b>구조</b>: 다항 로지스틱 회귀(softmax) + 규정 분기점 hinge 기저</li>
            <li>• <b>학습</b>: 병역판정 신체등급 규정 라벨 + 현실 신체분포(KNHANES 근사), n={fmt(MODEL_META.n)}, 5-fold CV</li>
            <li>• <b>입력</b>: 키·체중·혈압·근시 굴절도</li>
            <li>• <b>출력</b>: 현역/보충역/전시근로역·면제 확률 + ablation 정량 기여도</li>
            <li>• <b>한계</b>: 라벨이 규정 기반 합성. 개인 정밀판정 아님(참고용)</li>
            <li>• <b>운영계획</b>: 데이터안심구역 295만건(31항목)으로 재학습·정밀화</li>
          </ul>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
          <h2 className="font-semibold text-emerald-800 mb-3">검증된 성능 (5-fold CV)</h2>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <KV k="정확도(Accuracy)" v={`${(MODEL_METRICS.accuracy * 100).toFixed(1)}%`} accent />
            <KV k="Macro-F1" v={MODEL_METRICS.macroF1.toFixed(3)} accent />
            <KV k="AUC (현역 OvR)" v={MODEL_METRICS.aucActiveOvR.toFixed(3)} accent />
            <KV k="Brier score" v={MODEL_METRICS.brier.toFixed(3)} accent />
          </div>
          <p className="mt-2 text-[11px] text-zinc-500">+ 현역률 시계열 예측 홀드아웃 MAPE 1.68% (병무청 실데이터) → <a href="/validation" className="text-emerald-700 underline">모델검증</a></p>
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-700 mb-2">베이스라인 (2024 병무청 실데이터)</h2>
        <div className="grid grid-cols-4 gap-2 text-sm">
          <KV k="처분인원" v={`${fmt(cal.counts.total)}`} />
          <KV k="현역" v={`${fmt(cal.counts.active)}`} />
          <KV k="보충역" v={`${fmt(cal.counts.supplement)}`} />
          <KV k="전시근로역·면제" v={`${fmt(cal.counts.wartime)}`} />
        </div>
        <p className="mt-2 text-[11px] text-zinc-400">현역률 {(cal.activeRate * 100).toFixed(1)}% · 출처: 병무청 병역판정검사 현황 2024(data.go.kr 15062500). 개인정보 입력값은 서버 미저장(stateless)·익명 추정(프라이버시 바이 디자인).</p>
      </section>

      <section className="mt-8">
        <h2 className="font-semibold text-zinc-700 mb-3">경진대회 평가축 대응 (100점)</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {evalMap.map((e) => (
            <div key={e.axis} className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
              <div className="flex items-center justify-between"><span className="font-semibold text-emerald-800">{e.axis}</span><span className="rounded bg-emerald-700 px-2 py-0.5 text-xs font-bold text-white">{e.score}점</span></div>
              <p className="mt-1.5 text-sm text-zinc-600">{e.where}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-8 text-[11px] text-zinc-400">2026년 병무청·방위사업청·질병관리청 합동 공공데이터·AI 활용 경진대회 출품 프로토타입 · 브이가드(V-Guard)</p>
    </div>
  );
}

function KV({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div className={`rounded-lg border px-3 py-2 ${accent ? "border-emerald-200 bg-white" : "border-zinc-100 bg-zinc-50"}`}>
      <div className="text-[11px] text-zinc-500">{k}</div>
      <div className={`font-bold tabular ${accent ? "text-emerald-700" : "text-zinc-800"}`}>{v}</div>
    </div>
  );
}
