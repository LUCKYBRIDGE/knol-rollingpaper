// 링크를 보냈을 때 보이는 그림(docs/share.jpg, 1200×630)과 휴대폰 홈 화면 그림(docs/touch-icon.png, 180×180)을 그린다. 데모 서버를 켠 뒤: node scripts/share.mjs <playwright 가 있는 폴더>
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(`${process.argv[2]}/package.json`)('@playwright/test'), site = process.env.SITE ?? 'http://localhost:8179';
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
page.on('pageerror', error => console.error(error.message));
await page.goto(`${site}/index.html`);
await page.evaluate(async () => {
  const { PAPERS, PATTERN } = await import('/scene.mjs'), { createJar } = await import('/jar.mjs'), view = document.createElement('canvas'), words = document.createElement('div');
  view.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; words.style.cssText = 'position:fixed;left:72px;top:0;height:630px;display:flex;flex-direction:column;justify-content:center;gap:24px;color:#182632';
  words.innerHTML = '<h1 style="font-size:92px;line-height:1.16">함께 쓰는<br>마음 한 장</h1><p style="font-size:35px;line-height:1.45;font-weight:600">한마디씩 모아<br>롤링페이퍼로 전해요</p>';
  document.body.replaceChildren(view, words);
  const notes = Array.from({ length: 12 }, (_, i) => ({ paper: PAPERS[(i * 5 + 1) % 6], pattern: PATTERN[(i * 5 + 1) % 6] }));
  const scene = await createJar(view, { gift: 'flower', name: '고마운 마음을 담아', notes, still: true, seed: 5, set: { side: .2 } }); scene.peek(2);
  const flat = document.createElement('canvas'); flat.width = view.width; flat.height = view.height; flat.style.cssText = view.style.cssText; flat.getContext('2d').drawImage(view, 0, 0); view.replaceWith(flat); await document.fonts.ready;
});
await page.waitForTimeout(400); await page.screenshot({ type: 'jpeg', quality: 88, path: fileURLToPath(new URL('../docs/share.jpg', import.meta.url)) });
const icon = await browser.newPage({ viewport: { width: 180, height: 180 } }); 
await icon.setContent(`<body style="margin:0;background:#fdcd48"><img src="${site}/mark.svg" style="display:block;width:192px;margin:-6px">`); await icon.waitForTimeout(300); await icon.screenshot({ path: fileURLToPath(new URL('../docs/touch-icon.png', import.meta.url)) });
await browser.close();
