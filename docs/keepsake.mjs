// 저장한 HTML 파일 안에서 도는 코드(keep.mjs 가 파일에 넣는다). 글은 파일에 이미 적혀 있어 이 코드가 돌지 않아도 읽을 수 있다.
import { button, gift, h, letters, show, taleOf } from './scene.mjs';

const { board, who, received, picture } = JSON.parse(document.getElementById('data').textContent), title = board.title;
const still = () => h('img', { className: 'art', src: picture, alt: '' });
const page = unroll => show(h('div', { className: 'head' }, h('h1', {}, title), h('div', { className: 'actions' }, button(taleOf(board).again, () => scene(true)))), letters(who, received, unroll, board));
const scene = (again = false) => gift({ id: board.id, board, title, who, received, after: page, picture: still }, again);
scene();
