export interface FormatTestView {
  phase: 'new' | 'started'
  expectedCents: number
  /** False when none of the family's recipes looks like the tamales. */
  hasTamales: boolean
  /** Everything the test has to make, and how far it is. */
  runs: Array<{ key: string; status: 'waiting' | 'running' | 'done' | 'failed' }>
}
