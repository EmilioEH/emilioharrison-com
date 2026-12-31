/**
 * Turns the words of a PDF page, which come with a position but no order that can be trusted, into
 * lines a person would read in the same order.
 *
 * Two things matter most for recipes. Ingredients are often printed in two columns, and mixing them
 * would put the filling into the dough. And amounts must arrive exactly as printed, because
 * everything after this step believes them.
 */

/** One piece of text. `y` is its baseline, measured from the top of the page. */
export interface PdfPiece {
  text: string
  x: number
  y: number
  width: number
  size: number
}

export interface PdfPage {
  pieces: PdfPiece[]
  height: number
  /** The page's letters with their real spaces, to repair headings printed l i k e  t h i s. */
  spelling?: string
}

interface Line extends PdfPiece {
  right: number
}

const BULLET = /^[•◦▪‣·●○■□☐✓✔*–-]\s/
const STEP_NUMBER = /^\d{1,2}(?:[.)]\s|\s+\p{Lu})/u
const NUMBER = String.raw`[~≈]?\s*[\d¼½¾⅓⅔⅛⅜⅝⅞][\d\s/.¼½¾⅓⅔⅛⅜⅝⅞⁄–-]*`
const STARTS_WITH_NUMBER = new RegExp(`^${NUMBER}`)
const TIME_OR_HEAT = new RegExp(`^${NUMBER}(?:°|degrees|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?)`, 'i')
/** A cell that holds an amount and nothing else, as in a table of amounts and ingredients. */
const ONLY_AMOUNT = new RegExp(
  `^${NUMBER}(?:cups?|c|tbsp|tablespoons?|tsp|teaspoons?|oz|ounces?|lbs?|pounds?|g|grams?|kg|ml|l|cans?|cloves?|large|medium|small|pinch)?\\.?$`,
  'i',
)
/** A page number, or the date a browser prints at the top. */
const EDGE_NOTE =
  /(?:^|\s)(?:page\s+\d+(?:\s*(?:of|\/)\s*\d+)?|\d+\s*(?:of|\/)\s*\d+)$|^\d{1,3}$|^\d{1,2}[/.]\d{1,2}[/.]\d{2,4},?\s+\d{1,2}:\d{2}/i

const sameRow = (a: PdfPiece, b: PdfPiece) =>
  Math.abs(a.y - b.y) < 0.5 * Math.max(a.size, b.size)

/** Joins the pieces that sit side by side. A wide gap starts a new line, even on the same row. */
function toLines(pieces: readonly PdfPiece[]): Line[] {
  const lines: Line[] = []
  let last: PdfPiece | undefined
  for (const piece of pieces) {
    const text = piece.text.replace(/\u00ad/g, '')
    if (!text.trim()) continue
    const line = lines.at(-1)
    const size = Math.max(piece.size, last?.size ?? 0)
    const gap = line ? piece.x - line.right : 0
    if (line && last && sameRow(last, piece) && gap > -0.5 * size && gap < 2 * size) {
      // A small raised "1/2" after a "1" would otherwise read as eleven halves.
      const isRaisedFraction =
        /\d$/.test(line.text) && /^\d/.test(text) && Math.abs(piece.size - last.size) > 0.1 * size
      const hasSpace = /\s$/.test(line.text) || /^\s/.test(text)
      line.text += (!hasSpace && (gap > 0.15 * size || isRaisedFraction) ? ' ' : '') + text
      line.right = Math.max(line.right, piece.x + piece.width)
      line.width = line.right - line.x
      line.size = Math.max(line.size, piece.size)
    } else {
      lines.push({ ...piece, text, right: piece.x + piece.width })
    }
    last = piece
  }
  return lines
}

/** "F A M I LY" becomes "FAMILY" again, with the spaces the page really has. */
function repairSpacing(text: string, spelling: string | undefined): string {
  const words = text.trim().split(/\s+/)
  if (!spelling || !isSpacedOut(text)) return text
  const wanted = words.join('')
  const at: number[] = []
  let squashed = ''
  for (let i = 0; i < spelling.length; i++) {
    if (/\s/.test(spelling[i])) continue
    squashed += spelling[i]
    at.push(i)
  }
  const start = squashed.indexOf(wanted)
  return start < 0 ? text : spelling.slice(at[start], at[start + wanted.length - 1] + 1)
}

