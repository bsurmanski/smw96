import {
  parseSMWFile,
  createDemoSram,
  WORLDS,
} from './smw-parser.js';

const WORLD_MAP = Object.fromEntries(WORLDS.map((w) => [w.id, w]));

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatHex(n, pad = 2) {
  return '0x' + n.toString(16).toUpperCase().padStart(pad, '0');
}

function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Automatically gunzip gzip-compressed savestates (e.g., Snes9x .000/.state files)
 * using the browser's native DecompressionStream API when available.
 */
async function maybeGunzip(bytes) {
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b && typeof DecompressionStream !== 'undefined') {
    try {
      const ds = new DecompressionStream('gzip');
      const stream = new Blob([bytes]).stream().pipeThrough(ds);
      const ab = await new Response(stream).arrayBuffer();
      return { bytes: new Uint8Array(ab), wasGzipped: true };
    } catch (_) {
      return { bytes, wasGzipped: false };
    }
  }
  return { bytes, wasGzipped: false };
}

function parseHexInput(text) {
  const clean = (text || '').trim();
  if (!clean) return null;
  const val = clean.toLowerCase().startsWith('0x')
    ? parseInt(clean.slice(2), 16)
    : parseInt(clean, 16);
  return Number.isFinite(val) && val >= 0 ? val : NaN;
}

/**
 * Mount the interactive Super Mario World 96-Exit Finder inside `container`.
 * Works both standalone (index.html) and embedded inside Hugo / bsurmanski.ca.
 *
 * @param {HTMLElement} container
 * @param {{ autoLoadDemo?: boolean }} [options]
 */
