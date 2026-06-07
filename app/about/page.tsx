import { calibrationTable, MODEL_METRICS, MODEL_META } from "@/lib/gradeModel";
import { MMA_SOURCE } from "@/lib/mmaData";
import { HEALTH_SOURCE, KDCA_INFECTIOUS_API, HEALTH_INDICATORS } from "@/lib/health";
import { fmt } from "@/components/charts";
import { SectionHead, Panel, Tag } from "@/components/ui";

export const metadata = { title: "데이터·AI 모델카드 | 브이가드" };

const TIER: Record<string, { t: string; tone: "line" | "pine" | "brass" | "oxblood" }> = {
  embed: { t: "임베드 실데이터", tone: "pine" },
  live: { t: "라이브 API", tone: "brass" },
  cite: { t: "인용 공표통계", tone: "brass" },
  plan: { t: "운영 적용예정", tone: "line" },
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
    <div className="mx-auto max-w-5xl px-5 py-12">
      <div className="rise">
        <div className="kicker">데이터·AI 명세 / DATA · MODEL CARD</div>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">데이터 · AI · 모델카드</h1>
        <hr className="hairline mt-3" />
      </div>

      <section className="mt-8 rise d1">
        <SectionHead no="01" kicker="공공데이터 / SOURCES" title="활용 공공데이터 (실측)"
          sub="2개 개최기관(병무청·질병관리청) 데이터의 화면 활용 방식과 실행 유형." />
        <Panel className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-paper2 text-muted"><tr>
              <th className="px-3 py-2.5 text-left font-mono text-[11px] uppercase tracking-wider">제공기관</th>
              <th className="px-3 py-2.5 text-left font-mono text-[11px] uppercase tracking-wider">데이터셋</th>
              <th className="px-3 py-2.5 text-left font-mono text-[11px] uppercase tracking-wider">유형</th>
              <th className="px-3 py-2.5 text-left font-mono text-[11px] uppercase tracking-wider">화면 활용(실측)</th>
            </tr></thead>
            <tbody>
              {datasets.map((d, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="px-3 py-2.5 font-medium text-pine whitespace-nowrap">{d.provider}</td>
                  <td className="px-3 py-2.5"><a href={d.url} target="_blank" rel="noopener noreferrer" className="text-ink hover:text-pine hover:underline">{d.title}</a><span className="ml-1 font-mono text-[11px] text-line2">({d.id})</span></td>
                  <td className="px-3 py-2.5"><Tag tone={TIER[d.tier].tone}>{TIER[d.tier].t}</Tag></td>
                  <td className="px-3 py-2.5 text-xs text-muted">{d.rendered}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </section>

      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <Panel tab="FIG.01 — 모델카드" className="rise d1 p-5 pt-8">
          <p className="kicker mb-3">등급예측 모델카드</p>
          <ul className="space-y-1.5 text-sm text-ink/80">
            <li>• <b className="text-ink">구조</b>: 다항 로지스틱 회귀(softmax) + 규정 분기점 hinge 기저</li>
            <li>• <b className="text-ink">학습</b>: 병역판정 신체등급 규정 라벨 + 현실 신체분포(KNHANES 근사), n=<span className="font-mono tnum">{fmt(MODEL_META.n)}</span>, 5-fold CV</li>
            <li>• <b className="text-ink">입력</b>: 키·체중·혈압·근시 굴절도</li>
            <li>• <b className="text-ink">출력</b>: 현역/보충역/전시근로역·면제 확률 + ablation 정량 기여도</li>
            <li>• <b className="text-ink">한계</b>: 라벨이 규정 기반 합성. 개인 정밀판정 아님(참고용)</li>
            <li>• <b className="text-ink">운영계획</b>: 데이터안심구역 295만건(31항목)으로 재학습·정밀화</li>
          </ul>
        </Panel>
        <Panel tab="FIG.02 — 성능 검증" className="rise d2 p-5 pt-8">
          <p className="kicker mb-3 !text-pine">검증된 성능 (5-fold CV)</p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <KV k="정확도(Accuracy)" v={`${(MODEL_METRICS.accuracy * 100).toFixed(1)}%`} accent />
            <KV k="Macro-F1" v={MODEL_METRICS.macroF1.toFixed(3)} accent />
            <KV k="AUC (현역 OvR)" v={MODEL_METRICS.aucActiveOvR.toFixed(3)} accent />
            <KV k="Brier score" v={MODEL_METRICS.brier.toFixed(3)} accent />
          </div>
          <p className="mt-3 text-[11px] text-muted">+ 현역률 시계열 예측 홀드아웃 MAPE <span className="font-mono tnum">1.68%</span> (병무청 실데이터) → <a href="/validation" className="text-pine underline hover:text-brass2">모델검증</a></p>
        </Panel>
      </section>

      <section className="mt-10 rise">
        <Panel className="p-5">
          <p className="kicker mb-3">베이스라인 (2024 병무청 실데이터)</p>
          <div className="grid grid-cols-4 gap-2 text-sm">
            <KV k="처분인원" v={`${fmt(cal.counts.total)}`} />
            <KV k="현역" v={`${fmt(cal.counts.active)}`} />
            <KV k="보충역" v={`${fmt(cal.counts.supplement)}`} />
            <KV k="전시근로역·면제" v={`${fmt(cal.counts.wartime)}`} />
          </div>
          <p className="mt-3 text-[11px] text-muted">현역률 <span className="font-mono tnum">{(cal.activeRate * 100).toFixed(1)}%</span> · 출처: 병무청 병역판정검사 현황 2024(data.go.kr 15062500). 개인정보 입력값은 서버 미저장(stateless)·익명 추정(프라이버시 바이 디자인).</p>
        </Panel>
      </section>

      <section className="mt-10">
        <SectionHead no="02" kicker="평가 대응 / RUBRIC" title="경진대회 평가축 대응 (100점)"
          sub="4개 평가축에 대한 본 프로토타입의 정량·정성 대응." />
        <div className="grid gap-px bg-line sm:grid-cols-2">
          {evalMap.map((e) => (
            <div key={e.axis} className="bg-panel p-4">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-pine">{e.axis}</span>
                <span className="bg-pine px-2 py-0.5 font-mono text-xs font-bold text-paper tnum">{e.score}점</span>
              </div>
              <p className="mt-1.5 text-sm text-muted">{e.where}</p>
            </div>
          ))}
        </div>
      </section>

      <hr className="hairline mt-10" />
      <p className="mt-4 font-mono text-[11px] text-muted">2026년 병무청·방위사업청·질병관리청 합동 공공데이터·AI 활용 경진대회 출품 프로토타입 · 브이가드(V-Guard)</p>
    </div>
  );
}

function KV({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div className={`border px-3 py-2 ${accent ? "border-pine/40 bg-pine/5" : "border-line bg-paper2/40"}`}>
      <div className="kicker text-[10px] !tracking-[0.1em]">{k}</div>
      <div className={`font-mono font-bold tnum ${accent ? "text-pine" : "text-ink"}`}>{v}</div>
    </div>
  );
}
