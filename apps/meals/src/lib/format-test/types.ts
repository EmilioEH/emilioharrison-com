export interface FormatTestView {
  phase: 'new' | 'started'
  expectedCents: number
  /** False until the server has the keys of both companies. */
  isReady: boolean
  /** Everything the test has to make, and how far it is. */
  runs: Array<{ key: string; status: 'waiting' | 'running' | 'done' | 'failed' }>
}
