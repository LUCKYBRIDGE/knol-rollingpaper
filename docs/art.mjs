// 코드로 그린 그림. 놀퀴즈 표식과 같은 굵은 먹선과 평평한 색을 쓴다. 바깥에서 온 글은 넣지 않는다.
const INK = '#182632', PAPER = '#fffaf0', SHADE = '#f0e2c0';
const RIBBONS = ['#ff8a8a', '#6fb1ea', '#7cc26a', '#a68be0', '#ff9f5a'];
const wrap = (box, body) => `<svg viewBox="${box}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
const pencil = (x, y, turn, size = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><path d="M0 0 9-22H-9Z" fill="#f3d3a4"/><path d="M0 0 3.6-9H-3.6Z" fill="${INK}"/><path d="M-9-22H9V-92H-9Z" fill="#ffc53d"/><path d="M-3-24V-90" stroke="#fff" stroke-width="3" opacity=".65"/><path d="M-9-92H9V-102H-9Z" fill="#c8d3da"/><path d="M-9-102H9V-110Q9-118 0-118T-9-110Z" fill="#ff9d9d"/></g>`;
const slip = (x, y, w, h, turn, fill, lines) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect width="${w}" height="${h}" rx="3" fill="${fill}" stroke-width="3"/>${lines.map((length, index) => `<path d="M8 ${12 + index * 9}H${8 + length}" stroke-width="2.6" opacity=".55"/>`).join('')}</g>`;
/** 위아래가 말린 종이. 안쪽 그림은 inside 로 넣는다. */
const sheet = inside => `<path d="M48 36H192V166H48Z" fill="${PAPER}"/><path d="M50 50H190" stroke="${SHADE}" stroke-width="8"/>${inside}<rect x="34" y="18" width="172" height="28" rx="14" fill="${PAPER}"/><path d="M52 38H188" stroke="${SHADE}" stroke-width="6"/><path d="M192 26a7 7 0 1 0 5 8" stroke-width="3"/><rect x="34" y="154" width="172" height="28" rx="14" fill="${PAPER}"/><path d="M52 174H188" stroke="${SHADE}" stroke-width="6"/><path d="M192 162a7 7 0 1 0 5 8" stroke-width="3"/>`;

const PICTURES = {
  /** 빈 종이와 연필: 아직 아무것도 없을 때. */
  blank: () => wrap('0 0 260 200', sheet(`<path d="M72 78H142M72 100H124" stroke="${SHADE}" stroke-width="6"/>`) + pencil(150, 134, 38)),
  /** 쓰는 중. */
  writing: () => wrap('0 0 260 200', sheet(slip(62, 58, 52, 38, -4, '#ffe9a0', [34, 26]) + slip(126, 56, 52, 44, 3, '#cfe6fb', [36, 30, 18]) + slip(66, 104, 50, 40, 3, '#ffd3dc', [32, 24])) + pencil(140, 146, 40)),
  /** 리본으로 묶은 종이: 펼칠 날이 왔을 때. */
  tied: ribbon => wrap('0 0 260 200', `<g transform="rotate(-9 130 104)"><path d="M48 72H214C228 72 234 88 234 106S228 140 214 140H48Z" fill="${PAPER}"/><path d="M62 130H214" stroke="${SHADE}" stroke-width="8"/><path d="M50 140C70 148 92 146 112 140" fill="${PAPER}"/><ellipse cx="48" cy="106" rx="17" ry="34" fill="#fff"/><path d="M48 126c-7 0-9-10-9-20s4-22 9-22 8 10 8 20-3 14-7 14-5-6-5-12 2-9 4-9" stroke-width="3"/><path d="M128 72C138 92 138 120 128 140H152C162 120 162 92 152 72Z" fill="${ribbon}"/><path d="M140 100C126 122 112 134 98 142L114 146 118 162C134 146 144 126 146 102Z" fill="${ribbon}"/><path d="M142 100C152 124 164 136 178 146L162 150 158 166C146 148 138 126 136 104Z" fill="${ribbon}"/><path d="M142 96C118 52 84 50 86 74 88 96 120 102 142 96Z" fill="${ribbon}"/><path d="M142 96C166 52 200 50 198 74 196 96 164 102 142 96Z" fill="${ribbon}"/><path d="M104 74C114 76 124 84 130 90M180 74C170 76 160 84 154 90" stroke-width="3"/><rect x="129" y="84" width="26" height="24" rx="9" fill="${ribbon}"/></g><g stroke-width="3.5" stroke="${INK}"><path d="M34 34V50M26 42H42M222 24V36M216 30H228"/><circle cx="206" cy="182" r="3.5" fill="${INK}"/><circle cx="66" cy="24" r="3" fill="${INK}"/></g>`),
  /** 종이비행기: 연결하지 못했을 때. */
  plane: () => wrap('0 0 260 200', `<path d="M26 160C60 176 96 170 104 144S78 112 74 134 104 166 138 140" stroke-dasharray="2 12"/><path d="M228 40 106 88 146 108Z" fill="${PAPER}"/><path d="M228 40 146 108 176 146Z" fill="#cfe6fb"/><path d="M146 108 142 142 160 126" fill="${SHADE}"/>`),
};
export function art(name, index = 0, className = 'art') {
  const holder = document.createElement('span');
  holder.className = className;
  holder.innerHTML = PICTURES[name](RIBBONS[index % RIBBONS.length]);
  return holder;
}
/** 같은 롤링페이퍼는 언제나 같은 리본 색을 갖는다. */
export const ribbonOf = id => [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % RIBBONS.length;
