// 지금 모습을 담은 영상(MP4): 닫힌 선물이 열려 글 종이로 펼쳐지고, 읽을 만한 빠르기로 내려간다. 보내는 사람의 기기에서 한 장씩 그려 묶고 어디에도 올리지 않는다.
import { ribbonOf } from './art.mjs';
import { fileName, fontOf, handOf, lookOf, pace, wrapWords } from './core.mjs';
import { createJar } from './jar.mjs';
import { INK, RODS, SANS, WIDE, drawNote, drawRod, load, measure, ready, texture } from './keep.mjs';
import { PAPERS, PATTERN, RIBBON, taleOf } from './scene.mjs';
import { toMp4 } from './mp4.mjs';

const W = 720, H = 1280, FPS = 30, ZOOM = W / WIDE, CLOSED = 2.2, END = 2, CODECS = ['avc1.4d401f', 'avc1.42e01f', 'avc1.42001f'];
const settings = codec => ({ codec, width: W, height: H, bitrate: 2_800_000, framerate: FPS, avc: { format: 'avc' } });
async function codecOf() {
  if (!globalThis.VideoEncoder) return null;
  for (const codec of CODECS) { try { if ((await VideoEncoder.isConfigSupported(settings(codec))).supported) return codec; } catch { /* 다음 것을 본다. */ } }
  return null;
}
/** 화면이 멈추지 않게 숨을 돌린다. 다른 탭에 가 있어도 setTimeout 처럼 느려지지 않는다. */
const breathe = () => new Promise(resolve => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); resolve(); }; port2.postMessage(0); });
const clamp = value => Math.min(1, Math.max(0, value));

