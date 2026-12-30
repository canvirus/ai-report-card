import type { HomeworkItem, ReportData } from "@/lib/report/types";

export type PrescribeInput = Pick<
  ReportData,
  "entity" | "question" | "edition" | "summary" | "subjects" | "competition" | "trend" | "citationsOverview"
>;

function listNames(names: string[], max = 3): string {
  if (names.length <= max) return names.join(" · ");
  return `${names.slice(0, max).join(" · ")} 외 ${names.length - max}곳`;
}

function topUniqueDomains(subjects: PrescribeInput["subjects"], limit = 4): string[] {
  const counts = new Map<string, number>();
  for (const subject of subjects) {
    if (subject.spoken) continue;
    for (const citation of subject.response?.citations ?? []) {
      counts.set(citation.domain, (counts.get(citation.domain) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([domain]) => domain);
}

function silentRule(input: PrescribeInput): HomeworkItem {
  const { subjects, question, citationsOverview } = input;
  const silent = subjects.filter((s) => !s.spoken);
  const evidence = `근거: questions/${question.slug}/results — cells_4w.cells[].mentions, responses[].entities·citations (최근 4주)`;

  if (silent.length === 0) {
    const weakest = [...subjects].sort(
      (a, b) => a.mentions / Math.max(1, a.trials) - b.mentions / Math.max(1, b.trials),
    )[0];
    const topTypes = citationsOverview.types.slice(0, 2).map((t) => t.label);
    return {
      id: "silent",
      number: 1,
      kicker: "침묵한 과목",
      title: `${subjects.length}과목 모두 우리를 말했어요`,
      body: [
        `최근 4주 동안 ${subjects.length}개 AI 모두가 ${input.entity.name}을(를) 한 번 이상 언급했습니다.`,
        weakest
          ? `가장 여유가 적은 과목은 ${weakest.displayName} (${weakest.mentions}/${weakest.trials})입니다.`
          : "이번 주에는 침묵한 과목이 없습니다.",
      ],
      action: topTypes.length
        ? `이 업종 답변은 ${topTypes.join("·")} 출처를 많이 인용합니다. 지금 언급을 유지하려면 이 출처들의 정보가 최신인지 확인하세요.`
        : "각 AI의 실제 답변 원문과 인용 출처를 열어, 우리 가게 정보가 최신인지 확인하세요.",
      evidence,
    };
  }

  const body = silent.map((s) => {
    const others = (s.response?.entities ?? []).slice(0, 3).map((e) => e.name);
    const domains = [...new Set((s.response?.citations ?? []).map((c) => c.domain))].slice(0, 2);
    const otherText = others.length ? `대신 말한 곳: ${listNames(others)}` : "대신 말한 업체 기록 없음";
    const citeText = domains.length ? `인용 ${s.response?.citations.length ?? 0}건 (${domains.join(", ")})` : "인용 출처 없음";
    return `${s.displayName} — ${otherText} · ${citeText}`;
  });

  const domains = topUniqueDomains(silent);
  const topTypes = citationsOverview.types.slice(0, 3).map((t) => t.label);
  let action: string;
  if (domains.length) {
    action = `침묵한 AI가 인용한 출처(${domains.join(", ")})에서 우리 가게 정보가 최신인지 확인하세요.`;
  } else if (topTypes.length) {
    action = `침묵한 AI의 답변에는 인용 링크가 없었어요. 대신 이 업종이 많이 인용하는 ${topTypes.join("·")} 채널의 우리 정보부터 점검하세요.`;
  } else {
    action = "침묵한 AI가 말한 다른 업체의 실제 답변 원문을 열어, 어떤 특징이 소개됐는지 확인하세요.";
  }

  return {
    id: "silent",
    number: 1,
    kicker: "침묵한 과목",
    title: `${listNames(silent.map((s) => s.displayName))} — ${silent.length}과목이 우리를 말하지 않았어요`,
    body,
    action,
    evidence,
  };
}

function gapRule(input: PrescribeInput): HomeworkItem {
  const { competition, summary, question, entity } = input;
  const evidence = `근거: questions/${question.slug}/results — 같은 질문 cells_4w.cells[].mentions 합산, 우리 정렬(GenRank 공식 순위 아님)`;
  const self = competition.find((c) => c.isSelf);
  const leader = competition[0];
  const selfPosition = self?.position;

  if (!leader || leader.totalMentions === 0) {
    return {
      id: "gap",
      number: 2,
      kicker: "경쟁 비교",
      title: "비교할 경쟁 업체 언급이 아직 없어요",
      body: [`이 질문의 답변에서 다른 업체가 언급된 기록이 거의 없습니다.`],
      action: "각 AI의 실제 답변 원문을 확인해, 이 질문에 누가 등장하는지 직접 살펴보세요.",
      evidence,
    };
  }

  const competitor = leader.isSelf
    ? [...competition].filter((c) => !c.isSelf).sort((a, b) => a.position - b.position)[0]
    : leader;

  if (!competitor) {
    return {
      id: "gap",
      number: 2,
      kicker: "경쟁 비교",
      title: "우리가 4주 언급 1위예요",
      body: [
        `우리 정렬 기준으로 ${entity.name}이(가) ${summary.mentions}회·${summary.modelsSpoken}곳으로 가장 많이 언급됐어요.`,
      ],
      action: "침묵한 과목이 남아 있다면, 그 AI들이 인용하는 출처부터 점검하세요.",
      evidence,
    };
  }

  const selfModelMentions = new Map((self?.modelMentions ?? []).map((m) => [m.modelId, m.mentions]));
  const competitorAdvantage = competitor.modelMentions
    .filter((m) => m.mentions > 0 && (selfModelMentions.get(m.modelId) ?? 0) === 0)
    .map((m) => m.displayName);
  const ourAdvantage = (self?.modelMentions ?? [])
    .filter((m) => m.mentions > 0 && !competitor.modelMentions.some((c) => c.modelId === m.modelId && c.mentions > 0))
    .map((m) => m.displayName);

  const title = leader.isSelf
    ? `4주 언급 1위는 우리예요 — 다음은 ${competitor.name}`
    : `4주 언급 1위 ${competitor.name} — 우리는 ${summary.modelsSpoken}곳, 이곳은 ${competitor.modelsSpoken}곳`;

  const body: string[] = leader.isSelf
    ? [
        `우리 정렬 기준: ${entity.name} ${summary.mentions}회 · ${summary.modelsSpoken}곳`,
        `다음 업체: ${competitor.name} ${competitor.totalMentions}회 · ${competitor.modelsSpoken}곳`,
      ]
    : [
        `4주 언급 1위(우리 정렬): ${competitor.name} — ${competitor.totalMentions}회 · ${competitor.modelsSpoken}곳`,
        `우리: ${summary.mentions}회 · ${summary.modelsSpoken}곳${selfPosition ? ` (같은 정렬에서 ${selfPosition}번째)` : ""}`,
      ];

  if (competitorAdvantage.length) {
    body.push(`이곳은 말하고 우리는 하지 않은 과목: ${competitorAdvantage.join(", ")}`);
  }
  if (ourAdvantage.length) {
    body.push(`우리가 앞서는 과목: ${ourAdvantage.join(", ")}`);
  }

  let action: string;
  if (competitorAdvantage.length) {
    action = `${competitorAdvantage.join("·")}에서 어떤 출처를 인용하는지 먼저 확인하고, 그 출처에 우리 정보가 있는지 점검하세요.`;
  } else {
    action = "같은 과목에서 언급 횟수를 늘릴 수 있도록, 각 AI의 실제 답변 원문에서 우리와 함께 언급된 곳을 확인하세요.";
  }

  return {
    id: "gap",
    number: 2,
    kicker: "경쟁 비교",
    title,
    body,
    action,
    evidence,
  };
}

function weekRule(input: PrescribeInput): HomeworkItem {
  const { summary, edition, question, entity } = input;
  const gate = question.gate;
  const evidence = `근거: questions/${question.slug}/history points[].mentioned (현재 패널 기준) · overview.regions[] · categories/${entity.categoryKey}/questions questions[].gate · runs[] · methodology.next`;

  const body: string[] = [];
  const latest =
    summary.previousWeekSpoken !== null && summary.deltaSpoken !== null
      ? summary.previousWeekSpoken + summary.deltaSpoken
      : (input.trend[input.trend.length - 1]?.spokenCount ?? summary.modelsSpoken);
  const previous = summary.previousWeekSpoken;

  if (previous === null) {
    body.push(`지난주와 비교할 기록이 없어 이번 주 ${latest}곳만 확인됐어요.`);
  } else if (summary.deltaSpoken === 0) {
    body.push(`주간 언급 AI 수: 지난주 ${previous}곳 → 이번 주 ${latest}곳 (변화 없음)`);
  } else if ((summary.deltaSpoken ?? 0) > 0) {
    body.push(`주간 언급 AI 수: 지난주 ${previous}곳 → 이번 주 ${latest}곳 (${summary.deltaSpoken}곳 증가)`);
  } else {
    body.push(`주간 언급 AI 수: 지난주 ${previous}곳 → 이번 주 ${latest}곳 (${Math.abs(summary.deltaSpoken ?? 0)}곳 감소)`);
  }

  if (summary.lostModels.length) body.push(`이번 주 말하지 않은 과목: ${summary.lostModels.join(", ")}`);
  if (summary.gainedModels.length) body.push(`이번 주 새로 말한 과목: ${summary.gainedModels.join(", ")}`);

  if (gate) {
    body.push(
      gate.published
        ? `공개 기준: 정식 순위 공개 중 — 업체 ${gate.entities}곳, AI ${gate.models_agreeing}곳 일치, ${gate.weeks}주 기준`
        : `공개 기준: 정식 순위 전 — 현재 업체 ${gate.entities}곳, AI ${gate.models_agreeing}곳 일치, ${gate.weeks}주 기준`,
    );
  } else {
    body.push("공개 기준(gate)은 이번 응답에서 읽지 못했어요.");
  }

  body.push(`다음 에디션: ${edition.nextDateLabel} 측정 시작, 런 완료 후 확정`);
  if (edition.nextMethodology) {
    body.push(`다음 에디션부터 방법론 v${edition.nextMethodology.version} 적용 예정`);
  }

  const changePart =
    previous !== null && summary.deltaSpoken !== 0
      ? `지난주 ${previous}곳 → 이번 주 ${latest}곳`
      : previous !== null
        ? `지난주와 같은 ${latest}곳`
        : `이번 주 ${latest}곳`;

  const title = `${changePart} · 다음 에디션 ${edition.dDayLabel}`;

  let action: string;
  if (gate && !gate.published) {
    action =
      "아직 정식 순위 전이에요. 이 질문에서 AI 두 곳 이상이 같은 업체를 말하고, 업종 기준(의료·법률 8곳, 그 외 5곳) 이상이 언급되면 정식 순위로 공개됩니다. 다음 주 같은 성적표로 기준 충족을 확인하세요.";
  } else if (previous !== null && (summary.deltaSpoken ?? 0) < 0) {
    action = `이번 주 빠진 과목(${summary.lostModels.join(", ") || "해당 과목"})의 실제 답변 원문을 열어, 왜 우리가 빠졌는지 인용 출처부터 확인하세요.`;
  } else {
    action = `다음 주 ${edition.nextDateLabel} 이후 같은 성적표를 다시 열어, 말하지 않은 과목이 줄었는지 확인하세요.`;
  }

  return {
    id: "week",
    number: 3,
    kicker: "이번 주 변동 · 공개 기준",
    title,
    body,
    action,
    evidence,
  };
}

export function prescribe(input: PrescribeInput): HomeworkItem[] {
  return [silentRule(input), gapRule(input), weekRule(input)];
}
