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

  const dgk = (id: string) => `https://www.data.go.kr/data/${id}/fileData.do`;
  const datasets = [
    { provider: "병무청", title: MMA_SOURCE.title, id: MMA_SOURCE.id, url: MMA_SOURCE.url, tier: "embed", rendered: "14개 지방청 × 7개년 = 105행 전량(등급모델 캘리브레이션·정책 시뮬·추이)" },
    { provider: "병무청", title: "병역판정 신체검사 정보(2026 수검 9.6만건)", id: "3064321", url: "https://www.data.go.kr/data/3064321/openapi.do", tier: "live", rendered: "/simulator 실시간 호출 — 올해 실수검자 신장·체중·BMI 표본 비교(/api/mma-exam)" },
    { provider: "병무청", title: "체질량지수(BMI) 사유 4급 판정", id: "15063936", url: dgk("15063936"), tier: "embed", rendered: "홈 §00 — 4급 중 BMI 사유 비중(‘되돌릴 수 있는 등급’ 정량 근거)" },
    { provider: "병무청", title: "병역판정검사 BMI·신장·체중 청별 현황", id: "15117369·15117367·15117371", url: dgk("15117369"), tier: "embed", rendered: "/simulator 전국 백분위 · /policy 지방청 비만율 개입 타깃" },
    { provider: "병무청", title: "병역판정검사 결과(4급5급6급) 질병별", id: "15053161", url: dgk("15053161"), tier: "embed", rendered: "/simulator 처분사유 랭킹(신장·체중 1위 근거)" },
    { provider: "병무청", title: "현역병(징집/모집) 입영현황 1998–2024", id: "15076839", url: dgk("15076839"), tier: "embed", rendered: "/logistics 입영 27년 시계열" },
    { provider: "방위사업청", title: "군별 계약집행 현황 2015–2024", id: "15070269", url: dgk("15070269"), tier: "embed", rendered: "/logistics 군수 계약 규모 추이" },
    { provider: "방위사업청", title: "식재료·피복및보급품 입찰정보", id: "15061923·15061924", url: dgk("15061923"), tier: "embed", rendered: "/logistics 병력-군수 연계 시뮬(1인당 조달 단가 스케일링)" },
    { provider: "질병관리청", title: "전수신고 감염병 발생현황", id: KDCA_INFECTIOUS_API.id, url: KDCA_INFECTIOUS_API.url, tier: "live", rendered: "/local 실시간 호출(serviceKey, 무키 시 공표값 폴백)" },
    { provider: "질병관리청", title: "예방접종(대상 감염병 관련) 정보", id: "15084296", url: "https://www.data.go.kr/data/15084296/openapi.do", tier: "live", rendered: "/local 국가예방접종 대상 감염병 실시간(입영 전 권장 접종 매핑)" },
    { provider: "질병관리청", title: "국민건강통계/지역사회건강조사", id: HEALTH_SOURCE.ids.join("·"), url: HEALTH_SOURCE.urls[0], tier: "cite", rendered: `${HEALTH_INDICATORS.length}개 건강지표 코칭 비교근거(/coach)` },
    { provider: "병무청", title: "병역판정검사 병리정보 295만건(31항목)", id: "데이터안심구역", url: "https://dsz.kdata.or.kr", tier: "plan", rendered: "운영 등급예측 모델 ML 재학습(반출심의 4~8주)" },
  ];

  const evalMap = [
    { axis: "공공데이터 활용", score: 30, where: "병무청 8종 + 방위사업청 3종 + 질병관리청 3종 = 3개 개최기관 14종 화면 융합(라이브 API 3종 포함). 출처표·실행수 명시." },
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
        <SectionHead no="01" kicker="공공데이터 / SOURCES" title="활용 공공데이터 (실측) — 3개 개최기관 완전 융합"
          sub="병무청 8종 · 방위사업청 3종 · 질병관리청 3종 = 14종 — 개최 3기관 데이터 전부를 화면에서 실사용(라이브 API 3 · 임베드 10 · 인용 1)." />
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
