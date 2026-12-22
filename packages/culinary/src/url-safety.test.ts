import { describe, expect, it } from 'vitest'
import { assertSafeExternalUrl } from './url-safety'

describe('assertSafeExternalUrl', () => {
  it.each([
    'http://localhost:8788',
    'http://localhost./',
    'http://LOCALHOST./path',
    'http://printer.local./',
    'http://service.internal./',
    'http://metadata.google.internal./computeMetadata/v1/',
    'http://127.0.0.1/secret',
    'http://10.0.0.5',
    'http://172.16.0.1',
    'http://192.168.1.1',
    'http://169.254.169.254/latest/meta-data',
    'http://0.0.0.0/',
    'http://[::]/',
    'http://[0:0:0:0:0:0:0:0]/',
    'http://[::1]/',
    'http://[0:0:0:0:0:0:0:1]/',
    'http://[::ffff:169.254.169.254]/',
    'http://[::ffff:a9fe:a9fe]/',
    'http://[::ffff:127.0.0.1]/',
    'http://[::ffff:10.0.0.1]/',
    'http://[::ffff:172.16.5.4]/',
    'http://[::ffff:192.168.0.1]/',
    'http://[::ffff:0.0.0.0]/',
    'http://[0:0:0:0:0:ffff:a9fe:a9fe]/',
    'http://[fe80::1]/',
    'http://[febf::1]/',
    'http://[fc00::1]/',
    'http://[fd12:3456::1]/',
    'file:///etc/passwd',
    'ftp://example.com/file',
  ])('rejects unsafe URL %s', (badUrl) => {
    expect(() => assertSafeExternalUrl(badUrl)).toThrow()
  })

  it.each([
    'https://example.com/recipe',
    'http://www.seriouseats.com/pasta',
    'https://[2606:2800:220:1:248:1893:25c8:1946]/recipe',
    'https://[::ffff:93.184.216.34]/recipe',
  ])('allows safe public URL %s', (goodUrl) => {
    expect(() => assertSafeExternalUrl(goodUrl)).not.toThrow()
  })

  it('throws Invalid URL for malformed input', () => {
    expect(() => assertSafeExternalUrl('not-a-url')).toThrow('Invalid URL')
  })
})