/** True for a heading whose letters stand so far apart that they read as separate words. */
export function isSpacedOut(text: string): boolean {
  const words = text.trim().split(/\s+/)
  const short = words.filter((word) => /^\p{Lu}{1,2}$/u.test(word)).length
  return words.length >= 4 && short / words.length > 0.5
}

/** Fractions drawn from separate small numbers, such as "11⁄2", mean one and a half. */
function plainFractions(text: string): string {
  return text.replace(/(\d+)⁄(\d+)/g, (_, top: string, bottom: string) =>
    top.length > 1 && Number(top) >= Number(bottom)
      ? `${top.slice(0, -1)} ${top.slice(-1)}/${bottom}`
      : `${top}/${bottom}`,
  )
}

/** Page numbers, and whatever the printer put on the same line at the edge of the paper. */
function withoutPageNumbers(lines: Line[], height: number): Line[] {
  const inMargin = (line: Line) => line.y < height * 0.07 || line.y > height * 0.93
  const notes = lines.filter((line) => inMargin(line) && EDGE_NOTE.test(line.text.trim()))
  return lines.filter(
    (line) => !inMargin(line) || !notes.some((note) => sameRow(note, line)),
  )
}

const isAmountCell = (text: string) => ONLY_AMOUNT.test(text.trim())

/**
 * Most PDFs already hold one column after the other. Some go across the page instead, one row at a
 * time, so the columns have to be pulled apart. A row such as "2 cups … flour" is a table, not two
 * columns, and stays together.
 */
function inReadingOrder(lines: Line[]): Line[] {
  const rows: Line[][] = []
  for (const line of lines) {
    const row = rows.at(-1)
    const last = row?.at(-1)
    if (row && last && sameRow(last, line) && line.x > last.right) row.push(line)
    else rows.push([line])
  }
  const joined = rows.map((row) => {
    const out: Line[] = []
    for (const line of row) {
      const before = out.at(-1)
      if (before && (isAmountCell(before.text) || isAmountCell(line.text))) {
        before.text = `${before.text.trimEnd()} ${line.text.trimStart()}`
        before.right = line.right
        before.width = before.right - before.x
      } else out.push({ ...line })
    }
    return out
  })
  return splitColumns(joined).flat()
}

function splitColumns(rows: Line[][]): Line[][] {
  const start = rows.findIndex((row) => row.length > 1)
  if (start < 0) return rows

  // Widen the block of rows for as long as one empty strip runs down between the two sides.
  let from = rows[start][0].right
  let to = rows[start][1].x
  let end = start
  let split = 0
  for (; end < rows.length; end++) {
    const row = rows[end]
    const left = row.filter((line) => line.right <= to - 1)
    const right = row.filter((line) => line.x >= from + 1)
    if (left.length + right.length !== row.length || (left.length && right[0] === left[0])) break
    const nextFrom = Math.max(from, ...left.map((line) => line.right))
    const nextTo = Math.min(to, ...right.map((line) => line.x))
    if (nextTo - nextFrom < row[0].size) break
    from = nextFrom
    to = nextTo
    if (left.length && right.length) split++
  }
  if (split < 2) {
    return [...rows.slice(0, start + 1), ...splitColumns(rows.slice(start + 1))]
  }
  const block = rows.slice(start, end)
  const side = (keep: (line: Line) => boolean) =>
    splitColumns(block.map((row) => row.filter(keep)).filter((row) => row.length > 0))
  return [
    ...rows.slice(0, start),
    ...side((line) => line.right <= from),
    ...side((line) => line.x >= to),
    ...splitColumns(rows.slice(end)),
  ]
}

const isCapitals = (text: string) => /\p{Lu}{3}/u.test(text) && !/\p{Ll}/u.test(text)

