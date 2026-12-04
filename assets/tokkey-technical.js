/**
 * TokenFlow architecture and measured experiments. All queries and state belong to this
 * homepage component; reconnects abort old listeners and preserve the server-rendered matrix.
 */
class TokkeyTechnical extends HTMLElement {
  connectedCallback() {
    this.abort?.abort();
    this.abort = new AbortController();
    const root = this;
    const listen = (element, event, handler) => element.addEventListener(event, handler, { signal: this.abort.signal });
    this.motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    const tabs = [...root.querySelectorAll('.tf-tab')];
    const panels = Object.fromEntries(tabs.map(tab => [tab.dataset.tab, root.querySelector(`#${tab.getAttribute('aria-controls')}`)]));
    const engine = root.querySelector('#tokenflow-engine');

    const activateTab = key => {
      if (!panels[key]) return;
      for (const tab of tabs) {
        const selected = tab.dataset.tab === key;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[tab.dataset.tab].hidden = !selected;
        panels[tab.dataset.tab].classList.toggle('is-active', selected);
      }
    };
    for (const [index, tab] of tabs.entries()) {
      listen(tab, 'click', () => activateTab(tab.dataset.tab));
      listen(tab, 'keydown', event => {
        let next;
        if (['ArrowRight', 'ArrowDown'].includes(event.key)) next = (index + 1) % tabs.length;
        else if (['ArrowLeft', 'ArrowUp'].includes(event.key)) next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        activateTab(tabs[next].dataset.tab);
        tabs[next].focus({ preventScroll: true });
      });
    }

    const svg = root.querySelector('#bp-svg');
    const nodes = [...root.querySelectorAll('.bp-node')];
    const traces = [...root.querySelectorAll('.bp-trace')];
    const cards = [...root.querySelectorAll('.bp-card')];
    const map = { reside: 'residency', prefetch: 'prefetch', dispatch: 'kernels' };
    const setBlueprintFocus = key => {
      svg.classList.toggle('has-focus', Boolean(key));
      for (const node of nodes) node.classList.toggle('is-lit', node.dataset.bp === key);
      for (const trace of traces) trace.classList.toggle('is-lit', trace.dataset.bpTrace === key);
      for (const card of cards) card.classList.toggle('is-lit', card.dataset.bpCard === key);
    };
    const focusedKey = () => {
      const active = document.activeElement;
      if (!root.contains(active)) return null;
      return active.closest('.bp-node, .bp-card')?.dataset.bp || active.closest('.bp-card')?.dataset.bpCard || null;
    };
    for (const element of [...nodes, ...cards]) {
      const key = element.dataset.bp || element.dataset.bpCard;
      const jump = () => {
        const target = map[key];
        activateTab(target);
        tabs.find(tab => tab.dataset.tab === target)?.focus({ preventScroll: true });
        engine.scrollIntoView({ behavior: this.motionQuery.matches ? 'instant' : 'smooth', block: 'start' });
      };
      listen(element, 'pointerenter', event => { if (event.pointerType !== 'touch') setBlueprintFocus(key); });
      listen(element, 'pointerleave', () => setBlueprintFocus(focusedKey()));
      listen(element, 'focus', () => setBlueprintFocus(key));
      listen(element, 'blur', () => setBlueprintFocus(null));
      listen(element, 'click', jump);
      listen(element, 'keydown', event => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        jump();
      });
    }

