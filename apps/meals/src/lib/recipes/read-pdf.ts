import { browser } from '$app/environment'
import { isSpacedOut, layoutPdfText, type PdfPage, type PdfPiece } from './pdf-layout'

export const MAX_PDF_MB = 25
export const MAX_PDF_PAGES = 20
/** The most a recipe's original can hold. */
const MAX_TEXT_CHARS = 100_000

/** A PDF we can't use, said in words for the person who picked it. */
export class PdfProblem extends Error {}

export interface PdfRecipe {
  title?: string
  text: string
  /** Pages that are pictures, so their words are missing. Counted from 1. */
  picturePages: number[]
}

type PdfJs = typeof import('pdfjs-dist')
type LoadPdfJs = () => Promise<{ pdfjs: PdfJs; port?: Worker }>

/**
 * The PDF reader is about 2 MB, so it is fetched only once someone picks a PDF. It runs on the
 * phone and never on the server: the file itself stays where it is.
 */
async function loadPdfJs(): ReturnType<LoadPdfJs> {
  if (!browser) throw new Error('PDFs are read in the browser')
  const [pdfjs, { default: PdfWorker }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker'),
  ])
  return { pdfjs, port: new PdfWorker() }
}

const megabytes = (bytes: number) => Math.round(bytes / (1024 * 1024))

export async function readPdf(file: Blob, load: LoadPdfJs = loadPdfJs): Promise<PdfRecipe> {
  if (file.size > MAX_PDF_MB * 1024 * 1024) {
    throw new PdfProblem(
      `This PDF is too big (${megabytes(file.size)} MB). Choose one under ${MAX_PDF_MB} MB.`,
    )
  }
  let data: Uint8Array
  try {
    data = new Uint8Array(await file.arrayBuffer())
  } catch {
    throw new PdfProblem("Your phone couldn't open this file. Download it first, then choose it again.")
  }
  // Some PDFs have a few stray characters before the mark that says what they are.
  if (!new TextDecoder('latin1').decode(data.subarray(0, 1024)).includes('%PDF-')) {
    throw new PdfProblem("This file isn't a PDF. Choose one that ends in .pdf.")
  }

  let loaded: Awaited<ReturnType<LoadPdfJs>>
  try {
    loaded = await load()
  } catch {
    throw new PdfProblem("The PDF reader didn't load. Check your connection and try again.")
  }
  const { pdfjs, port } = loaded
  // The library's own types leave the port out.
  const worker = port ? new pdfjs.PDFWorker({ port: port as unknown as null }) : undefined
  const task = pdfjs.getDocument({
    data,
    ...(worker ? { worker } : {}),
    disableFontFace: true,
    useSystemFonts: false,
    verbosity: 0,
  })
  try {
    return await readPages(pdfjs, await task.promise)
  } catch (err) {
    if (err instanceof PdfProblem) throw err
    if (err instanceof Error && err.name === 'PasswordException') {
      throw new PdfProblem(
        'This PDF is locked with a password. Save a copy without the password, then choose that one.',
      )
    }
    console.warn('[read-pdf] Could not read the PDF:', err)
    throw new PdfProblem("This PDF is damaged and can't be read. Download it again, then try once more.")
  } finally {
    await task.destroy().catch(() => {})
    worker?.destroy()
    port?.terminate()
  }
}

async function readPages(
  pdfjs: PdfJs,
  pdf: Awaited<ReturnType<PdfJs['getDocument']>['promise']>,
): Promise<PdfRecipe> {
  if (pdf.numPages > MAX_PDF_PAGES) {
    throw new PdfProblem(
      `This PDF has ${pdf.numPages} pages. Choose one with a single recipe, up to ${MAX_PDF_PAGES} pages.`,
    )
  }
  const pages: PdfPage[] = []
  const picturePages: number[] = []
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number)
    const view = page.getViewport({ scale: 1 })
    const { items } = await page.getTextContent()
    const pieces: PdfPiece[] = []
    for (const item of items) {
      if (!('str' in item)) continue
      const [, , c, d, x, y] = pdfjs.Util.transform(view.transform, item.transform)
      pieces.push({ text: item.str, x, y, width: item.width, size: Math.hypot(c, d) })
    }

    const hasWords = countLetters(pieces) >= 20
    let spelling: string | undefined
    if (!hasWords || pieces.some((piece) => isSpacedOut(piece.text))) {
      const { fnArray, argsArray } = await page.getOperatorList()
      const pictures: number[] = [
        pdfjs.OPS.paintImageXObject,
        pdfjs.OPS.paintInlineImageXObject,
        pdfjs.OPS.paintImageMaskXObject,
      ]
      if (!hasWords && fnArray.some((fn) => pictures.includes(fn))) picturePages.push(number)
      spelling = fnArray
        .flatMap((fn, i) => (fn === pdfjs.OPS.showText ? argsArray[i][0] : []))
        .map((glyph: { unicode?: string }) => glyph?.unicode ?? '')
        .join('')
    }
    pages.push({ pieces, height: view.height, spelling })
    page.cleanup()
  }

  if (countLetters(pages.flatMap((page) => page.pieces)) < 20) {
    throw new PdfProblem(
      'This PDF is a picture of a recipe, so it has no words to copy. Add it under Photo instead, from a screenshot or a photo of the page.',
    )
  }
  const { title, text } = layoutPdfText(pages)
  if (text.length > MAX_TEXT_CHARS) {
    throw new PdfProblem('This PDF is too long. Choose one with a single recipe.')
  }
  return { ...(title ? { title } : {}), text, picturePages }
}

/** Letters we can really read. Some PDFs hide theirs behind codes that mean nothing outside. */
function countLetters(pieces: readonly PdfPiece[]): number {
  const text = pieces.map((piece) => piece.text).join('')
  const letters = text.match(/\p{L}/gu)?.length ?? 0
  const unreadable = text.match(/[\p{Co}\p{Cc}\ufffd]/gu)?.length ?? 0
  return unreadable > letters ? 0 : letters
}
