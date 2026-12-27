/* <cho-line> - the living line, anywhere on the site.
     <script type="module" src="/line/element.js"></script>
     <cho-line></cho-line>                      starts as dust, like the full page
     <cho-line world="chalk"></cho-line>        starts in one world
   Size it with CSS like any block (default: full width, 16:10). It loads only when it is about to be seen, sleeps when it is off screen,
   and lets the page scroll when a finger or a wheel passes over the empty part. The toy itself runs in its own frame, so its styles, ids and 3D never meet the site's. */
const HOME = new URL('./', import.meta.url);
customElements.define('cho-line', class extends HTMLElement {
  static observedAttributes = ['world'];
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:block;position:relative;width:100%;aspect-ratio:16/10;overflow:hidden}:host([hidden]){display:none}iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}</style>';
    this.io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { this.io.disconnect(); this.open(); } }, { rootMargin: '300px' });
    this.io.observe(this);
  }
  open() {
    if (this.frame) return;
    const f = this.frame = document.createElement('iframe'), he = document.documentElement.lang === 'he';
    f.allow = 'autoplay'; f.title = he ? 'לשחק עם הקו' : 'play with the line';
    f.src = new URL('?inline' + (this.world ? '#' + this.world : ''), HOME); this.shadowRoot.append(f);
  }
  get world() { return (this.getAttribute('world') || '').replace(/[^a-z]/g, ''); }
  attributeChangedCallback() { const w = this.frame && this.frame.contentWindow; if (w && this.world) w.location.replace(new URL('?inline#' + this.world, HOME)); }
  disconnectedCallback() { this.io && this.io.disconnect(); if (this.frame) { this.frame.remove(); this.frame = null; } }
});
