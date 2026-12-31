/**
 * Writes small made-up PDFs for the tests, so no real recipe has to be kept here. Every word is
 * placed by hand, measured from the bottom left of a letter page, in the order it is listed: that
 * is how a real PDF can end up with its columns mixed.
 */
export interface PdfWord {
  text: string
  x: number
  y: number
  size?: number
  /** Extra room between the letters, as in l i k e  t h i s. */
  spread?: number
}

export type PdfSheet = PdfWord[] | 'picture'

const encode = (text: string) =>
  [...text]
    .map((letter) => {
      const code = letter.codePointAt(0)!
      if (/[\\()]/.test(letter)) return `\\${letter}`
      if (code > 255) throw new Error(`"${letter}" is not in the simple font of these PDFs`)
      return code > 126 ? `\\${code.toString(8).padStart(3, '0')}` : letter
    })
    .join('')

const PICTURE =
  'q 612 0 0 792 0 0 cm BI /W 1 /H 1 /CS /G /BPC 8 /F /AHx ID 80> EI Q'

export function makePdf(sheets: PdfSheet[]): Uint8Array<ArrayBuffer> {
  const objects: string[] = []
  const pageNumbers = sheets.map((_, index) => 4 + index * 2)
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>'
  objects[2] = `<< /Type /Pages /Count ${sheets.length} /Kids [${pageNumbers.map((n) => `${n} 0 R`).join(' ')}] >>`
  objects[3] =
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  sheets.forEach((sheet, index) => {
    const drawing =
      sheet === 'picture'
        ? PICTURE
        : sheet
            .map(
              ({ text, x, y, size = 11, spread = 0 }) =>
                `BT /F1 ${size} Tf ${spread} Tc ${x} ${y} Td (${encode(text)}) Tj ET`,
            )
            .join('\n')
    objects[pageNumbers[index]] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${pageNumbers[index] + 1} 0 R >>`
    objects[pageNumbers[index] + 1] =
      `<< /Length ${drawing.length} >>\nstream\n${drawing}\nendstream`
  })

  let file = '%PDF-1.4\n'
  const starts: number[] = []
  for (let n = 1; n < objects.length; n++) {
    starts.push(file.length)
    file += `${n} 0 obj\n${objects[n]}\nendobj\n`
  }
  const table = file.length
  file += `xref\n0 ${objects.length}\n0000000000 65535 f \n`
  file += starts.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')
  file += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`
  return Uint8Array.from(file, (letter) => letter.charCodeAt(0))
}

const column = (x: number, top: number, lines: string[], step = 22): PdfWord[] =>
  lines.map((text, index) => ({ text, x, y: top - index * step }))

/** A made-up pie with a filling and a dough side by side, notes, and a page number. */
export function twoColumnPie(): Uint8Array<ArrayBuffer> {
  return makePdf([
    [
      { text: 'SUNDAY DINNER', x: 60, y: 745, size: 9, spread: 2.2 },
      { text: 'Chicken Pot Pie', x: 60, y: 715, size: 26 },
      { text: 'Ingredients', x: 60, y: 670, size: 16 },
      { text: 'FILLING', x: 60, y: 640 },
      { text: '2 lb chicken thighs, cut into bite-size', x: 60, y: 620 },
      { text: 'pieces', x: 60, y: 606 },
      ...column(60, 584, ['1½ tbsp olive oil', '¾ tsp kosher salt']),
      { text: 'DOUGH', x: 330, y: 640 },
      ...column(330, 620, ['3 cups all-purpose flour', '1 cup cold butter', '¼ cup ice water']),
    ],
    [
      { text: 'Chicken Pot Pie', x: 60, y: 20, size: 9 },
      { text: 'Page 2 of 2', x: 500, y: 20, size: 9 },
      { text: 'Steps', x: 60, y: 740, size: 16 },
      ...column(60, 710, [
        '1. Brown the chicken in the olive oil for 8 minutes.',
        '2. Rub the butter into the flour, then stir in the water.',
        '3. Fill the dough and bake at 400°F for 45 minutes.',
      ]),
      { text: 'FOR TWO PIES', x: 60, y: 620 },
      { text: '6 cups all-purpose flour, 2 cups cold butter', x: 60, y: 604 },
    ],
  ])
}