    // Imported state updates below retain the reference's exact measured values.
    /* Tab 01: Budgeted Residency (8 Representative Experts) */
    const rgeButtons = Array.from(root.querySelectorAll('[data-rge]'));
    const rgeHint = root.querySelector('#rge-hint');
    const rgeCutoff = root.querySelector('#rge-cutoff');
    const rgeCutoffLabel = root.querySelector('#rge-cutoff-label');
    const rgePrefillPct = root.querySelector('#rge-prefill-pct');
    const rgePrefillTps = root.querySelector('#rge-prefill-tps');
    const rgeDecodePct = root.querySelector('#rge-decode-pct');
    const rgeDecodeTps = root.querySelector('#rge-decode-tps');
    const rgeBarPrefill = root.querySelector('#rge-bar-prefill');
    const rgeBarDecode = root.querySelector('#rge-bar-decode');
    const rgeBarPrefillTxt = root.querySelector('#rge-bar-prefill-txt');
    const rgeBarDecodeTxt = root.querySelector('#rge-bar-decode-txt');
    const rgeCopyTitle = root.querySelector('#rge-copy-title');
    const rgeCopyBody = root.querySelector('#rge-copy-body');

    function setRgeMode(rge) {
      const isHalf = rge === '0.5';
      rgeButtons.forEach((b) => {
        const active = b.dataset.rge === rge;
        b.setAttribute('aria-pressed', String(active));
        b.classList.toggle('is-green', active);
      });
      root.querySelectorAll('.tf-exp').forEach((card) => {
        const evicted = isHalf && Number(card.dataset.idx) >= 4;
        card.classList.toggle('is-evicted', evicted);
        card.querySelector('.tf-exp__loc').textContent = evicted ? 'SSD' : 'RAM';
      });
      rgeCutoff.classList.toggle('is-active', isHalf);
      rgeCutoffLabel.textContent = isHalf ? '50% memory budget — evict coldest first' : 'Full residency — all active experts in RAM';
      rgeHint.textContent = isHalf ? 'Top 50% in RAM · cold experts on SSD' : 'All experts pinned in unified memory';

      if (isHalf) {
        rgePrefillPct.textContent = '96.1%';
        rgePrefillTps.textContent = '2,716.86 tok/s';
        rgeDecodePct.textContent = '72.1%';
        rgeDecodeTps.textContent = '82.19 tok/s';
        rgeBarPrefill.style.width = '96.1%';
        rgeBarDecode.style.width = '72.1%';
        rgeBarPrefillTxt.textContent = '2,716.86 / 2,828.12 tok/s';
        rgeBarDecodeTxt.textContent = '82.19 / 114.03 tok/s';
        rgeCopyTitle.textContent = 'Graceful degradation, never a swap cliff.';
        rgeCopyBody.textContent = 'Instead of letting macOS blindly swap pages when a model exceeds RAM, TokenFlow pins the highest-reuse experts in unified memory and streams only cold experts on demand.';
      } else {
        rgePrefillPct.textContent = '100%';
        rgePrefillTps.textContent = '2,828.12 tok/s';
        rgeDecodePct.textContent = '100%';
        rgeDecodeTps.textContent = '114.03 tok/s';
        rgeBarPrefill.style.width = '100%';
        rgeBarDecode.style.width = '100%';
        rgeBarPrefillTxt.textContent = '2,828.12 tok/s (baseline)';
        rgeBarDecodeTxt.textContent = '114.03 tok/s (baseline)';
        rgeCopyTitle.textContent = 'Full unified-memory residency at peak speed.';
        rgeCopyBody.textContent = 'When your Mac has enough unified memory for the entire model, TokenFlow pins all active MoE experts in RAM and executes directly on Apple Silicon Metal kernels.';
      }
    }
    setRgeMode('0.5');
    rgeButtons.forEach((b) => listen(b, 'click', () => setRgeMode(b.dataset.rge)));

    /* Tab 02: Lookahead Prefetch */
    const pfButtons = Array.from(root.querySelectorAll('[data-prefetch]'));
    const svgTf = root.querySelector('#svg-pf-tokenflow');
    const svgMmap = root.querySelector('#svg-pf-mmap');
    const pfHint = root.querySelector('#pf-hint');
    const pfKpi1 = root.querySelector('#pf-kpi-1');
    const pfModeVal = root.querySelector('#pf-mode-val');
    const pfModeSub = root.querySelector('#pf-mode-sub');
    const pfHandoffVal = root.querySelector('#pf-handoff-val');
    const pfHandoffSub = root.querySelector('#pf-handoff-sub');
    const pfCopyTitle = root.querySelector('#pf-copy-title');
    const pfCopyBody = root.querySelector('#pf-copy-body');

