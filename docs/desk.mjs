const story = 'https://story.knolquiz.com';
async function openDesk(event) {
  if (parent === window || parent !== top || event.source !== parent || event.origin !== story || event.data !== 'knol-desk-open') return;
  removeEventListener('message', openDesk);
  await import('./app.mjs');
  parent.postMessage('knol-desk-ready', story);
}
addEventListener('message', openDesk);