/** 글 종이의 자리(1080 폭 기준). 적으면 크게 한 줄로, 많으면 두 줄로 놓는다. */
function arrange(pen, received, top, hand) {
  const columns = received.length > 12 ? 2 : 1, zoom = columns === 1 ? 1.3 : 1, gap = 32, room = WIDE - 180, width = columns === 1 ? room / zoom : (room - gap) / 2, ends = Array(columns).fill(top);
  const cards = received.map(note => { const card = measure(pen, note, width, hand), column = ends.indexOf(Math.min(...ends)), y = ends[column]; ends[column] += card.height * zoom + 52; return { card, zoom, x: 90 + column * (width + gap), y, w: width * zoom, h: card.height * zoom }; });
  return { cards, height: Math.max(...ends) + 120 };
}
/** onProgress(0…1). signal.stopped 가 참이 되면 멈추고 null 을 준다. */
export async function toFilm({ board, who, received }, onProgress = () => {}, signal = {}) {
  const codec = await codecOf(); if (!codec) throw Object.assign(new Error('no encoder'), { code: 'NO_VIDEO' });
  const style = lookOf(board), hand = handOf(board), tale = taleOf(board), dark = style.gift === 'star' || style.gift === 'tree', heading = who ? `${who}에게` : board.title, [rod, ground] = RODS[style.look] ?? RODS.wood, light = style.look === 'night' ? '#fff6d8' : INK;
  const lead = tale.full(received.length); await ready(heading, received, hand); await document.fonts.load(`800 54px ${SANS}`, board.title + lead); const stickers = await load('art/stickers.webp');
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), pen = canvas.getContext('2d', { alpha: false }), view = document.createElement('canvas');
  pen.font = fontOf(hand, 92); const titles = wrapWords(heading, WIDE - 180, text => pen.measureText(text).width).slice(0, 3), { cards, height } = arrange(pen, received, 170 + titles.length * 100, hand);
  pen.font = `800 54px ${SANS}`; const names = wrapWords(board.title, W - 96, text => pen.measureText(text).width).slice(0, 3); pen.font = `500 29px ${SANS}`; const leads = wrapWords(`${who ? `${who}에게 온 ` : ''}${lead}`, W - 96, text => pen.measureText(text).width), free = 118 + names.length * 66 + leads.length * 42;

  // 바탕과 축은 한 번만 그려 둔다. 글 종이는 화면에 들어올 때 그리고 나가면 버린다.
  const plate = (width, height, draw) => { const one = Object.assign(document.createElement('canvas'), { width: Math.ceil(width * ZOOM), height: Math.ceil(height * ZOOM) }), brush = one.getContext('2d'); brush.scale(ZOOM, ZOOM); draw(brush); return one; };
  const wall = plate(WIDE, H / ZOOM, brush => { brush.fillStyle = '#eadfce'; brush.fillRect(0, 0, WIDE, H / ZOOM); brush.shadowColor = '#5a3c1c59'; brush.shadowBlur = 34; brush.fillStyle = ground; brush.fillRect(60, -80, WIDE - 120, H / ZOOM + 160); brush.shadowColor = 'transparent'; texture(brush, 60, 0, WIDE - 120, H / ZOOM); }), pole = plate(WIDE, 110, brush => drawRod(brush, 20, rod));
  const drawn = new Map(), EDGE = 40, cardPlate = index => { if (!drawn.has(index)) { const { card, zoom, w, h } = cards[index]; drawn.set(index, plate(w + EDGE * 2, h + EDGE * 2, brush => { brush.translate(EDGE, EDGE); brush.scale(zoom, zoom); drawNote(brush, stickers, 0, 0, card, index); })); } return drawn.get(index); };
  const landed = Array(cards.length).fill(Infinity); let page = false, done = false, clock = 0, offset = 0;
  const drawPage = () => {
    pen.drawImage(wall, 0, 0); pen.save(); pen.translate(0, -offset); pen.scale(ZOOM, ZOOM);
    pen.fillStyle = '#eadfce'; if (offset * 1 < 80) pen.fillRect(0, 0, WIDE, 62); if (offset + H > (height - 62) * ZOOM) pen.fillRect(0, height - 62, WIDE, 2000);
    pen.fillStyle = light; pen.font = fontOf(hand, 92); pen.textAlign = 'center'; pen.textBaseline = 'middle'; titles.forEach((line, row) => pen.fillText(line, WIDE / 2, 180 + row * 100)); pen.restore();
    cards.forEach(({ x, y, h }, index) => {
      const top = (y - EDGE) * ZOOM - offset; if (top > H || top + (h + EDGE * 2) * ZOOM < 0) { drawn.delete(index); return; }
      const alpha = clamp((clock - landed[index]) / .28); if (!alpha) return; pen.globalAlpha = alpha; pen.drawImage(cardPlate(index), (x - EDGE) * ZOOM, top); pen.globalAlpha = 1;
    });
    pen.drawImage(pole, 0, 22 * ZOOM - offset); pen.drawImage(pole, 0, (height - 94) * ZOOM - offset);
  };
  const drawWords = alpha => { if (alpha <= 0) return; pen.save(); pen.globalAlpha = alpha; pen.fillStyle = dark ? '#fff' : '#182632'; if (dark) { pen.shadowColor = '#0b1030'; pen.shadowBlur = 14; } pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = `800 54px ${SANS}`; names.forEach((line, row) => pen.fillText(line, W / 2, 106 + row * 66)); pen.font = `500 29px ${SANS}`; leads.forEach((line, row) => pen.fillText(line, W / 2, 112 + names.length * 66 + row * 42)); pen.restore(); };

  let failed = null, avcc = null; const samples = [];
  const encoder = new VideoEncoder({ error: problem => { failed = problem; }, output(chunk, meta) { if (meta?.decoderConfig?.description) avcc ??= new Uint8Array(ArrayBuffer.isView(meta.decoderConfig.description) ? meta.decoderConfig.description.buffer.slice(meta.decoderConfig.description.byteOffset, meta.decoderConfig.description.byteOffset + meta.decoderConfig.description.byteLength) : meta.decoderConfig.description.slice(0)); const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); samples.push({ data, key: chunk.type === 'key' }); } });
  encoder.configure(settings(codec));
  let frames = 0; const ribbon = ribbonOf(board.id);
  const shoot = async () => {
    const frame = new VideoFrame(canvas, { timestamp: Math.round(frames * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); encoder.encode(frame, { keyFrame: frames % (FPS * 2) === 0 }); frame.close(); frames += 1; clock += 1 / FPS;
    do await breathe(); while (encoder.encodeQueueSize > 6 && !failed);
    if (failed) throw failed;
  };
  const scene = await createJar(view, { gift: style.gift, hand, notes: received.map(note => ({ paper: PAPERS[note.color], pattern: PATTERN[note.color] })), name: who ? `${who}에게` : '고마운 마음을 담아', ribbon: RIBBON[ribbon], still: true, seed: ribbon * 97 + received.length, space: () => ({ left: 0, top: free, width: W, height: H - free - 130 }), set: { size: [W, H] } });
  try {
    const read = pace(cards.map(({ y, h, card }) => ({ y: y * ZOOM, h: h * ZOOM, letters: [...card.note.body].length })), height * ZOOM, H), whole = CLOSED + 13 + read.seconds + END;
    const place = ({ x, y, w, h }, index) => ({ x: (x + w / 2) * ZOOM, y: (y + h / 2) * ZOOM, w: w * ZOOM, h: h * ZOOM, turn: Math.sin([-.012, .009, .004][index % 3]) }), targets = cards.map(place);
    let opened = 0;
    while (!done && clock < 60) {
      if (signal.stopped) return null;
      if (!opened && clock >= CLOSED) { opened = clock; scene.open({ targets: () => targets, onPage() { page = true; }, onLand(index) { landed[index] = clock; }, onDone() { done = true; } }); }
      scene.step(1 / FPS); if (page) drawPage(); else { pen.fillStyle = '#e8dcc6'; pen.fillRect(0, 0, W, H); }
      if (!done) pen.drawImage(view, 0, 0, W, H); drawWords(opened ? 1 - (clock - opened) / .5 : clamp((clock - .2) / .6)); onProgress(clock / whole); await shoot();
    }
    landed.fill(-1); const from = clock;
    while (clock - from < read.seconds + END) { if (signal.stopped) return null; offset = read.at(clock - from); drawPage(); onProgress(clock / (from + read.seconds + END)); await shoot(); }
    await encoder.flush(); if (failed || !avcc) throw failed ?? new Error('no film');
    return [new File(toMp4({ samples, avcc, width: W, height: H, fps: FPS }), fileName(board.title, who, '', 'mp4'), { type: 'video/mp4' })];
  } finally { scene.stop(); if (encoder.state !== 'closed') encoder.close(); canvas.width = canvas.height = 0; }
}
