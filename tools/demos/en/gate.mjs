// shared by the English takes: a clock that reads about nine in the morning, and a watch that fails the take if a Hebrew word shows on screen
export const tz9 = () => { const off = ((9 - new Date().getUTCHours() + 36) % 24) - 12; return 'Etc/GMT' + (off > 0 ? '-' + off : off < 0 ? '+' + -off : ''); };
export const watch = (page, allow = '') => page.evaluateOnNewDocument(allow => {
  window.__heb = new Set();
  const see = () => {
    if (!document.body) return; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), r = document.createRange();
    const on = b => b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight;
    while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!/[א-ת]/.test(n.data) || /^(SCRIPT|STYLE|TITLE)$/.test(e.tagName) || (allow && e.closest(allow)) || !e.checkVisibility()) continue; if (n.data.trim() === 'עב') continue; /* KooK's own language button */ r.selectNodeContents(n); if (on(r.getBoundingClientRect())) window.__heb.add(n.data.trim().slice(0, 60)); }
    document.querySelectorAll('input,textarea').forEach(i => { if (allow && i.matches(allow)) { if (/[א-ת]/.test(i.placeholder)) window.__heb.add('placeholder ' + i.placeholder); return; } if (/[א-ת]/.test(i.value + i.placeholder) && i.checkVisibility() && on(i.getBoundingClientRect())) window.__heb.add(i.value || i.placeholder); });
    // text that spills out of its box or gets cut
    document.querySelectorAll('button,h1,h2,.k,.rel,.sub,.name,.en,.he,nav a').forEach(e => { if (e.checkVisibility() && on(e.getBoundingClientRect()) && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline') (window.__cut = window.__cut || new Set()).add((e.className || e.tagName) + ': ' + e.textContent.trim().slice(0, 40)); });
  };
  setInterval(see, 250);
}, allow);
export const verdict = async page => { const r = await page.evaluate(() => ({ heb: [...window.__heb], cut: [...(window.__cut || [])] })); console.log('HEBREW ON SCREEN:', r.heb.length ? r.heb : 'none'); console.log('CUT TEXT:', r.cut.length ? r.cut : 'none'); return r; };
