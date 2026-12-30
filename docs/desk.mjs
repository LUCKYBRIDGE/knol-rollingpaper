const story = 'https://story.knolquiz.com';
async function openDesk(event) {
  if (parent === window || parent !== top || event.source !== parent || event.origin !== story || event.data !== 'knol-desk-open') return;
  removeEventListener('message', openDesk);
  await import('./app.mjs');
  parent.postMessage('knol-desk-ready', story);
  // Lets 놀클래스 close without a warning until something has been written or decorated here.
  parent.postMessage({ type: 'knol-desk-draft', draft: false }, story);
  const draft = event => {
    if (event.type === 'pointerdown' && !event.target.closest?.('form, dialog, .desk')) return;
    parent.postMessage({ type: 'knol-desk-draft', draft: true }, story);
  };
  for (const type of ['input', 'change', 'pointerdown']) document.addEventListener(type, draft);
}
addEventListener('message', openDesk);