    function setPrefetchMode(mode) {
      const isTf = mode === 'tokenflow';
      pfButtons.forEach((b) => {
        const active = b.dataset.prefetch === mode;
        b.setAttribute('aria-pressed', String(active));
        b.classList.toggle('is-green', active && isTf);
        b.classList.toggle('is-warn', active && !isTf);
      });
      svgTf.style.display = isTf ? 'block' : 'none';
      svgMmap.style.display = isTf ? 'none' : 'block';
      pfHint.textContent = isTf ? 'Overlapped compute ∥ SSD I/O' : 'Blocking page faults · GPU idle';
      pfKpi1.classList.toggle('tf-kpi--warn', !isTf);

      if (isTf) {
        pfModeVal.textContent = 'Parallel';
        pfModeSub.textContent = 'Compute ∥ SSD I/O';
        pfHandoffVal.textContent = 'Staged';
        pfHandoffSub.textContent = 'Loaded ahead of Layer N+1';
        pfCopyTitle.textContent = 'Hide SSD latency behind active GPU math.';
        pfCopyBody.textContent = 'When a model exceeds unified memory, standard runners rely on OS mmap and stall on every missing expert. TokenFlow predicts upcoming experts and prefetches asynchronously before the layer begins.';
      } else {
        pfModeVal.textContent = 'Serial';
        pfModeSub.textContent = 'Reactive OS page-in';
        pfHandoffVal.textContent = 'Blocked';
        pfHandoffSub.textContent = 'GPU waits on SSD read';
        pfCopyTitle.textContent = 'Why free runners stutter past RAM limits.';
        pfCopyBody.textContent = 'Without lookahead scheduling, OS virtual memory only discovers a missing expert at the exact moment a layer reads it—halting Metal GPU execution until the SSD finishes paging.';
      }
    }
    pfButtons.forEach((b) => listen(b, 'click', () => setPrefetchMode(b.dataset.prefetch)));

    /* Tab 03: Phase-Aware Metal Kernels */
    const phaseButtons = Array.from(root.querySelectorAll('[data-phase]'));
    const knHint = root.querySelector('#kn-hint');
    const knPathPrefill = root.querySelector('#kn-path-prefill');
    const knPathDecode = root.querySelector('#kn-path-decode');
    const knNodePrefill = root.querySelector('#kn-node-prefill');
    const knNodeDecode = root.querySelector('#kn-node-decode');
    const knBenchTitle = root.querySelector('#kn-bench-title');
    const knBTf = root.querySelector('#kn-b-tf');
    const knBMlx = root.querySelector('#kn-b-mlx');
    const knBLily = root.querySelector('#kn-b-lily');
    const knBTfTxt = root.querySelector('#kn-b-tf-txt');
    const knBMlxTxt = root.querySelector('#kn-b-mlx-txt');
    const knBLilyTxt = root.querySelector('#kn-b-lily-txt');
    const knKpi1Lbl = root.querySelector('#kn-kpi-1-lbl');
    const knKpi1Val = root.querySelector('#kn-kpi-1-val');
    const knKpi2Val = root.querySelector('#kn-kpi-2-val');
    const knKpi2Sub = root.querySelector('#kn-kpi-2-sub');
    const knCopyTitle = root.querySelector('#kn-copy-title');
    const knCopyBody = root.querySelector('#kn-copy-body');

