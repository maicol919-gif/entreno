import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ANIMATED_GUIDES } from './animatedGuides'
import { getWarmupGuide } from './warmupGuides'
import warmupAssets from './warmupGuideAssets.json'

// Read which dimensions the browser reserves, not just filenames or extensions.
// No external media tools or ffprobe dependency are needed to run the test.
type Size = readonly [number, number]
function webpDimensions(bytes: Buffer): Size {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('Invalid WebP file')
  }
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const kind = bytes.toString('ascii', offset, offset + 4)
    const length = bytes.readUInt32LE(offset + 4)
    const start = offset + 8
    if (start + length > bytes.length) break
    if (kind === 'VP8X' && length >= 10) {
      return [bytes.readUIntLE(start + 4, 3) + 1, bytes.readUIntLE(start + 7, 3) + 1]
    }
    if (kind === 'VP8L' && length >= 5 && bytes[start] === 0x2f) {
      const flags = bytes.readUInt32LE(start + 1)
      return [(flags & 0x3fff) + 1, ((flags >>> 14) & 0x3fff) + 1]
    }
    if (kind === 'VP8 ' && length >= 10 && bytes.readUIntBE(start + 3, 3) === 0x9d012a) {
      return [bytes.readUInt16LE(start + 6) & 0x3fff, bytes.readUInt16LE(start + 8) & 0x3fff]
    }
    offset = start + length + (length % 2)
  }
  throw new Error('No WebP image dimensions')
}

type Box = { name: string; start: number; end: number }
function boxes(bytes: Buffer, start = 0, end = bytes.length): Box[] {
  const found: Box[] = []
  for (let offset = start; offset + 8 <= end;) {
    const size = bytes.readUInt32BE(offset)
    const header = size === 1 ? 16 : 8
    if (offset + header > end) break
    const length = size === 1 ? Number(bytes.readBigUInt64BE(offset + 8)) : size || end - offset
    if (!Number.isSafeInteger(length) || length < header || offset + length > end) break
    found.push({name: bytes.toString('ascii', offset + 4, offset + 8), start: offset + header, end: offset + length})
    offset += length
  }
  return found
}

function mp4Dimensions(bytes: Buffer): Size {
  const movie = boxes(bytes).find(box => box.name === 'moov')
  if (!movie) throw new Error('No MP4 movie box')
  for (const track of boxes(bytes, movie.start, movie.end).filter(box => box.name === 'trak')) {
    const fields = boxes(bytes, track.start, track.end)
    const media = fields.find(box => box.name === 'mdia')
    const header = fields.find(box => box.name === 'tkhd')
    if (!media || !header || header.end - header.start < 84) continue
    const handler = boxes(bytes, media.start, media.end).find(box => box.name === 'hdlr')
    if (!handler || handler.end - handler.start < 12 ||
      bytes.toString('ascii', handler.start + 8, handler.start + 12) !== 'vide') continue
    return [bytes.readUInt32BE(header.end - 8) / 65536, bytes.readUInt32BE(header.end - 4) / 65536]
  }
  throw new Error('No MP4 video display dimensions')
}

const mediaBytes = (file: string) => readFileSync(new URL('../../public/exercise-guides/' + file, import.meta.url))
const guides = [...ANIMATED_GUIDES, ...Object.keys(warmupAssets).map(id => getWarmupGuide(id, id)!)]

describe('dimensiones de las guías de Entreno', () => {
  it.each(guides)('reserva las dimensiones del vídeo y del póster de $guideName', guide => {
    const declared: Size = [guide.width, guide.height]
    expect(mp4Dimensions(mediaBytes(guide.video)), guide.video).toEqual(declared)
    expect(webpDimensions(mediaBytes(guide.poster)), guide.poster).toEqual(declared)
  })
})
