import { load, type CheerioAPI } from 'cheerio'
import {
  assertSafeExternalUrl,
  classifyAisle,
  formatQuantity,
  parseIngredientLine,
  unitLabel,
  type IngredientItem,
} from '@emilio/culinary'
import { sniffImageType, type SniffedImage } from './image-sniff'

const MAX_HTML_REDIRECTS = 5
const MAX_IMAGE_REDIRECTS = 3
const HTML_TIMEOUT_MS = 10_000
const IMAGE_TIMEOUT_MS = 5_000
const MAX_HTML_BYTES = 2 * 1024 * 1024
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const ALLOWED_HTML_CONTENT_TYPE_RE = /^(text\/html|application\/xhtml\+xml|text\/xml|application\/xml)$/i

function isAllowedHtmlContentType(rawHeader: string | null): boolean {
  if (!rawHeader) return true
  const mime = rawHeader.split(';')[0]?.trim().toLowerCase() ?? ''
  if (!mime) return true
  return ALLOWED_HTML_CONTENT_TYPE_RE.test(mime)
}

async function readBodyWithLimit(response: Response, maxBytes: number): Promise<Uint8Array> {
  const rawLength = response.headers.get('content-length')
  if (rawLength) {
    const declared = Number(rawLength)
    if (Number.isFinite(declared) && declared > maxBytes) {
      void response.body?.cancel().catch(() => {})
      throw new Error(`Response body too large (max ${maxBytes} bytes)`)
    }
  }

  if (!response.body) {
    const buffer = await response.arrayBuffer()
    if (buffer.byteLength > maxBytes) {
      throw new Error(`Response body too large (max ${maxBytes} bytes)`)
    }
    return new Uint8Array(buffer)
  }

  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value || value.byteLength === 0) continue

      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel().catch(() => {})
        throw new Error(`Response body too large (max ${maxBytes} bytes)`)
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }

  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  return merged
}

export interface ImportedRecipe {
  title: string
  sourceUrl: string
  sourceLabel: string
  sourceText: string
  prepTime?: number
  cookTime?: number
  servings?: number
  ingredients: IngredientItem[]
  steps: string[]
  imageUrl?: string
  thumbUrl?: string
}

export interface ImportRecipeOptions {
  url: string
  fetchImpl?: typeof fetch
  uploadImage?: (
    bytes: Uint8Array,
    sniffed: SniffedImage,
  ) => Promise<{ url: string; thumbUrl?: string }>
}

function isRedirectStatus(status: number): boolean {
  return status === 301 || status === 302 || status === 303 || status === 307 || status === 308
}

async function fetchSafeWithRedirects(
  rawUrl: string,
  options: {
    fetchImpl: typeof fetch
    maxRedirects: number
    timeoutMs: number
    headers?: Record<string, string>
  },
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = rawUrl
  for (let hop = 0; hop <= options.maxRedirects; hop++) {
    assertSafeExternalUrl(currentUrl)

    const rawFetch = options.fetchImpl
    const response = await rawFetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      headers: options.headers,
      signal: AbortSignal.timeout(options.timeoutMs),
    })

    if (isRedirectStatus(response.status)) {
      void response.body?.cancel().catch(() => {})
      const location = response.headers.get('location')
      if (!location || hop === options.maxRedirects) {
        throw new Error('Too many redirects or missing redirect target')
      }
      currentUrl = new URL(location, currentUrl).href
      continue
    }

    if (response.url) {
      try {
        assertSafeExternalUrl(response.url)
      } catch (err) {
        void response.body?.cancel().catch(() => {})
        throw err
      }
    }

    return { response, finalUrl: response.url || currentUrl }
  }

  throw new Error('Too many redirects')
}

function cleanText(raw: string): string {
  const text = load(`<div>${raw}</div>`).text()
  return text.replace(/\s+/g, ' ').trim()
}

function getSourceLabel(url: string, candidate?: string): string {
  const cleaned = candidate?.trim()
  if (cleaned) return cleaned
  try {
    return new URL(url).hostname.replace(/^www\./i, '')
  } catch {
    return ''
  }
}

function parseIsoDurationMinutes(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined
  const match = value
    .trim()
    .toUpperCase()
    .match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/)
  if (!match) return undefined

  const days = Number(match[1] ?? 0)
  const hours = Number(match[2] ?? 0)
  const minutes = Number(match[3] ?? 0)
  const seconds = Number(match[4] ?? 0)
  const total = days * 24 * 60 + hours * 60 + minutes + (seconds >= 30 ? 1 : 0)
  return total > 0 ? total : undefined
}

