export const pixelLimit = 32_000_000
export const rasterType = /^image\/(?:png|jpeg|gif|webp|bmp|avif)$/

export function checkSize(width: number, height: number) {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    width * height > pixelLimit
  )
    throw new Error('size')
}

// Read SOF dimensions before decoding. Skip EXIF/ICC and other variable-length segments.
function checkJpeg(view: DataView) {
  let offset = 2
  while (offset + 4 <= view.byteLength && view.getUint8(offset) === 0xff) {
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++
    if (offset + 3 > view.byteLength) break
    const marker = view.getUint8(offset++)
    const length = view.getUint16(offset)
    if (length < 2 || offset + length > view.byteLength || marker === 0xda) break
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker) && length >= 7) {
      checkSize(view.getUint16(offset + 5), view.getUint16(offset + 3))
      return
    }
    offset += length
  }
  throw new Error('source')
}

// Extensions and File.type are hints only. Reject non-raster data before giving it
// to the browser, and preflight common headers to catch oversized images early.
// createImageBitmap remains authoritative for decoding and oriented dimensions.
export function rasterMime(buffer: ArrayBuffer): string {
  const data = new DataView(buffer)
  const n = data.byteLength
  const ascii = (offset: number, length: number) =>
    String.fromCharCode(...new Uint8Array(buffer, offset, length))
  if (
    n >= 24 &&
    data.getUint32(0) === 0x89504e47 &&
    data.getUint32(4) === 0x0d0a1a0a &&
    ascii(12, 4) === 'IHDR'
  ) {
    checkSize(data.getUint32(16), data.getUint32(20))
    return 'image/png'
  }
  if (n >= 4 && data.getUint16(0) === 0xffd8 && data.getUint8(2) === 0xff) {
    checkJpeg(data)
    return 'image/jpeg'
  }
  if (n >= 10 && /^GIF8[79]a$/.test(ascii(0, 6))) {
    checkSize(data.getUint16(6, true), data.getUint16(8, true))
    return 'image/gif'
  }
  if (n >= 26 && ascii(0, 2) === 'BM') {
    if (data.getUint32(14, true) === 12) checkSize(data.getUint16(18, true), data.getUint16(20, true))
    else checkSize(data.getInt32(18, true), Math.abs(data.getInt32(22, true)))
    return 'image/bmp'
  }
  if (n >= 30 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    const codec = ascii(12, 4)
    if (codec === 'VP8X')
      checkSize((data.getUint32(24, true) & 0xffffff) + 1, (data.getUint32(26, true) >>> 8) + 1)
    else if (codec === 'VP8 ') checkSize(data.getUint16(26, true) & 0x3fff, data.getUint16(28, true) & 0x3fff)
    else if (codec === 'VP8L') {
      const size = data.getUint32(21, true)
      checkSize((size & 0x3fff) + 1, ((size >>> 14) & 0x3fff) + 1)
    } else throw new Error('source')
    return 'image/webp'
  }
  if (n >= 16 && ascii(4, 4) === 'ftyp') {
    const end = Math.min(data.getUint32(0), n, 1024)
    for (let i = 8; i + 4 <= end; i += 4) {
      if (i !== 12 && /^avi[fs]$/.test(ascii(i, 4))) return 'image/avif'
    }
  }
  throw new Error('source')
}
