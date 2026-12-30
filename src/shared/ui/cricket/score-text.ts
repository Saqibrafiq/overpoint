interface Score {
  runs: number;
  wickets: number;
  /** Two in a super over. */
  maxWickets?: number;
}

/** 177/6, or just 177 once everyone is out. */
export function scoreText({ runs, wickets, maxWickets = 10 }: Score) {
  return wickets < maxWickets ? `${String(runs)}/${String(wickets)}` : String(runs);
}
