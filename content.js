// content.js - the chaos engine v2
// 7 tools, defensive DOM handling, works on gmail/facebook/whatever
// if this crashes your browser you deserve it

(function () {
  'use strict';

  if (window.__pagepocalypse_v2_loaded) return;
  window.__pagepocalypse_v2_loaded = true;

  // ---- DEFAULT TROLL FACE ----
  // fallback emoji-style inline svg if no custom image and no bundled image
  const TROLL_FACE_FALLBACK = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='48' fill='%23f0c040' stroke='%23000' stroke-width='3'/%3E%3Cellipse cx='35' cy='42' rx='10' ry='13' fill='%23fff' stroke='%23000' stroke-width='2'/%3E%3Cellipse cx='65' cy='42' rx='10' ry='13' fill='%23fff' stroke='%23000' stroke-width='2'/%3E%3Ccircle cx='37' cy='45' r='5' fill='%23000'/%3E%3Ccircle cx='67' cy='45' r='5' fill='%23000'/%3E%3Ccircle cx='39' cy='43' r='2' fill='%23fff'/%3E%3Ccircle cx='69' cy='43' r='2' fill='%23fff'/%3E%3Cellipse cx='50' cy='72' rx='22' ry='12' fill='%23000'/%3E%3Cellipse cx='50' cy='68' rx='18' ry='9' fill='%23f0c040'/%3E%3Cpath d='M28 68 Q50 84 72 68' fill='%23000'/%3E%3Cpath d='M22 30 Q32 20 42 29' stroke='%23000' stroke-width='3' fill='none'/%3E%3Cpath d='M58 29 Q68 20 78 30' stroke='%23000' stroke-width='3' fill='none'/%3E%3C/svg%3E`;

  // get extension url for bundled default image
  function getExtensionTrollUrl() {
    try {
      return chrome.runtime.getURL('troll_default.png');
    } catch(e) {
      return TROLL_FACE_FALLBACK;
    }
  }

  // state for all tools
  const state = {
    toolbarVisible: false,
    spinActive: false,
    comicActive: false,
    trollActive: false,
    gravityActive: false,
    mirrorActive: false,
    eyeballActive: false,
    trollFaceUrl: null, // set from storage or upload
  };

  // weakmap tracks spin level per element
  const spinMap = new WeakMap();

  // style tags we inject
  let comicStyleEl = null;
  let trollCursorStyleEl = null;
  let comicBubblesInterval = null;

  // troll click handler ref
  let trollClickHandler = null;

  // gravity interval
  let gravityInterval = null;

  // eyeball elements and mousemove handler
  let eyeballs = [];
  let eyeballMouseHandler = null;

  // spin event handler refs
  let spinOverHandler = null;
  let spinOutHandler = null;
  let spinClickHandler = null;

  // sidebar element
  let sidebar = null;

  // ---- LOAD SAVED TROLL FACE ----
  function loadTrollFace(cb) {
    try {
      chrome.storage.local.get(['customTrollFace'], function(result) {
        if (result && result.customTrollFace) {
          state.trollFaceUrl = result.customTrollFace;
        } else {
          state.trollFaceUrl = getExtensionTrollUrl();
        }
        if (cb) cb();
      });
    } catch(e) {
      state.trollFaceUrl = TROLL_FACE_FALLBACK;
      if (cb) cb();
    }
  }

  // ---- BUILD TOOLBAR ----

  function buildToolbar() {
    if (sidebar && document.body.contains(sidebar)) {
      sidebar.style.display = 'flex';
      state.toolbarVisible = true;
      return;
    }

    sidebar = document.createElement('div');
    sidebar.id = 'pagepocalypse-sidebar';

    // header
    const header = document.createElement('div');
    header.className = 'pp-header';
    header.innerHTML = `<span class="pp-skull">💀</span><div class="pp-logo">PAGE-<br>POCALYPSE</div>`;

    // buttons area
    const buttons = document.createElement('div');
    buttons.className = 'pp-buttons';

    // define each tool button: id, emoji, label, handler
    const tools = [
      { id: 'pp-cage',    icon: '🐦', label: 'Cage-ify',      fn: doCageify,       toggle: false },
      { id: 'pp-spin',    icon: '🌀', label: 'Spin Doctor',   fn: toggleSpin,      toggle: true  },
      { id: 'pp-comic',   icon: '💬', label: 'Comic Anarchy', fn: toggleComic,     toggle: true  },
      { id: 'pp-troll',   icon: '😂', label: 'Troll Stamp',   fn: toggleTroll,     toggle: true  },
      { id: 'pp-gravity', icon: '⬇️', label: 'GRAVITY',       fn: toggleGravity,   toggle: true  },
      { id: 'pp-mirror',  icon: '🪞', label: 'Mirror World',  fn: toggleMirror,    toggle: true  },
      { id: 'pp-eyeball', icon: '👁️', label: 'Eyeballs',      fn: toggleEyeballs,  toggle: true  },
    ];

    tools.forEach(t => {
      const btn = document.createElement('button');
      btn.className = 'pp-btn';
      btn.id = t.id;
      btn.innerHTML = `<span class="pp-icon">${t.icon}</span>${t.label}`;
      btn.title = t.label;
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        t.fn();
      });
      buttons.appendChild(btn);
    });

    // footer with reset + hide
    const footer = document.createElement('div');
    footer.className = 'pp-footer';

    const resetBtn = document.createElement('button');
    resetBtn.className = 'pp-reset-btn';
    resetBtn.textContent = '💣 RESET ALL';
    resetBtn.addEventListener('click', function(e) { e.stopPropagation(); resetAll(); });

    const hideBtn = document.createElement('button');
    hideBtn.className = 'pp-hide-btn';
    hideBtn.textContent = '✕ hide';
    hideBtn.addEventListener('click', function(e) { e.stopPropagation(); hideToolbar(); });

    footer.appendChild(resetBtn);
    footer.appendChild(hideBtn);

    sidebar.appendChild(header);
    sidebar.appendChild(buttons);
    sidebar.appendChild(footer);

    try {
      document.body.appendChild(sidebar);
    } catch(e) {
      document.documentElement.appendChild(sidebar);
    }

    state.toolbarVisible = true;
  }

  function hideToolbar() {
    if (sidebar) {
      sidebar.style.display = 'none';
      state.toolbarVisible = false;
    }
  }

  // ---- HELPER: don't mess with our sidebar ----
  function isOurs(el) {
    return sidebar && (sidebar === el || sidebar.contains(el));
  }

  function setBtnState(id, active) {
    const btn = document.getElementById(id);
    if (!btn) return;
    if (active) btn.classList.add('pp-active');
    else btn.classList.remove('pp-active');
  }

  // ---- TOOL 1: CAGE-IFY ----

  function doCageify() {
    try {
      const imgs = document.querySelectorAll('img');
      imgs.forEach((img, i) => {
        try {
          if (img.classList.contains('pagepocalypse-troll-stamp')) return;
          if (isOurs(img)) return;
          if (!img.dataset.ppOrig) img.dataset.ppOrig = img.src;
          const w = Math.max(img.offsetWidth || 200, 80);
          const h = Math.max(img.offsetHeight || 200, 80);
          // vary cage query so each is a different cage shot
          img.src = `https://www.placecage.com/c/${w}/${h}?pp=${i}`;
          img.removeAttribute('srcset');
        } catch(e) {}
      });
      // flash the button as feedback
      const btn = document.getElementById('pp-cage');
      if (btn) {
        btn.classList.add('pp-active');
        setTimeout(() => btn.classList.remove('pp-active'), 500);
      }
      // pop a sound effect word
      spawnSfx('CAGE\'D!');
    } catch(e) {}
  }

  // ---- TOOL 2: SPIN DOCTOR ----

  function toggleSpin() {
    state.spinActive = !state.spinActive;
    setBtnState('pp-spin', state.spinActive);

    if (state.spinActive) {
      spinOverHandler = function(e) {
        const el = e.target;
        if (isOurs(el)) return;
        if (el === document.body || el === document.documentElement) return;
        if (!spinMap.has(el)) {
          spinMap.set(el, 0);
          try { el.classList.add('pagepocalypse-spin'); } catch(e2) {}
        }
      };
      spinOutHandler = function(e) {
        // only unspin if not clicked (speed 0)
        const el = e.target;
        if ((spinMap.get(el) || 0) === 0) {
          try { el.classList.remove('pagepocalypse-spin'); } catch(e2) {}
          spinMap.delete(el);
        }
      };
      spinClickHandler = function(e) {
        const el = e.target;
        if (isOurs(el)) return;
        const level = (spinMap.get(el) || 0) + 1;
        spinMap.set(el, level % 4);
        try {
          el.classList.remove('pagepocalypse-spin', 'pagepocalypse-spin-fast', 'pagepocalypse-spin-ludicrous');
          if (level % 4 === 1) el.classList.add('pagepocalypse-spin');
          else if (level % 4 === 2) el.classList.add('pagepocalypse-spin-fast');
          else if (level % 4 === 3) el.classList.add('pagepocalypse-spin-ludicrous');
          // 0 = stopped
        } catch(e2) {}
      };
      document.addEventListener('mouseover', spinOverHandler, true);
      document.addEventListener('mouseout', spinOutHandler, true);
      document.addEventListener('click', spinClickHandler, true);
    } else {
      document.removeEventListener('mouseover', spinOverHandler, true);
      document.removeEventListener('mouseout', spinOutHandler, true);
      document.removeEventListener('click', spinClickHandler, true);
      // remove all spin classes
      try {
        document.querySelectorAll('.pagepocalypse-spin,.pagepocalypse-spin-fast,.pagepocalypse-spin-ludicrous')
          .forEach(el => {
            try {
              el.classList.remove('pagepocalypse-spin','pagepocalypse-spin-fast','pagepocalypse-spin-ludicrous');
            } catch(e) {}
          });
      } catch(e) {}
    }
  }

  // ---- TOOL 3: COMIC ANARCHY ----
  // comic sans + pink + bold + floating speech bubbles + sound effects

  const COMIC_PHRASES = [
    'LOL!', 'OMG!', 'WTF!', 'ROFL!', 'YOLO!', 'BRUH!', 'NO WAY!',
    'LITERALLY!', 'SAME!', '💀💀💀', 'NOT ME!', 'PERIODT!',
    'DEAD 😭', 'AYO!', 'SHEESH!', 'BIG L!', 'SLAY!', 'BESTIE!',
    'ON GOD!', 'BUSSIN!', 'NO CAP!', 'FR FR!', 'LOWKEY THO',
  ];

  function toggleComic() {
    state.comicActive = !state.comicActive;
    setBtnState('pp-comic', state.comicActive);

    if (state.comicActive) {
      // inject the style
      if (!comicStyleEl) {
        comicStyleEl = document.createElement('style');
        comicStyleEl.id = 'pagepocalypse-comic-style';
        comicStyleEl.textContent = `
          *:not(#pagepocalypse-sidebar):not(#pagepocalypse-sidebar *):not(.pagepocalypse-bubble):not(.pagepocalypse-sfx) {
            font-family: 'Comic Sans MS', 'Comic Sans', cursive !important;
            color: deeppink !important;
            font-weight: bold !important;
            text-shadow: 1px 1px 0 rgba(0,0,0,0.2) !important;
          }
          body:not(#pagepocalypse-sidebar) {
            background-color: #fff9fb !important;
          }
        `;
        try { (document.head || document.documentElement).appendChild(comicStyleEl); } catch(e) {}
      }

      // start spawning random speech bubbles and sfx around the page
      spawnSfx('POW!');
      comicBubblesInterval = setInterval(spawnRandomBubble, 1800);

    } else {
      if (comicStyleEl) { try { comicStyleEl.remove(); } catch(e) {} comicStyleEl = null; }
      if (comicBubblesInterval) { clearInterval(comicBubblesInterval); comicBubblesInterval = null; }
      // remove lingering bubbles
      try {
        document.querySelectorAll('.pagepocalypse-bubble,.pagepocalypse-sfx')
          .forEach(el => { try { el.remove(); } catch(e2) {} });
      } catch(e) {}
    }
  }

  function spawnRandomBubble() {
    if (!state.comicActive) return;
    try {
      const bubble = document.createElement('div');
      bubble.className = 'pagepocalypse-bubble';
      bubble.textContent = COMIC_PHRASES[Math.floor(Math.random() * COMIC_PHRASES.length)];
      // random position on screen but keep away from sidebar
      const x = Math.random() * (window.innerWidth - 250);
      const y = 60 + Math.random() * (window.innerHeight - 200);
      bubble.style.left = x + 'px';
      bubble.style.top = y + 'px';
      document.body.appendChild(bubble);
      // auto-remove after 2.5s
      setTimeout(() => { try { bubble.remove(); } catch(e) {} }, 2500);
    } catch(e) {}
  }

  function spawnSfx(text) {
    try {
      const sfx = document.createElement('div');
      sfx.className = 'pagepocalypse-sfx';
      sfx.textContent = text;
      sfx.style.left = (80 + Math.random() * (window.innerWidth - 300)) + 'px';
      sfx.style.top = (80 + Math.random() * (window.innerHeight - 200)) + 'px';
      document.body.appendChild(sfx);
      setTimeout(() => { try { sfx.remove(); } catch(e) {} }, 1200);
    } catch(e) {}
  }

  // ---- TOOL 4: TROLL STAMP ----

  function toggleTroll() {
    state.trollActive = !state.trollActive;
    setBtnState('pp-troll', state.trollActive);

    if (state.trollActive) {
      // inject cursor style
      trollCursorStyleEl = document.createElement('style');
      trollCursorStyleEl.id = 'pp-troll-cursor';
      const cursorUrl = state.trollFaceUrl || TROLL_FACE_FALLBACK;
      trollCursorStyleEl.textContent = `
        *:not(#pagepocalypse-sidebar):not(#pagepocalypse-sidebar *) {
          cursor: url('${cursorUrl}') 32 32, crosshair !important;
        }
      `;
      try { (document.head || document.documentElement).appendChild(trollCursorStyleEl); } catch(e) {}

      trollClickHandler = function(e) {
        if (isOurs(e.target)) return;
        try {
          const img = document.createElement('img');
          img.src = state.trollFaceUrl || TROLL_FACE_FALLBACK;
          img.className = 'pagepocalypse-troll-stamp';
          img.alt = 'problem?';
          img.style.left = (e.clientX - 32) + 'px';
          img.style.top = (e.clientY - 32) + 'px';
          document.body.appendChild(img);

          // cap at 60 stamps before removing old ones
          const all = document.querySelectorAll('.pagepocalypse-troll-stamp');
          if (all.length > 60) { try { all[0].remove(); } catch(e2) {} }
        } catch(e) {}
      };
      document.addEventListener('click', trollClickHandler, true);
    } else {
      if (trollCursorStyleEl) { try { trollCursorStyleEl.remove(); } catch(e) {} trollCursorStyleEl = null; }
      if (trollClickHandler) { document.removeEventListener('click', trollClickHandler, true); trollClickHandler = null; }
    }
  }

  // ---- TOOL 5: GRAVITY MODE ----
  // grabs random elements off the page and makes them fall

  function toggleGravity() {
    state.gravityActive = !state.gravityActive;
    setBtnState('pp-gravity', state.gravityActive);

    if (state.gravityActive) {
      spawnSfx('YOINK!');
      gravityInterval = setInterval(dropRandomElement, 400);
    } else {
      clearInterval(gravityInterval);
      gravityInterval = null;
      // restore fallen elements
      try {
        document.querySelectorAll('[data-pp-gravity]').forEach(el => {
          try {
            el.style.cssText = el.dataset.ppGravityOrig || '';
            delete el.dataset.ppGravity;
            delete el.dataset.ppGravityOrig;
          } catch(e) {}
        });
      } catch(e) {}
    }
  }

  function dropRandomElement() {
    if (!state.gravityActive) return;
    try {
      // pick a visible block element that isn't ours
      const candidates = Array.from(document.querySelectorAll('p, h1, h2, h3, img, li, button, a, span, div'))
        .filter(el => {
          if (isOurs(el)) return false;
          if (el.dataset.ppGravity) return false;
          const rect = el.getBoundingClientRect();
          return rect.width > 20 && rect.height > 10 &&
                 rect.top >= 0 && rect.top < window.innerHeight &&
                 rect.left >= 0 && rect.left < window.innerWidth - 120;
        });

      if (!candidates.length) return;
      const el = candidates[Math.floor(Math.random() * Math.min(candidates.length, 20))];

      // save original style
      el.dataset.ppGravity = '1';
      el.dataset.ppGravityOrig = el.style.cssText || '';

      const rect = el.getBoundingClientRect();
      // pull it out of flow and animate it falling
      el.style.cssText = `
        position: fixed !important;
        left: ${rect.left}px !important;
        top: ${rect.top}px !important;
        width: ${rect.width}px !important;
        z-index: 2147483640 !important;
        transition: none !important;
        animation: pp-fall ${0.8 + Math.random() * 1.2}s cubic-bezier(0.4, 0, 1, 1) forwards !important;
        pointer-events: none !important;
      `;

      // remove it after animation
      setTimeout(() => {
        try {
          el.style.cssText = el.dataset.ppGravityOrig || '';
          delete el.dataset.ppGravity;
          delete el.dataset.ppGravityOrig;
        } catch(e) {}
      }, 2200);
    } catch(e) {}
  }

  // ---- TOOL 6: MIRROR WORLD ----
  // flips the whole page horizontally + inverts hue

  function toggleMirror() {
    state.mirrorActive = !state.mirrorActive;
    setBtnState('pp-mirror', state.mirrorActive);

    try {
      if (state.mirrorActive) {
        document.documentElement.style.setProperty('transform', 'scaleX(-1)', 'important');
        document.documentElement.style.setProperty('filter', 'hue-rotate(180deg)', 'important');
        // flip sidebar back so it's still usable
        if (sidebar) {
          sidebar.style.setProperty('transform', 'scaleX(-1)', 'important');
          sidebar.style.setProperty('filter', 'hue-rotate(180deg)', 'important');
        }
        spawnSfx('🪞 FLIP!');
      } else {
        document.documentElement.style.removeProperty('transform');
        document.documentElement.style.removeProperty('filter');
        if (sidebar) {
          sidebar.style.removeProperty('transform');
          sidebar.style.removeProperty('filter');
        }
      }
    } catch(e) {}
  }

  // ---- TOOL 7: EYEBALL FOLLOWERS ----
  // 8 googly eyes that follow the mouse cursor around the screen

  function toggleEyeballs() {
    state.eyeballActive = !state.eyeballActive;
    setBtnState('pp-eyeball', state.eyeballActive);

    if (state.eyeballActive) {
      spawnEyeballs();
      spawnSfx('👁️👁️');
    } else {
      removeEyeballs();
    }
  }

  function spawnEyeballs() {
    // place 8 eyes at fixed positions around the viewport
    const positions = [
      [5,5],[20,5],[40,5],[60,5],[80,5],
      [10,85],[35,90],[65,88]
    ];

    eyeballs = positions.map(([xPct, yPct]) => {
      const eye = document.createElement('div');
      eye.className = 'pagepocalypse-eyeball';
      const pupil = document.createElement('div');
      pupil.className = 'pagepocalypse-eyeball-pupil';
      eye.appendChild(pupil);

      eye.style.left = `${xPct}vw`;
      eye.style.top = `${yPct}vh`;
      eye.style.transform = 'translate(-50%,-50%)';

      try { document.body.appendChild(eye); } catch(e) {}
      return { el: eye, pupil };
    });

    eyeballMouseHandler = function(e) {
      eyeballs.forEach(({ el, pupil }) => {
        try {
          const rect = el.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dx = e.clientX - cx;
          const dy = e.clientY - cy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          // max pupil travel radius = 8px
          const maxR = 8;
          const r = Math.min(dist, maxR);
          const angle = Math.atan2(dy, dx);
          const px = Math.cos(angle) * r;
          const py = Math.sin(angle) * r;
          pupil.style.transform = `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`;
        } catch(e2) {}
      });
    };
    document.addEventListener('mousemove', eyeballMouseHandler);
  }

  function removeEyeballs() {
    eyeballs.forEach(({ el }) => { try { el.remove(); } catch(e) {} });
    eyeballs = [];
    if (eyeballMouseHandler) {
      document.removeEventListener('mousemove', eyeballMouseHandler);
      eyeballMouseHandler = null;
    }
  }

  // ---- RESET ALL ----

  function resetAll() {
    if (state.spinActive) toggleSpin();
    if (state.comicActive) toggleComic();
    if (state.trollActive) toggleTroll();
    if (state.gravityActive) toggleGravity();
    if (state.mirrorActive) toggleMirror();
    if (state.eyeballActive) toggleEyeballs();

    // remove troll stamps
    try { document.querySelectorAll('.pagepocalypse-troll-stamp').forEach(el => el.remove()); } catch(e) {}

    // restore caged images
    try {
      document.querySelectorAll('img[data-pp-orig]').forEach(img => {
        try {
          img.src = img.dataset.ppOrig;
          delete img.dataset.ppOrig;
        } catch(e) {}
      });
    } catch(e) {}

    // show a gloat message
    const btn = document.getElementById('pp-reset');
    if (btn) {
      const orig = btn.textContent;
      btn.textContent = '✅ CLEAN-ISH';
      setTimeout(() => { btn.textContent = orig; }, 1500);
    }
  }

  // ---- MESSAGE LISTENER ----

  chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
    if (message.action === 'TOGGLE_TOOLBAR') {
      if (state.toolbarVisible) {
        hideToolbar();
        sendResponse({ visible: false });
      } else {
        loadTrollFace(() => {
          buildToolbar();
          sendResponse({ visible: true });
        });
      }
      return true; // keep channel open for async
    }

    if (message.action === 'GET_STATUS') {
      sendResponse({ visible: state.toolbarVisible });
      return true;
    }

    if (message.action === 'UPDATE_TROLL_FACE') {
      state.trollFaceUrl = message.dataUrl;
      // if troll is active, update cursor live
      if (state.trollActive && trollCursorStyleEl) {
        trollCursorStyleEl.textContent = `
          *:not(#pagepocalypse-sidebar):not(#pagepocalypse-sidebar *) {
            cursor: url('${message.dataUrl}') 32 32, crosshair !important;
          }
        `;
      }
      sendResponse({ ok: true });
      return true;
    }

    return true;
  });

})();