    function setPhase(phase) {
      const isPrefill = phase === 'prefill';
      phaseButtons.forEach((b) => {
        const active = b.dataset.phase === phase;
        b.setAttribute('aria-pressed', String(active));
        b.classList.toggle('is-green', active);
      });
      knHint.textContent = isPrefill ? 'Compute-bound · prompt ingestion' : 'Bandwidth-bound · token generation';

      knPathPrefill.setAttribute('stroke', isPrefill ? '#4abe18' : 'rgba(255,255,255,0.16)');
      knPathPrefill.setAttribute('stroke-width', isPrefill ? '2.2' : '1.6');
      knPathPrefill.classList.toggle('tf-flow-dash', isPrefill);

      knPathDecode.setAttribute('stroke', !isPrefill ? '#4abe18' : 'rgba(255,255,255,0.16)');
      knPathDecode.setAttribute('stroke-width', !isPrefill ? '2.2' : '1.6');
      knPathDecode.classList.toggle('tf-flow-dash', !isPrefill);

      knNodePrefill.setAttribute('opacity', isPrefill ? '1' : '0.42');
      knNodePrefill.querySelector('rect').setAttribute('stroke', isPrefill ? '#4abe18' : 'rgba(255,255,255,0.14)');
      knNodePrefill.querySelector('rect').setAttribute('fill', isPrefill ? 'rgba(74,190,24,0.14)' : 'rgba(255,255,255,0.03)');

      knNodeDecode.setAttribute('opacity', !isPrefill ? '1' : '0.42');
      knNodeDecode.querySelector('rect').setAttribute('stroke', !isPrefill ? '#4abe18' : 'rgba(255,255,255,0.14)');
      knNodeDecode.querySelector('rect').setAttribute('fill', !isPrefill ? 'rgba(74,190,24,0.14)' : 'rgba(255,255,255,0.03)');

      if (isPrefill) {
        knBenchTitle.textContent = 'M5 Pro (48 GB) · Qwen3.6-35B-A3B Prefill';
        knBTf.style.width = '100%';
        knBMlx.style.width = '90.4%';
        knBLily.style.width = '79.2%';
        knBTfTxt.textContent = '2,828.12';
        knBMlxTxt.textContent = '2,556.90';
        knBLilyTxt.textContent = '2,241.20';
        knKpi1Lbl.textContent = 'TokenFlow prefill';
        knKpi1Val.textContent = '2,828';
        knKpi2Val.textContent = '+26.2%';
        knKpi2Sub.textContent = 'vs Lily · +10.6% vs mlx-vlm';
        knCopyTitle.textContent = 'One kernel cannot win both regimes.';
        knCopyBody.textContent = 'Prompt prefill is compute-bound; token decode is bandwidth-bound. TokenFlow dispatches dedicated Apple Silicon Metal kernels per phase to deliver higher throughput on the same Mac.';
      } else {
        knBenchTitle.textContent = 'M5 Pro (48 GB) · Qwen3.6-35B-A3B Decode';
        knBTf.style.width = '100%';
        knBMlx.style.width = '80.7%';
        knBLily.style.width = '94.7%';
        knBTfTxt.textContent = '114.03';
        knBMlxTxt.textContent = '92.06';
        knBLilyTxt.textContent = '108.00';
        knKpi1Lbl.textContent = 'TokenFlow decode';
        knKpi1Val.textContent = '114.0';
        knKpi2Val.textContent = '+23.9%';
        knKpi2Sub.textContent = 'vs mlx-vlm · +5.6% vs Lily';
        knCopyTitle.textContent = 'Vectorized 4-bit decode for unified bandwidth.';
        knCopyBody.textContent = 'During token-by-token generation, memory bandwidth dominates latency. TokenFlow switches to lean, vectorized Metal GEMV kernels tailored to Apple Silicon cache lines.';
      }
    }
    phaseButtons.forEach((b) => listen(b, 'click', () => setPhase(b.dataset.phase)));

    setPrefetchMode('tokenflow');
    setPhase('prefill');
    activateTab('residency');
    this.visibility?.disconnect();
    this.visibility = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
    });
    root.querySelectorAll('.bp-sec, .tf-sec').forEach(section => this.visibility.observe(section));
  }

  disconnectedCallback() {
    this.abort?.abort();
    this.visibility?.disconnect();
  }
}

if (!customElements.get('tokkey-technical')) customElements.define('tokkey-technical', TokkeyTechnical);
