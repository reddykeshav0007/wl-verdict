import type { Doc } from "./_generated/dataModel";

/**
 * W/L ranking formulas — all server-side, all configurable in one place.
 *
 * W% = W votes / (W + L) × 100. L% is the complement. Total votes are always
 * shown next to the split.
 *
 * TRENDING
 *   engagement = W + L + commentWeight × comments
 *   score      = engagement / (hoursSinceLastActivity + offsetHours) ^ gravity
 *   Time decay stops old ideas from trending forever. A comment is worth more
 *   than a vote because it costs more to leave one.
 *
 * CONTROVERSIAL
 *   closeness = 1 − |W% − 50%| / 50%        (1 = perfectly split)
 *   sample    = total / (total + confidenceVotes)
 *   score     = closeness × sample
 *   Ideas below minVotes are excluded so a 3-vote coin flip cannot top the page.
 *
 * TOP W / TOP L
 *   Bayesian average with a neutral prior:
 *     adjustedWinRate = (W + priorStrength × 0.5) / (total + priorStrength)
 *   A 5-vote idea at 100% (≈0.64 with priorStrength 25) never outranks a
 *   200-vote idea at 90% (≈0.86). Top L sorts on 1 − adjustedWinRate.
 */
export const RANKING_CONFIG = {
  /** How many recent ideas a ranked feed evaluates. */
  candidateWindow: 500,
  trending: {
    voteWeight: 1,
    commentWeight: 7,
    offsetHours: 3,
    gravity: 1.4,
    /** Keeps brand-new ideas visible before their first vote. */
    baseEngagement: 1,
  },
  controversial: {
    minVotes: 8,
    confidenceVotes: 20,
  },
  top: {
    priorStrength: 25,
    priorWinRate: 0.5,
    /** Ideas with no votes have no verdict to rank. */
    minVotes: 1,
  },
} as const;

export type RankedSort = "trending" | "controversial" | "topW" | "topL";

export function totalVotes(idea: Pick<Doc<"ideas">, "wVotes" | "lVotes">) {
  return idea.wVotes + idea.lVotes;
}

export function winRate(idea: Pick<Doc<"ideas">, "wVotes" | "lVotes">) {
  const total = totalVotes(idea);
  if (total === 0) return null;
  return idea.wVotes / total;
}

export function trendingScore(idea: Doc<"ideas">, now = Date.now()) {
  const cfg = RANKING_CONFIG.trending;
  const engagement =
    cfg.baseEngagement +
    (idea.wVotes + idea.lVotes) * cfg.voteWeight +
    idea.commentCount * cfg.commentWeight;
  const ageHours = Math.max(0, (now - idea.lastActivityAt) / 3_600_000);
  return engagement / Math.pow(ageHours + cfg.offsetHours, cfg.gravity);
}

export function controversialScore(idea: Doc<"ideas">) {
  const cfg = RANKING_CONFIG.controversial;
  const total = totalVotes(idea);
  if (total < cfg.minVotes) return -1;
  const closeness = 1 - Math.abs((idea.wVotes / total) * 2 - 1);
  const sample = total / (total + cfg.confidenceVotes);
  return closeness * sample;
}

export function adjustedWinRate(idea: Doc<"ideas">) {
  const cfg = RANKING_CONFIG.top;
  const total = totalVotes(idea);
  return (
    (idea.wVotes + cfg.priorStrength * cfg.priorWinRate) /
    (total + cfg.priorStrength)
  );
}

function scoreFor(idea: Doc<"ideas">, sort: RankedSort) {
  switch (sort) {
    case "trending":
      return trendingScore(idea);
    case "controversial":
      return controversialScore(idea);
    case "topW":
      return adjustedWinRate(idea);
    case "topL":
      return 1 - adjustedWinRate(idea);
  }
}

function isEligible(idea: Doc<"ideas">, sort: RankedSort) {
  if (sort === "controversial") {
    return totalVotes(idea) >= RANKING_CONFIG.controversial.minVotes;
  }
  if (sort === "topW") {
    return idea.wVotes >= RANKING_CONFIG.top.minVotes;
  }
  if (sort === "topL") {
    return idea.lVotes >= RANKING_CONFIG.top.minVotes;
  }
  return true;
}

/** Stable-ish ordering: score desc, then newest, then id. */
export function rankIdeas(ideas: Doc<"ideas">[], sort: RankedSort) {
  return ideas
    .filter((idea) => isEligible(idea, sort))
    .map((idea) => ({ idea, score: scoreFor(idea, sort) }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.idea.lastActivityAt - a.idea.lastActivityAt ||
        (a.idea._id < b.idea._id ? 1 : -1),
    )
    .map((entry) => entry.idea);
}
