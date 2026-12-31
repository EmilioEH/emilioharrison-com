/** Puts files into one .zip, as they are: photos don't get smaller by zipping. */

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let bit = 0; bit < 8; bit++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c
})

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

export interface ZipFile {
  name: string
  bytes: Uint8Array
}

/** What a zip adds to each file, a little more than it really is. */
export const ZIP_OVERHEAD = 400

export function makeZip(files: readonly ZipFile[], date = new Date()): Blob {
  const encoder = new TextEncoder()
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1)
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  const parts: Uint8Array[] = []
  const directory: Uint8Array[] = []
  let offset = 0

  for (const { name, bytes } of files) {
    const encoded = encoder.encode(name)
    const crc = crc32(bytes)
    // The fields that a file's own header and its line in the directory have in common.
    const shared = (view: DataView, at: number) => {
      view.setUint16(at, 20, true)
      view.setUint16(at + 2, 0x0800, true) // Names are UTF-8.
      view.setUint16(at + 6, time, true)
      view.setUint16(at + 8, day, true)
      view.setUint32(at + 10, crc, true)
      view.setUint32(at + 14, bytes.length, true)
      view.setUint32(at + 18, bytes.length, true)
      view.setUint16(at + 22, encoded.length, true)
    }
    const local = new Uint8Array(30 + encoded.length)
    const localView = new DataView(local.buffer)
    localView.setUint32(0, 0x04034b50, true)
    shared(localView, 4)
    local.set(encoded, 30)

    const entry = new Uint8Array(46 + encoded.length)
    const entryView = new DataView(entry.buffer)
    entryView.setUint32(0, 0x02014b50, true)
    entryView.setUint16(4, 20, true)
    shared(entryView, 6)
    entryView.setUint32(42, offset, true)
    entry.set(encoded, 46)

    parts.push(local, bytes)
    directory.push(entry)
    offset += local.length + bytes.length
  }

  const end = new Uint8Array(22)
  const endView = new DataView(end.buffer)
  endView.setUint32(0, 0x06054b50, true)
  endView.setUint16(8, files.length, true)
  endView.setUint16(10, files.length, true)
  endView.setUint32(12, directory.reduce((sum, entry) => sum + entry.length, 0), true)
  endView.setUint32(16, offset, true)
  return new Blob([...parts, ...directory, end] as BlobPart[], { type: 'application/zip' })
}