const isBelow = (above: Line, line: Line) =>
  line.y > above.y &&
  line.y - above.y <= 3 * Math.max(above.size, line.size) &&
  Math.abs(line.x - above.x) <= 3 * above.size

/** Printed as close together as the lines of one paragraph, or of a list with no air in it. */
const isTight = (above: Line, line: Line) =>
  isBelow(above, line) &&
  line.y - above.y <= 1.8 * Math.max(above.size, line.size) &&
  Math.abs(above.size - line.size) <= 0.1 * line.size

/** How far right the lines around this one reach, which is where their column ends. */
function columnEnd(lines: readonly Line[], index: number): number {
  let end = lines[index].right
  for (let i = index; i > 0 && isTight(lines[i - 1], lines[i]); i--) {
    end = Math.max(end, lines[i - 1].right)
  }
  for (let i = index; i + 1 < lines.length && isTight(lines[i], lines[i + 1]); i++) {
    end = Math.max(end, lines[i + 1].right)
  }
  return end
}

/** True when the line above only ended because the next word didn't fit. */
function isWrapped(lines: readonly Line[], index: number): boolean {
  const above = lines[index - 1]
  const line = lines[index]
  const text = line.text.trim()
  if (!isTight(above, line)) return false
  if (isCapitals(above.text) !== isCapitals(text)) return false
  if (BULLET.test(text) || STEP_NUMBER.test(text)) return false
  // "2 eggs" is the next ingredient, "20 minutes" the end of a sentence.
  if (STARTS_WITH_NUMBER.test(text) && !TIME_OR_HEAT.test(text)) return false
  const firstWord = (text.split(/\s/)[0].length / text.length) * line.width
  // Half a letter of slack, because the width of the first word is an estimate.
  return above.right + 0.75 * line.size + firstWord > columnEnd(lines, index)
}

function toText(lines: readonly Line[], bodySize: number): string {
  let out = ''
  lines.forEach((line, index) => {
    const text = plainFractions(line.text).replace(/\s+/g, ' ').trim()
    const above = lines[index - 1]
    if (!above) out = text
    else if (isWrapped(lines, index)) out += (/\p{L}-$/u.test(out) ? '' : ' ') + text
    else {
      const isHeading = isCapitals(text) || line.size > 1.15 * bodySize
      const isNewPart = !isBelow(above, line) || line.y - above.y > 2.6 * line.size
      out += (isHeading || isNewPart ? '\n\n' : '\n') + text
    }
  })
  return out
}

/** The size most of the letters are printed in. */
function commonSize(lines: readonly Line[]): number {
  const letters = new Map<number, number>()
  for (const line of lines) {
    const size = Math.round(line.size)
    letters.set(size, (letters.get(size) ?? 0) + line.text.length)
  }
  return [...letters].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
}

/** The name is what the first page prints largest. Nothing stands out: no name. */
function findTitle(lines: readonly Line[], bodySize: number): string | undefined {
  const named = lines.filter((line) => /\p{L}{3}/u.test(line.text))
  const largest = Math.max(0, ...named.map((line) => line.size))
  if (largest < 1.25 * bodySize) return undefined
  const first = named.findIndex((line) => line.size > 0.95 * largest)
  const words = [named[first]]
  for (const line of named.slice(first + 1)) {
    if (line.size <= 0.95 * largest || line.y - words.at(-1)!.y > 1.8 * largest) break
    words.push(line)
  }
  return words
    .map((line) => line.text.trim())
    .join(' ')
    .replace(/\s+/g, ' ')
    .slice(0, 300)
}

export function layoutPdfText(pages: readonly PdfPage[]): { title?: string; text: string } {
  const all = pages.map((page) =>
    inReadingOrder(
      withoutPageNumbers(
        toLines(page.pieces).map((line) => ({
          ...line,
          text: repairSpacing(line.text, page.spelling),
        })),
        page.height,
      ),
    ),
  )
  const bodySize = commonSize(all.flat())
  const title = findTitle(all[0] ?? [], bodySize)
  return {
    ...(title ? { title } : {}),
    text: all
      .map((lines) => toText(lines, bodySize))
      .filter(Boolean)
      .join('\n\n'),
  }
}
