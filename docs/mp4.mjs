// H.264 조각을 소리 없는 MP4 파일 하나로 묶는다. 앞에서부터 바로 재생되도록 목차(moov)를 먼저 둔다.
const bytes = (...parts) => { const list = parts.flat(Infinity).map(part => typeof part === 'string' ? new TextEncoder().encode(part) : typeof part === 'number' ? Uint8Array.of(part) : part), all = new Uint8Array(list.reduce((sum, part) => sum + part.length, 0)); let at = 0; for (const part of list) { all.set(part, at); at += part.length; } return all; };
const u16 = value => Uint8Array.of(value >> 8 & 255, value & 255), u32 = value => Uint8Array.of(value >>> 24, value >>> 16 & 255, value >>> 8 & 255, value & 255), zero = size => new Uint8Array(size);
const box = (type, ...content) => { const body = bytes(content); return bytes(u32(body.length + 8), type, body); };
const table = values => { const all = new DataView(new ArrayBuffer(values.length * 4)); values.forEach((value, at) => all.setUint32(at * 4, value)); return new Uint8Array(all.buffer); };
const MATRIX = [u32(0x10000), zero(12), u32(0x10000), zero(12), u32(0x40000000)];

/** samples: [{ data, key }] 차례대로. avcc 는 부호기가 준 설정(decoderConfig.description). */
export function toMp4({ samples, avcc, width, height, fps }) {
  const total = samples.length, SCALE = 1000 * fps, length = total * 1000, sizes = samples.map(sample => sample.data.byteLength), keys = samples.flatMap((sample, at) => sample.key ? [at + 1] : []);
  const head = box('ftyp', 'isom', u32(512), 'isom', 'iso2', 'avc1', 'mp41');
  const moov = start => {
    const entry = box('avc1', zero(6), u16(1), zero(16), u16(width), u16(height), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), u16(0xffff), box('avcC', avcc));
    const stbl = box('stbl', box('stsd', zero(4), u32(1), entry), box('stts', zero(4), u32(1), u32(total), u32(1000)), box('stss', zero(4), u32(keys.length), table(keys)), box('stsc', zero(4), u32(1), u32(1), u32(total), u32(1)), box('stsz', zero(8), u32(total), table(sizes)), box('stco', zero(4), u32(1), u32(start)));
    const minf = box('minf', box('vmhd', u32(1), zero(8)), box('dinf', box('dref', zero(4), u32(1), box('url ', u32(1)))), stbl);
    const mdia = box('mdia', box('mdhd', zero(12), u32(SCALE), u32(length), u16(0x55c4), zero(2)), box('hdlr', zero(8), 'vide', zero(12), 'video', 0), minf);
    return box('moov', box('mvhd', zero(12), u32(SCALE), u32(length), u32(0x10000), u16(0x100), zero(10), MATRIX, zero(24), u32(2)), box('trak', box('tkhd', u32(3), zero(8), u32(1), zero(4), u32(length), zero(16), MATRIX, u32(width << 16), u32(height << 16)), mdia));
  };
  const index = moov(head.length + moov(0).length + 8);
  return [head, index, u32(sizes.reduce((sum, size) => sum + size, 8)), new TextEncoder().encode('mdat'), ...samples.map(sample => sample.data)];
}
