export interface FormatTestView {
  phase: 'new' | 'started'
  expectedCents: number
  /** Everything the test has to make, and how far it is. */
  runs: Array<{ key: string; status: 'waiting' | 'running' | 'done' | 'failed' }>
}
