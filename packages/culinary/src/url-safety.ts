/**
 * SSRF hardening for the AI import pipeline: `resolveInput`/`processImageInput` (ai-parser.ts)
 * take a `url`/`image` straight from the request body and fetch it server-side — both to read
 * page content and to re-fetch a photo. Without a check here, a crafted request could point
 * that fetch at an internal service or the cloud metadata endpoint. Cloudflare Workers already
 * restrict egress to private IP space at the platform level, but this is cheap, explicit
 * insurance rather than relying solely on that.
 *
 * This does NOT protect against DNS rebinding (resolving a public hostname to a private IP only
 * at fetch time) — that would need to pin the resolved IP, which isn't practical without a DNS
 * API in the Workers runtime. It does reject the common, cheap cases: literal private/loopback/
 * link-local IPs, `localhost`, and other non-routable hostnames.
 */

const BLOCKED_HOSTNAMES = new Set(['localhost', 'metadata.google.internal'])

function isPrivateOrLinkLocalIpv4(hostname: string): boolean {
  const match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!match) return false

  const octets = match.slice(1).map(Number)
  if (octets.some((n) => n > 255)) return false
  const [a, b] = octets

  if (a === 10) return true // 10.0.0.0/8
  if (a === 172 && b >= 16 && b <= 31) return true // 172.16.0.0/12
  if (a === 192 && b === 168) return true // 192.168.0.0/16
  if (a === 127) return true // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true // 169.254.0.0/16 link-local (incl. cloud metadata)
  if (a === 0) return true // 0.0.0.0/8
  return false
}

function expandIpv6(host: string): number[] | null {
  const halves = host.split('::')
  if (halves.length > 2) return null

  const parseGroups = (part: string): number[] | null => {
    if (!part) return []
    const tokens = part.split(':')
    const out: number[] = []
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]
      if (token.includes('.')) {
        if (i !== tokens.length - 1) return null
        const octets = token.split('.').map(Number)
        if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
          return null
        }
        out.push((octets[0] << 8) | octets[1], (octets[2] << 8) | octets[3])
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(token)) return null
        out.push(parseInt(token, 16))
      }
    }
    return out
  }

  const head = parseGroups(halves[0])
  if (!head) return null
  if (halves.length === 1) {
    return head.length === 8 ? head : null
  }

  const tail = parseGroups(halves[1])
  if (!tail) return null
  const missing = 8 - head.length - tail.length
  if (missing < 1) return null
  return [...head, ...Array<number>(missing).fill(0), ...tail]
}

function isPrivateOrLinkLocalIpv6(hostname: string): boolean {
  // Bracketed literals (as they appear in a parsed URL's `hostname`) come through with the
  // brackets stripped by the URL parser, but strip defensively in case of direct callers.
  const host = hostname.replace(/(^\[)|(\]$)/g, '').toLowerCase()
  const groups = expandIpv6(host)
  if (!groups) return false

  const firstFiveZero =
    groups[0] === 0 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0 && groups[4] === 0

  if (firstFiveZero && groups[5] === 0 && groups[6] === 0) {
    return groups[7] === 0 || groups[7] === 1 // :: (unspecified) or ::1 (loopback)
  }

  // IPv4-mapped (::ffff:0:0/96) and legacy IPv4-compatible (::0:0/96) addresses
  if (firstFiveZero && (groups[5] === 0xffff || groups[5] === 0)) {
    const ipv4 = `${groups[6] >> 8}.${groups[6] & 0xff}.${groups[7] >> 8}.${groups[7] & 0xff}`
    return isPrivateOrLinkLocalIpv4(ipv4)
  }

  if ((groups[0] & 0xffc0) === 0xfe80) return true // fe80::/10 link-local
  if ((groups[0] & 0xfe00) === 0xfc00) return true // fc00::/7 unique local
  return false
}

/**
 * Throws if `rawUrl` isn't safe for the server to fetch on the caller's behalf: non-http(s)
 * schemes, and hostnames that are localhost, `.local`/`.internal`, or a private/loopback/
 * link-local/unspecified IP literal (including trailing-dot hostnames and IPv4-mapped IPv6).
 */
export function assertSafeExternalUrl(rawUrl: string): void {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new Error('Invalid URL')
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('This URL cannot be fetched')
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, '')
  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('This URL cannot be fetched')
  }

  if (isPrivateOrLinkLocalIpv4(hostname) || isPrivateOrLinkLocalIpv6(hostname)) {
    throw new Error('This URL cannot be fetched')
  }
}
