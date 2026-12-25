/** One thing that was looked at in a made picture. */
export interface Check {
  name: string;
  ok: boolean;
  note?: string;
}
export interface Verdict {
  score: number;
  checks: Check[];
}
