/**
 * Page-wide motion for the Tokkey homepage (snippets/tokkey-motion.liquid):
 * - native browser scrolling, keeping wheel, trackpad, keyboard and touch input responsive;
 * - a thin scroll-progress line under the nav;
 * - headlines that rise in word by word, and cards that lift in, as they enter the viewport;
 * - numbers that count up ([data-tk-count]) the first time they are seen;
 * - a pointer spotlight on cards marked [data-tk-spot].
 * Everything is skipped or shown in its final state when the visitor prefers reduced motion.
 */
const TK_REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Splits a headline's plain words into masked spans so they can rise in one after another */
function tkSplitWords(heading) {
  if (heading.dataset.tkSplit) return;
  heading.dataset.tkSplit = '1';
  let i = 0;
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = child.textContent.split(/(\s+)/);
        if (!child.textContent.trim()) continue;
        const frag = document.createDocumentFragment();
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            frag.append(part);
            continue;
          }
          const outer = document.createElement('span');
          outer.className = 'tk-w';
          const inner = document.createElement('span');
          inner.className = 'tk-wi';
          inner.style.setProperty('--tk-i', String(i++));
          inner.textContent = part;
          outer.append(inner);
          frag.append(outer);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        // Only descend into plain inline wrappers; classed parts (pills, live counters) stay whole
        const plain = !child.className && !child.hasAttribute('aria-live') && /^(SPAN|B|I|EM|STRONG)$/.test(child.tagName);
        if (plain) walk(child);
      }
    }
  };
  walk(heading);
}

/** Counts an element up to data-tk-count, formatted with optional prefix, suffix and decimals */
function tkCount(el) {
  const to = parseFloat(el.dataset.tkCount);
  const from = parseFloat(el.dataset.tkFrom || '0');
  const dec = parseInt(el.dataset.tkDecimals || '0', 10);
  const dur = parseFloat(el.dataset.tkDur || '1600');
  const pre = el.dataset.tkPrefix || '';
  const suf = el.dataset.tkSuffix || '';
  const fmt = (v) => pre + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
  if (TK_REDUCED) return void (el.textContent = fmt(to));
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
    el.textContent = fmt(from + (to - from) * e);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

class TokkeyMotion extends HTMLElement {
  /** Existing headlines that get the word-by-word entrance */
  static HEADINGS = '.fx-h, .c6-h, .s3-h, .dps-h, .gl-title, [data-tk-words]';
  /** Existing blocks that lift in; siblings are staggered */
  static RISE = '.fx-stage, .s3-card, .s3-scc, .dps-card, .gl-card, [data-tk-reveal]';

  connectedCallback() {
    document.documentElement.classList.add('tk-motion');
    this.progress();
    this.reveal();
    this.spotlights();
  }

  progress() {
    const bar = this.querySelector('.tk-progress i');
    if (!bar) return;
    let queued = false;
    const draw = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    };
    addEventListener('scroll', () => queued || ((queued = true), requestAnimationFrame(draw)), { passive: true });
    draw();
  }

  reveal() {
    const heads = document.querySelectorAll(TokkeyMotion.HEADINGS);
    heads.forEach((h) => {
      tkSplitWords(h);
      h.classList.add('tk-words');
    });
    const rise = document.querySelectorAll(TokkeyMotion.RISE);
    rise.forEach((el) => {
      el.classList.add('tk-rise');
      const sibs = [...el.parentElement.children].filter((c) => c.matches(TokkeyMotion.RISE));
      el.style.setProperty('--tk-d', `${Math.max(0, sibs.indexOf(el)) * 90}ms`);
    });
    const counts = document.querySelectorAll('[data-tk-count]');
    if (TK_REDUCED) {
      document.querySelectorAll('.tk-words, .tk-rise').forEach((el) => el.classList.add('tk-in'));
      counts.forEach(tkCount);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          io.unobserve(el);
          if (el.hasAttribute('data-tk-count')) tkCount(el);
          else el.classList.add('tk-in');
        }
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.12 }
    );
    [...heads, ...rise, ...counts].forEach((el) => io.observe(el));
  }

  /** Cards with [data-tk-spot] get --tk-mx / --tk-my so a soft light follows the pointer */
  spotlights() {
    document.querySelectorAll('[data-tk-spot]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--tk-mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--tk-my', `${e.clientY - r.top}px`);
      });
    });
  }
}

if (!customElements.get('tokkey-motion')) customElements.define('tokkey-motion', TokkeyMotion);