export function mountSmw96App(container, options = {}) {
  const { autoLoadDemo = true } = options;

  container.innerHTML = `
    <div class="smw96-app">
      <input id="smw-file-input" type="file" accept=".srm,.sav,.state,.zst,.000,.001,.002,.003,.004,.005,.006,.007,.008,.009,.bin,*/*" class="smw-hidden" />

      <!-- Dropzone / Upload Bar -->
      <div id="smw-dropzone" class="smw-dropzone">
        <div class="smw-drop-copy">
          <span id="smw-file-title" class="smw-drop-title">Drop a Super Mario World .srm save file or savestate</span>
          <span id="smw-file-sub" class="smw-drop-sub">Supports standard SNES .srm / .sav files and Snes9x / RetroArch savestates (including gzip). 100% client-side.</span>
        </div>
        <div class="smw-drop-actions">
          <button id="smw-upload-btn" type="button" class="smw-btn smw-btn-primary">Upload Save File</button>
          <button id="smw-demo-btn" type="button" class="smw-btn">Load Demo Save</button>
        </div>
      </div>

      <div id="smw-error-banner" class="smw-error-banner smw-hidden"></div>

      <!-- Save Slot Selector -->
      <div id="smw-slot-tabs" class="smw-slot-tabs" role="tablist" aria-label="Save file slots"></div>

      <!-- Summary Panel -->
      <section id="smw-summary-panel" class="smw-panel" aria-label="Completion Summary">
        <div class="smw-summary">
          <div class="smw-score-block">
            <span id="smw-score-big" class="smw-score-big">0</span>
            <span class="smw-score-denom">/ 96</span>
          </div>
          <div class="smw-progress-col">
            <div class="smw-progress-track">
              <div id="smw-progress-fill" class="smw-progress-fill" style="width: 0%"></div>
            </div>
            <div id="smw-summary-caption" class="smw-summary-caption"></div>
          </div>
          <div id="smw-switches" class="smw-switches" aria-label="Switch Palaces"></div>
        </div>
      </section>

      <!-- Missing Exits Spotlight -->
      <section id="smw-missing-panel" class="smw-panel" aria-label="Missing Exits">
        <div class="smw-panel-header">
          <div class="smw-panel-title-group">
            <h2 class="smw-panel-title">Missing Exits</h2>
            <span id="smw-missing-badge" class="smw-badge">0 remaining</span>
          </div>
          <div style="display:flex; align-items:center; gap:10px; font-size:0.75rem; color:var(--smw-text-muted);">
            <span style="display:inline-flex; align-items:center; gap:5px;"><span class="smw-ow-dot red"></span>2-exit level</span>
            <span style="display:inline-flex; align-items:center; gap:5px;"><span class="smw-ow-dot yellow"></span>1-exit level</span>
          </div>
        </div>
        <div id="smw-missing-list" class="smw-missing-list"></div>
      </section>

      <!-- All 9 Worlds Checklist -->
      <section class="smw-panel" aria-label="World-by-World Exit Checklist">
        <div class="smw-panel-header">
          <div class="smw-panel-title-group">
            <h2 class="smw-panel-title">All 9 Worlds</h2>
            <span id="smw-worlds-badge" class="smw-badge">96 exits total</span>
          </div>
          <div class="smw-filter-bar">
            <input id="smw-search" type="search" class="smw-search-input" placeholder="Filter level name…" aria-label="Filter levels" />
            <div id="smw-filter-seg" class="smw-segmented" role="group" aria-label="Exit filter">
              <button type="button" data-filter="all" class="is-active">All</button>
              <button type="button" data-filter="missing">Missing</button>
              <button type="button" data-filter="secret">Secrets</button>
            </div>
          </div>
        </div>
        <div id="smw-worlds-grid" class="smw-worlds-grid"></div>
      </section>

      <!-- Savestate Offset & Technical Inspector -->
      <details id="smw-advanced" class="smw-panel">
        <summary class="smw-panel-header" style="cursor:pointer; list-style:none;">
          <div class="smw-panel-title-group">
            <h2 class="smw-panel-title">Savestate Offset &amp; Overworld Path Inspector</h2>
            <span id="smw-tech-badge" class="smw-badge">—</span>
          </div>
          <span style="font-size:0.8rem; color:var(--smw-text-muted);">Expand ▸</span>
        </summary>
        <div class="smw-advanced-body">
          <form id="smw-offset-form" class="smw-offset-form">
            <label for="smw-hex-input" style="font-size:0.82rem; font-weight:500;">Custom Hex Offset:</label>
            <input id="smw-hex-input" type="text" class="smw-hex-input" placeholder="e.g. 0x12af0" />
            <button type="submit" class="smw-btn">Apply Offset</button>
            <button id="smw-offset-reset" type="button" class="smw-btn">Auto-Detect</button>
            <span style="font-size:0.76rem; color:var(--smw-text-subtle);">For emulator savestates (e.g. Snes9x <code>0x12af0</code>) if auto-scan misses.</span>
          </form>

          <div id="smw-tech-grid" class="smw-tech-grid"></div>

          <div>
            <div style="font-size:0.82rem; font-weight:600; margin-bottom:6px;">Overworld Tile &amp; Path Differences</div>
            <div id="smw-paths-container"></div>
          </div>
        </div>
      </details>
    </div>
  `;

  const el = {
    fileInput: container.querySelector('#smw-file-input'),
    dropzone: container.querySelector('#smw-dropzone'),
    fileTitle: container.querySelector('#smw-file-title'),
    fileSub: container.querySelector('#smw-file-sub'),
    uploadBtn: container.querySelector('#smw-upload-btn'),
    demoBtn: container.querySelector('#smw-demo-btn'),
    errorBanner: container.querySelector('#smw-error-banner'),
    slotTabs: container.querySelector('#smw-slot-tabs'),
    scoreBig: container.querySelector('#smw-score-big'),
    progressFill: container.querySelector('#smw-progress-fill'),
    summaryCaption: container.querySelector('#smw-summary-caption'),
    switches: container.querySelector('#smw-switches'),
    missingBadge: container.querySelector('#smw-missing-badge'),
    missingList: container.querySelector('#smw-missing-list'),
    worldsBadge: container.querySelector('#smw-worlds-badge'),
    search: container.querySelector('#smw-search'),
    filterSeg: container.querySelector('#smw-filter-seg'),
    worldsGrid: container.querySelector('#smw-worlds-grid'),
    techBadge: container.querySelector('#smw-tech-badge'),
    offsetForm: container.querySelector('#smw-offset-form'),
    hexInput: container.querySelector('#smw-hex-input'),
    offsetReset: container.querySelector('#smw-offset-reset'),
    techGrid: container.querySelector('#smw-tech-grid'),
    pathsContainer: container.querySelector('#smw-paths-container'),
  };

  const state = {
    fileName: 'Demo Save (Super Mario World USA)',
    rawBytes: null,
    wasGzipped: false,
    customOffset: null,
    parsed: null,
    activeSlotIndex: 0,
    filter: 'all', // 'all' | 'missing' | 'secret'
    searchQuery: '',
    isDemo: true,
  };

  function showError(msg) {
    if (!msg) {
      el.errorBanner.classList.add('smw-hidden');
      el.errorBanner.textContent = '';
    } else {
      el.errorBanner.classList.remove('smw-hidden');
      el.errorBanner.textContent = msg;
    }
  }

  function runParse() {
    if (!state.rawBytes) return;
    showError(null);
    try {
      const parsed = parseSMWFile(state.rawBytes, { customOffset: state.customOffset });
      state.parsed = parsed;

      // Pick first non-empty slot by default if current index is out of range or empty
      if (state.activeSlotIndex >= parsed.slots.length) {
        state.activeSlotIndex = 0;
      }
      if (parsed.slots[state.activeSlotIndex]?.isEmpty) {
        const firstActive = parsed.slots.findIndex((s) => !s.isEmpty);
        if (firstActive >= 0) state.activeSlotIndex = firstActive;
      }

      const modeLabel = {
        sram: 'SNES SRAM (.srm)',
        'savestate-auto': 'Savestate (auto-detected)',
        'custom-offset': 'Custom Hex Offset',
        unrecognized: 'Unrecognized format — try Custom Hex Offset below',
      }[parsed.mode] || parsed.mode;

      el.fileTitle.textContent = state.fileName;
      el.fileSub.textContent = `${formatBytes(parsed.fileSize)}${state.wasGzipped ? ' (gunzipped)' : ''} · ${modeLabel}${state.isDemo ? ' · Drop your own .srm file anytime' : ''}`;

      if (parsed.mode === 'unrecognized') {
        showError('Could not automatically recognize a Super Mario World save in this file. If this is an emulator savestate, expand "Savestate Offset" below and enter a hex offset (e.g. 0x12af0).');
      }

      renderAll();
    } catch (err) {
      showError(err.message);
    }
  }

  function getActiveSlot() {
    if (!state.parsed || !state.parsed.slots.length) return null;
    return state.parsed.slots[state.activeSlotIndex] || state.parsed.slots[0];
  }

  function renderSlotTabs() {
    const slots = state.parsed?.slots || [];
    el.slotTabs.innerHTML = '';

    slots.forEach((slot, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = `smw-slot-tab${idx === state.activeSlotIndex ? ' is-active' : ''}${slot.isEmpty ? ' is-empty' : ''}`;
      btn.setAttribute('aria-selected', String(idx === state.activeSlotIndex));

      const scoreLabel = slot.isEmpty ? 'Empty' : slot.isComplete ? '★96' : `${slot.foundCount}/96`;
      const metaLabel = slot.isEmpty
        ? 'No save data'
        : slot.checksum.valid
          ? (slot.source === 'backup' ? 'Backup copy · OK' : 'Checksum OK')
          : `${formatHex(slot.offset, 4)}`;

      btn.innerHTML = `
        <div>
          <div class="smw-slot-name">${escapeHtml(slot.label)}</div>
          <div class="smw-slot-meta">${escapeHtml(metaLabel)}</div>
        </div>
        <div class="smw-slot-score${slot.isComplete ? ' is-complete' : ''}">${scoreLabel}</div>
      `;
      btn.addEventListener('click', () => {
        state.activeSlotIndex = idx;
        renderAll();
      });
      el.slotTabs.appendChild(btn);
    });
  }

  function renderSummary(slot) {
    if (!slot) return;
    const pct = Math.round((slot.foundCount / 96) * 100);
    el.scoreBig.textContent = slot.isComplete ? '★96' : String(slot.foundCount);
    el.scoreBig.classList.toggle('is-complete', slot.isComplete);
    el.progressFill.style.width = `${pct}%`;
    el.progressFill.classList.toggle('is-complete', slot.isComplete);

    const secretRemaining = slot.missingExits.filter((e) => e.exit === 'secret').length;
    const worldsDone = slot.worlds.filter((w) => w.missing === 0).length;

    if (slot.isEmpty) {
      el.summaryCaption.innerHTML = '<span>This save slot is empty. Select another slot above or drop your .srm file.</span>';
    } else if (slot.isComplete) {
      el.summaryCaption.innerHTML = `
        <span class="smw-badge smw-badge-good">100% Complete</span>
        <span>All 96 exits cleared across all 9 worlds!</span>
      `;
    } else {
      el.summaryCaption.innerHTML = `
        <span><strong>${slot.remainingCount}</strong> ${slot.remainingCount === 1 ? 'exit' : 'exits'} remaining (${secretRemaining} secret)</span>
        <span>·</span>
        <span>${worldsDone}/9 worlds complete</span>
        ${slot.countMismatch ? `<span class="smw-badge smw-badge-missing">Counter byte: ${slot.recordedCount} vs ${slot.foundCount} bits</span>` : ''}
      `;
    }

    const switchOrder = [
      { key: 'yellow', label: 'Yellow' },
      { key: 'green', label: 'Green' },
      { key: 'red', label: 'Red' },
      { key: 'blue', label: 'Blue' },
    ];
    el.switches.innerHTML = switchOrder.map((sw) => {
      const on = !slot.isEmpty && slot.switches[sw.key];
      return `
        <span class="smw-switch-pill${on ? ' is-on' : ''}" data-color="${sw.key}" title="${sw.label} Switch Palace: ${on ? 'Activated' : 'Not yet hit'}">
          <span class="smw-switch-dot"></span>
          ${sw.label}
        </span>
      `;
    }).join('');
  }

  function renderMissingExits(slot) {
    if (!slot) return;
    el.missingBadge.textContent = `${slot.remainingCount} remaining`;
    el.missingBadge.className = `smw-badge ${slot.isComplete ? 'smw-badge-good' : 'smw-badge-missing'}`;

    if (slot.isEmpty) {
      el.missingList.innerHTML = '<div class="smw-complete-banner" style="color:var(--smw-text-muted);">Empty save slot — pick another slot above to inspect missing exits.</div>';
      return;
    }

    if (slot.isComplete) {
      el.missingList.innerHTML = '<div class="smw-complete-banner">★96 — Every single exit in Super Mario World is cleared!</div>';
      return;
    }

    // Cap inline spotlight cleanly if an early save is missing 80+ exits (still browseable by world below)
    const maxSpotlight = 24;
    const shown = slot.missingExits.slice(0, maxSpotlight);

    el.missingList.innerHTML = shown.map((ex) => {
      const world = WORLD_MAP[ex.world];
      const dotClass = ex.hasSecret ? 'red' : 'yellow';
      const exitBadge = ex.exit === 'secret'
        ? '<span class="smw-badge smw-badge-secret">Secret Exit</span>'
        : '<span class="smw-badge">Normal Exit</span>';
      return `
        <div class="smw-exit-card">
          <div class="smw-exit-row">
            <div class="smw-exit-left">
              <span class="smw-ow-dot ${dotClass}" title="${ex.hasSecret ? '2-exit level (Red Dot)' : '1-exit level (Yellow Dot)'}"></span>
              <span class="smw-world-tag">${escapeHtml(world.short)}</span>
              <span class="smw-exit-name">${escapeHtml(ex.level)}</span>
            </div>
            <div class="smw-exit-tags">
              ${exitBadge}
              <span class="smw-badge">${formatHex(ex.eventId)}</span>
            </div>
          </div>
          ${ex.tip ? `<div class="smw-exit-tip">${escapeHtml(ex.tip)}</div>` : ''}
        </div>
      `;
    }).join('');

    if (slot.missingExits.length > maxSpotlight) {
      const extra = document.createElement('div');
      extra.style.cssText = 'font-size:0.8rem; color:var(--smw-text-muted); padding:4px 2px;';
      extra.textContent = `Showing first ${maxSpotlight} of ${slot.missingExits.length} missing exits — browse all 9 worlds below.`;
      el.missingList.appendChild(extra);
    }
  }

  function renderWorlds(slot) {
    if (!slot) return;
    const q = state.searchQuery.trim().toLowerCase();
    let totalShown = 0;

    el.worldsGrid.innerHTML = '';

    for (const w of slot.worlds) {
      const filtered = w.exits.filter((ex) => {
        if (state.filter === 'missing' && ex.cleared) return false;
        if (state.filter === 'secret' && ex.exit !== 'secret') return false;
        if (q && !ex.level.toLowerCase().includes(q) && !w.name.toLowerCase().includes(q)) return false;
        return true;
      });

      if (filtered.length === 0) continue;
      totalShown += filtered.length;

      const details = document.createElement('details');
      details.className = 'smw-world-details';
      // Auto-expand worlds with missing exits when filtering by missing or searching
      if (state.filter === 'missing' || q.length > 0 || (w.missing > 0 && slot.remainingCount <= 12)) {
        details.open = true;
      }

      const pct = Math.round((w.cleared / w.total) * 100);
      const isDone = w.missing === 0;

      const rowsHtml = filtered.map((ex) => `
        <div class="smw-check-row${ex.cleared ? ' is-cleared' : ''}">
          <div class="smw-exit-left">
            <span class="smw-check-status ${ex.cleared ? 'done' : 'miss'}">${ex.cleared ? '✓' : '✕'}</span>
            <span class="smw-ow-dot ${ex.hasSecret ? 'red' : 'yellow'}"></span>
            <span>${escapeHtml(ex.level)}</span>
          </div>
          <div class="smw-exit-tags">
            ${ex.exit === 'secret' ? '<span class="smw-badge smw-badge-secret">Secret</span>' : '<span class="smw-badge">Normal</span>'}
            <span class="smw-badge">${formatHex(ex.eventId)}</span>
          </div>
        </div>
      `).join('');

      details.innerHTML = `
        <summary class="smw-world-summary">
          <div class="smw-world-summary-left">
            <span class="smw-world-tag">${escapeHtml(w.short)}</span>
            <span class="smw-world-title">${escapeHtml(w.name)}</span>
          </div>
          <div class="smw-world-summary-right">
            <div class="smw-mini-bar"><div class="smw-mini-bar-fill${isDone ? ' is-done' : ''}" style="width:${pct}%"></div></div>
            <span class="smw-badge${isDone ? ' smw-badge-good' : ''}">${w.cleared} / ${w.total}</span>
          </div>
        </summary>
        <div class="smw-world-exits">${rowsHtml}</div>
      `;
      el.worldsGrid.appendChild(details);
    }

    el.worldsBadge.textContent = `${totalShown} ${totalShown === 1 ? 'exit' : 'exits'} shown`;
    if (totalShown === 0) {
      el.worldsGrid.innerHTML = '<div style="padding:14px; text-align:center; color:var(--smw-text-muted); font-size:0.84rem;">No exits match the current filter.</div>';
    }
  }

  function renderTechnical(slot) {
    if (!slot) return;
    el.techBadge.textContent = `Offset ${formatHex(slot.offset, 4)} · ${slot.checksum.valid ? 'Checksum OK' : 'No checksum'}`;

    el.techGrid.innerHTML = `
      <div class="smw-tech-item">
        <span class="smw-tech-label">Slot Offset</span>
        ${formatHex(slot.offset, 4)} (${slot.source})
      </div>
      <div class="smw-tech-item">
        <span class="smw-tech-label">SRAM Checksum</span>
        ${slot.checksum.valid ? `Valid (${formatHex(slot.checksum.stored, 4)})` : `Stored ${formatHex(slot.checksum.stored, 4)} / Exp ${formatHex(slot.checksum.expected, 4)}`}
      </div>
      <div class="smw-tech-item">
        <span class="smw-tech-label">Exit Counter (0x8C)</span>
        ${slot.recordedCount} recorded · ${slot.foundCount} event bits
      </div>
      <div class="smw-tech-item">
        <span class="smw-tech-label">Missing Map Paths</span>
        ${slot.missingPaths.length} tile(s)
      </div>
    `;

    if (slot.missingPaths.length === 0) {
      el.pathsContainer.innerHTML = '<span style="font-size:0.8rem; color:var(--smw-good);">All overworld level flags &amp; directional paths match a 100% save.</span>';
    } else {
      const items = slot.missingPaths.slice(0, 30).map((p) =>
        `<li><strong>${escapeHtml(p.name)}</strong> (${formatHex(p.tileIndex)}) — ${escapeHtml(p.reasons.join('; '))}</li>`
      ).join('');
      const more = slot.missingPaths.length > 30 ? `<li style="list-style:none;">…and ${slot.missingPaths.length - 30} more</li>` : '';
      el.pathsContainer.innerHTML = `<ul class="smw-paths-list">${items}${more}</ul>`;
    }
  }

  function renderAll() {
    renderSlotTabs();
    const slot = getActiveSlot();
    renderSummary(slot);
    renderMissingExits(slot);
    renderWorlds(slot);
    renderTechnical(slot);
  }

  async function loadFile(file) {
    if (!file) return;
    try {
      const ab = await file.arrayBuffer();
      const { bytes, wasGzipped } = await maybeGunzip(new Uint8Array(ab));
      state.fileName = file.name;
      state.rawBytes = bytes;
      state.wasGzipped = wasGzipped;
      state.customOffset = null;
      state.activeSlotIndex = 0;
      state.isDemo = false;
      el.hexInput.value = '';
      runParse();
    } catch (err) {
      showError(`Could not read "${file.name}": ${err.message}`);
    }
  }

  function loadDemo() {
    state.fileName = 'Demo Save (Super Mario World USA.srm)';
    state.rawBytes = createDemoSram();
    state.wasGzipped = false;
    state.customOffset = null;
    state.activeSlotIndex = 0;
    state.isDemo = true;
    el.hexInput.value = '';
    runParse();
  }

  // Wire File Upload & Drag-Drop
  el.uploadBtn.addEventListener('click', () => el.fileInput.click());
  el.demoBtn.addEventListener('click', loadDemo);
  el.fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      loadFile(e.target.files[0]);
    }
    el.fileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach((ev) => {
    el.dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      el.dropzone.classList.add('is-dragover');
    });
  });
  ['dragleave', 'drop'].forEach((ev) => {
    el.dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      el.dropzone.classList.remove('is-dragover');
    });
  });
  el.dropzone.addEventListener('drop', (e) => {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      loadFile(e.dataTransfer.files[0]);
    }
  });

  // Wire World Filters & Search
  el.filterSeg.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      el.filterSeg.querySelectorAll('button').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.filter = btn.dataset.filter;
      renderWorlds(getActiveSlot());
    });
  });

  el.search.addEventListener('input', () => {
    state.searchQuery = el.search.value;
    renderWorlds(getActiveSlot());
  });

  // Wire Custom Hex Offset Form
  el.offsetForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const parsedOff = parseHexInput(el.hexInput.value);
    if (Number.isNaN(parsedOff)) {
      showError('Invalid hex offset — enter a hex number like 0x12af0 or 0x00.');
      return;
    }
    state.customOffset = parsedOff;
    state.activeSlotIndex = 0;
    runParse();
  });

  el.offsetReset.addEventListener('click', () => {
    el.hexInput.value = '';
    state.customOffset = null;
    state.activeSlotIndex = 0;
    runParse();
  });

  if (autoLoadDemo) {
    loadDemo();
  }

  return { loadDemo };
}