function parseServings(value: unknown): number | undefined {
  const candidates = Array.isArray(value) ? value : [value]
  for (const item of candidates) {
    if (typeof item === 'number' && Number.isFinite(item) && item > 0) {
      return Math.round(item)
    }
    if (typeof item === 'string') {
      const match = item.match(/(\d+(?:\.\d+)?)/)
      if (match) {
        const parsed = Number(match[1])
        if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed)
      }
    }
  }
  return undefined
}

function isRecipeNode(node: unknown): node is Record<string, unknown> {
  if (!node || typeof node !== 'object' || !('@type' in node)) return false
  const rawType = (node as { '@type': unknown })['@type']
  const types = Array.isArray(rawType) ? rawType : [rawType]
  return types.some(
    (entry) =>
      typeof entry === 'string' &&
      (entry === 'Recipe' || entry.endsWith('/Recipe') || entry.toLowerCase() === 'recipe'),
  )
}

function findRecipeJsonLd($: CheerioAPI): Record<string, unknown> | null {
  const queue: unknown[] = []
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).html()
    if (!raw) return
    try {
      queue.push(JSON.parse(raw))
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  })

  while (queue.length > 0) {
    const item = queue.shift()
    if (Array.isArray(item)) {
      queue.push(...item)
      continue
    }
    if (!item || typeof item !== 'object') continue
    if (isRecipeNode(item)) return item
    const graph = (item as Record<string, unknown>)['@graph']
    if (Array.isArray(graph)) {
      queue.push(...graph)
    }
  }

  return null
}

function extractImageUrlFromJsonLd(imageData: unknown, baseUrl: string): string | undefined {
  const normalize = (candidate: string): string | undefined => {
    try {
      return new URL(candidate.trim(), baseUrl).href
    } catch {
      return undefined
    }
  }

  if (typeof imageData === 'string') return normalize(imageData)
  if (Array.isArray(imageData)) {
    for (const entry of imageData) {
      const found = extractImageUrlFromJsonLd(entry, baseUrl)
      if (found) return found
    }
    return undefined
  }
  if (imageData && typeof imageData === 'object' && 'url' in imageData) {
    const rawUrl = (imageData as { url?: unknown }).url
    if (typeof rawUrl === 'string') return normalize(rawUrl)
  }
  return undefined
}

function extractMetaImage($: CheerioAPI, baseUrl: string): string | undefined {
  const raw =
    $('meta[property="og:image"]').attr('content') ||
    $('meta[name="twitter:image"]').attr('content')
  if (!raw?.trim()) return undefined
  try {
    return new URL(raw.trim(), baseUrl).href
  } catch {
    return undefined
  }
}

interface FlattenedInstructions {
  steps: string[]
  sourceLines: string[]
}

function flattenInstructions(raw: unknown): FlattenedInstructions {
  const steps: string[] = []
  const sourceLines: string[] = []

  const visit = (node: unknown) => {
    if (!node) return
    if (typeof node === 'string') {
      const text = cleanText(node)
      if (text) {
        steps.push(text)
        sourceLines.push(`${steps.length}. ${text}`)
      }
      return
    }
    if (Array.isArray(node)) {
      for (const entry of node) visit(entry)
      return
    }
    if (typeof node !== 'object') return

    const obj = node as Record<string, unknown>
    const typeVal = obj['@type']
    const isSection =
      typeVal === 'HowToSection' || (Array.isArray(typeVal) && typeVal.includes('HowToSection'))

    if (isSection) {
      const sectionName = typeof obj.name === 'string' ? cleanText(obj.name) : ''
      if (sectionName) {
        sourceLines.push(sectionName)
      }
      visit(obj.itemListElement)
      return
    }

    const stepTextRaw =
      typeof obj.text === 'string'
        ? obj.text
        : typeof obj.name === 'string'
          ? obj.name
          : ''
    const stepText = cleanText(stepTextRaw)
    if (stepText) {
      steps.push(stepText)
      sourceLines.push(`${steps.length}. ${stepText}`)
    }
  }

  visit(raw)
  return { steps, sourceLines }
}

function buildSourceTextFromJsonLd(parts: {
  title: string
  description?: string
  prepTime?: number
  cookTime?: number
  servings?: number
  rawIngredients: string[]
  instructionLines: string[]
}): string {
  const lines: string[] = [parts.title]
  if (parts.description) {
    lines.push('', parts.description)
  }

  const meta: string[] = []
  if (parts.prepTime) meta.push(`Prep: ${parts.prepTime} min`)
  if (parts.cookTime) meta.push(`Cook: ${parts.cookTime} min`)
  if (parts.servings) meta.push(`Servings: ${parts.servings}`)
  if (meta.length > 0) {
    lines.push('', meta.join(' | '))
  }

  if (parts.rawIngredients.length > 0) {
    lines.push('', 'Ingredients:')
    for (const ing of parts.rawIngredients) {
      lines.push(`- ${ing}`)
    }
  }

  if (parts.instructionLines.length > 0) {
    lines.push('', 'Instructions:')
    for (const line of parts.instructionLines) {
      lines.push(line)
    }
  }

  return lines.join('\n').trim()
}

function extractReadableFallback($: CheerioAPI, finalUrl: string): Omit<ImportedRecipe, 'imageUrl' | 'thumbUrl'> & {
  imageCandidateUrl?: string
} {
  const imageCandidateUrl = extractMetaImage($, finalUrl)
  const ogSiteName = $('meta[property="og:site_name"]').attr('content')
  const titleCandidate =
    $('meta[property="og:title"]').attr('content')?.trim() ||
    $('h1').first().text().trim() ||
    $('title').text().trim() ||
    'Untitled Recipe'

  $('script, style, noscript, iframe, svg, nav, footer, header, aside, form, [aria-hidden="true"]').remove()

  const root = $('article').first().length
    ? $('article').first()
    : $('main').first().length
      ? $('main').first()
      : $('body')

  const blocks: string[] = []
  root.find('h1, h2, h3, h4, p, li').each((_, el) => {
    const text = $(el).text().replace(/\s+/g, ' ').trim()
    if (text) blocks.push(text)
  })

  const sourceText = (
    blocks.length > 0
      ? blocks.join('\n')
      : root.text().replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim()
  ).trim()

  return {
    title: titleCandidate,
    sourceUrl: finalUrl,
    sourceLabel: getSourceLabel(finalUrl, ogSiteName),
    sourceText,
    ingredients: [],
    steps: [],
    imageCandidateUrl,
  }
}

/** A picture from an outside address, or null when it can't be had. */
export async function fetchSafeImage(url: string, fetchImpl: typeof fetch = (...args) => fetch(...args)): Promise<Uint8Array | null> {
  try {
    const { response } = await fetchSafeWithRedirects(url, {
      fetchImpl,
      maxRedirects: MAX_IMAGE_REDIRECTS,
      timeoutMs: IMAGE_TIMEOUT_MS,
      headers: { Accept: 'image/*,*/*;q=0.8' },
    })
    if (response.ok) return await readBodyWithLimit(response, MAX_IMAGE_BYTES)
    void response.body?.cancel().catch(() => {})
  } catch {
    // The same as a picture that is gone.
  }
  return null
}

async function tryRehostImage(
  candidateUrl: string | undefined,
  fetchImpl: typeof fetch,
  uploadImage: ImportRecipeOptions['uploadImage'],
): Promise<{ imageUrl?: string; thumbUrl?: string }> {
  if (!candidateUrl || !uploadImage) return {}

  try {
    const { response } = await fetchSafeWithRedirects(candidateUrl, {
      fetchImpl,
      maxRedirects: MAX_IMAGE_REDIRECTS,
      timeoutMs: IMAGE_TIMEOUT_MS,
      headers: {
        Accept: 'image/*,*/*;q=0.8',
      },
    })

    if (!response.ok) {
      void response.body?.cancel().catch(() => {})
      return {}
    }

    const bytes = await readBodyWithLimit(response, MAX_IMAGE_BYTES)
    if (bytes.byteLength === 0) return {}

    const sniffed = sniffImageType(bytes.subarray(0, 16))
    if (!sniffed) return {}

    const uploaded = await uploadImage(bytes, sniffed)
    return {
      imageUrl: uploaded.url,
      ...(uploaded.thumbUrl ? { thumbUrl: uploaded.thumbUrl } : {}),
    }
  } catch {
    // Non-blocking: image re-host failures never fail the recipe import
    return {}
  }
}

export async function importRecipeFromUrl(options: ImportRecipeOptions): Promise<ImportedRecipe> {
  const rawFetch = options.fetchImpl ?? fetch
  const fetchImpl: typeof fetch = (input, init) => rawFetch(input, init)
  const trimmedUrl = options.url.trim()
  assertSafeExternalUrl(trimmedUrl)

  const { response, finalUrl } = await fetchSafeWithRedirects(trimmedUrl, {
    fetchImpl,
    maxRedirects: MAX_HTML_REDIRECTS,
    timeoutMs: HTML_TIMEOUT_MS,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (compatible; FamilyMealsBot/1.0; +https://emilioharrison.com/protected/meals)',
      Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
    },
  })

  if (!response.ok) {
    void response.body?.cancel().catch(() => {})
    throw new Error(`Failed to fetch recipe URL (HTTP ${response.status})`)
  }

  const contentType = response.headers.get('content-type')
  if (!isAllowedHtmlContentType(contentType)) {
    void response.body?.cancel().catch(() => {})
    throw new Error(`Unsupported content type (${contentType})`)
  }

  const htmlBytes = await readBodyWithLimit(response, MAX_HTML_BYTES)
  const html = new TextDecoder('utf-8', { fatal: false }).decode(htmlBytes)
  const $ = load(html)
  const recipeNode = findRecipeJsonLd($)

  if (!recipeNode) {
    const fallback = extractReadableFallback($, finalUrl)
    const rehosted = await tryRehostImage(fallback.imageCandidateUrl, fetchImpl, options.uploadImage)
    return {
      title: fallback.title,
      sourceUrl: fallback.sourceUrl,
      sourceLabel: fallback.sourceLabel,
      sourceText: fallback.sourceText,
      ingredients: [],
      steps: [],
      imageUrl: rehosted.imageUrl,
      thumbUrl: rehosted.thumbUrl,
    }
  }

  const title =
    typeof recipeNode.name === 'string' && recipeNode.name.trim()
      ? cleanText(recipeNode.name)
      : $('meta[property="og:title"]').attr('content')?.trim() || 'Untitled Recipe'
  const description =
    typeof recipeNode.description === 'string' && recipeNode.description.trim()
      ? cleanText(recipeNode.description)
      : undefined
  const prepTime = parseIsoDurationMinutes(recipeNode.prepTime)
  let cookTime = parseIsoDurationMinutes(recipeNode.cookTime)
  const totalTime = parseIsoDurationMinutes(recipeNode.totalTime)
  if (cookTime === undefined && totalTime !== undefined && prepTime !== undefined && totalTime > prepTime) {
    cookTime = totalTime - prepTime
  }
  const servings = parseServings(recipeNode.recipeYield)

  const publisher = recipeNode.publisher
  const publisherName =
    publisher && typeof publisher === 'object' && 'name' in publisher && typeof publisher.name === 'string'
      ? cleanText(publisher.name)
      : $('meta[property="og:site_name"]').attr('content')

  const rawIngredients = Array.isArray(recipeNode.recipeIngredient)
    ? recipeNode.recipeIngredient
        .filter((entry): entry is string => typeof entry === 'string')
        .map(cleanText)
        .filter(Boolean)
    : []

  const ingredients: IngredientItem[] = rawIngredients.map((line) => {
    const parsed = parseIngredientLine(line)
    const amount =
      parsed.quantity !== undefined
        ? [formatQuantity(parsed.quantity), parsed.unit ? unitLabel(parsed.unit, parsed.quantity) : '']
            .filter(Boolean)
            .join(' ')
        : ''
    return {
      ...parsed,
      amount,
      original: line,
      aisle: classifyAisle(parsed.name || line),
    }
  })

  const { steps, sourceLines: instructionLines } = flattenInstructions(recipeNode.recipeInstructions)
  const sourceText = buildSourceTextFromJsonLd({
    title,
    description,
    prepTime,
    cookTime,
    servings,
    rawIngredients,
    instructionLines,
  })

  const imageCandidateUrl =
    extractImageUrlFromJsonLd(recipeNode.image, finalUrl) ?? extractMetaImage($, finalUrl)
  const rehosted = await tryRehostImage(imageCandidateUrl, fetchImpl, options.uploadImage)

  return {
    title,
    sourceUrl: finalUrl,
    sourceLabel: getSourceLabel(finalUrl, publisherName),
    sourceText,
    ...(prepTime !== undefined ? { prepTime } : {}),
    ...(cookTime !== undefined ? { cookTime } : {}),
    ...(servings !== undefined ? { servings } : {}),
    ingredients,
    steps,
    imageUrl: rehosted.imageUrl,
    thumbUrl: rehosted.thumbUrl,
  }
}
