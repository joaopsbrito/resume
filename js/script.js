// Scripts — João Brito's portfolio

// Preloader: ring fill tracks real load progress (fonts + window load), held open long
// enough for ~2 badge-bounce cycles so the sketch reads as intentional, not a flash.
(function () {
  const loader = document.getElementById('pageLoader');
  if (!loader) return;

  const ring = loader.querySelector('.loader-ring-draw');
  const percentEl = document.getElementById('loaderPercent');
  const jokeEl = document.getElementById('loaderJoke');
  const CIRC = 327; // circumference of the r=52 ring in the SVG, matches stroke-dasharray in the CSS — has to stay in sync by hand, there's no shared source for it
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Jokes are driven by elapsed time, not by % crossed, so a couple of them are always
  // seen even when real progress (cached fonts, fast load) reaches 100% in a handful of ms —
  // otherwise every threshold gets crossed in one frame and only the last one ever renders.
  const JOKES = [
    'sketching the page…',
    'waking up the semicolons…',
    'convincing the divs to behave…',
    'un-inking yesterday’s bugs…',
    'teaching CSS some manners…',
    'borrowing coffee from production…',
  ];
  const FINAL_JOKE = 'ta-da! ✦';
  const JOKE_STEP_MS = reduceMotion ? 350 : 700; // guaranteed dwell time per message
  const MIN_JOKES_TO_SHOW = 3;
  const MIN_VISIBLE_MS = Math.max(3200, JOKE_STEP_MS * MIN_JOKES_TO_SHOW); // badge-bounce runs 1.6s/cycle — this also guarantees ~2 full cycles
  const shownAt = Date.now();
  let lastStageIdx = -1;

  function setJoke(text) {
    if (!jokeEl || jokeEl.textContent === text) return;
    jokeEl.classList.remove('is-changing');
    void jokeEl.offsetWidth; // reflow so the animation replays on every change
    jokeEl.textContent = text;
    jokeEl.classList.add('is-changing');
  }

  let pageLoaded = document.readyState === 'complete';
  window.addEventListener('load', () => { pageLoaded = true; }, { once: true });

  const fonts = document.fonts ? Array.from(document.fonts) : [];
  const totalFonts = fonts.length || 1;
  let fontsLoadedCount = fonts.length ? 0 : 1;
  fonts.forEach((font) => {
    const markLoaded = () => { fontsLoadedCount++; };
    if (font.status === 'loaded') markLoaded();
    else font.loaded.then(markLoaded).catch(markLoaded);
  });

  // fonts weighted heavier (0.7) than the window load event (0.3) — fonts are
  // what actually causes the visible layout jump/flash, load event alone doesn't,
  // so the ring should mostly be "waiting on fonts" rather than "waiting on page"
  function realProgress() {
    const fontsPart = (fontsLoadedCount / totalFonts) * 0.7;
    const loadPart = pageLoaded ? 0.3 : 0;
    return Math.min(1, fontsPart + loadPart);
  }

  let displayed = 0;

  function tick() {
    const elapsed = Date.now() - shownAt;
    const real = realProgress();
    const target = Math.min(real, elapsed / MIN_VISIBLE_MS);

    if (target >= 1) {
      displayed = 1; // snap the last stretch instead of easing into it — no lingering at 99%
    } else {
      // eased toward the target instead of jumping straight to it — real progress
      // arrives in uneven chunks (a font resolves, a chunk arrives) and without
      // easing the ring visibly stutters between those chunks
      displayed += (target - displayed) * 0.15;
    }

    if (ring) ring.style.strokeDashoffset = String(CIRC * (1 - displayed));
    const pct = Math.round(displayed * 100);
    if (percentEl) percentEl.textContent = pct + '%';

    if (jokeEl) {
      const showFinal = real >= 1 && elapsed >= MIN_VISIBLE_MS;
      const bucket = Math.min(JOKES.length - 1, Math.floor(elapsed / JOKE_STEP_MS));
      const idx = showFinal ? JOKES.length : bucket;
      if (idx !== lastStageIdx) {
        lastStageIdx = idx;
        const text = showFinal ? FINAL_JOKE : JOKES[bucket];
        if (reduceMotion) jokeEl.textContent = text;
        else setJoke(text);
      }
    }

    const readyToClose = real >= 1 && elapsed >= MIN_VISIBLE_MS && displayed >= 1;
    if (readyToClose) {
      loader.classList.add('is-hidden');
      document.body.classList.remove('is-loading');
      loader.addEventListener('transitionend', () => loader.remove(), { once: true });
      return;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

// Block right-click + common DevTools shortcuts (deterrent only, not real protection)
// anyone can still open DevTools through the browser menu — this just stops the
// casual "view source" click, not someone who actually wants in
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dragstart', (e) => {
  if (e.target.tagName === 'IMG') e.preventDefault(); // no drag-out-to-save on images
});
document.addEventListener('keydown', (e) => {
  const key = e.key.toUpperCase();
  // I/J/C = Chromium/Edge/Safari inspector+console shortcuts, K = Firefox console
  const blockedCombo = (e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'J', 'C', 'K'].includes(key);
  const blockedViewSource = (e.ctrlKey || e.metaKey) && key === 'U';
  if (key === 'F12' || blockedCombo || blockedViewSource) {
    e.preventDefault();
  }
});

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();

// Scroll progress bar + navbar state
const progressBar = document.getElementById('progressBar');
const navbar = document.getElementById('navbar');

function onScroll() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  progressBar.style.width = pct + '%';

  // 40px so the navbar doesn't shrink on the tiny bounce-scroll some trackpads/mice
  // fire right at the top of the page — it needs a real scroll, not a twitch
  navbar.classList.toggle('scrolled', scrollTop > 40);
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobile menu toggle
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');

burger.addEventListener('click', () => {
  burger.classList.toggle('open');
  navLinks.classList.toggle('open');
});

document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', () => {
    burger.classList.remove('open');
    navLinks.classList.remove('open');
  });
});

// Active nav link on scroll
const sections = document.querySelectorAll('main section[id]');
const navItems = document.querySelectorAll('.nav-link');

const navObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navItems.forEach(item => {
        item.classList.toggle('active', item.getAttribute('href') === '#' + entry.target.id);
      });
    }
  });
// margins pushed way in so the "active" section flips near mid-screen, not the
// moment a section's top edge appears — otherwise Experience lights up while
// you're still reading About
}, { rootMargin: '-40% 0px -55% 0px' });

sections.forEach(sec => navObserver.observe(sec));

// Reveal on scroll
const revealEls = document.querySelectorAll('.reveal, .reveal-pop');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
// 0.15 not 0 — fire a beat before the card is fully on screen so the fade-in
// finishes roughly when it reaches reading position, instead of finishing late
}, { threshold: 0.15 });

revealEls.forEach(el => revealObserver.observe(el));

// Download dropdown menu
const dlBtn = document.getElementById('dlBtn');
const dlMenu = document.getElementById('dlMenu');
const dlWrap = dlBtn.closest('.dl-wrap');

dlBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  dlWrap.classList.toggle('open');
});
document.addEventListener('click', (e) => {
  if (!dlWrap.contains(e.target)) dlWrap.classList.remove('open');
});

// Typed role text effect
// added "OutSystems Specialist" after the Montepio gig, felt weird leaving it out
const roles = [
  'Full-Stack Developer',
  'OutSystems Specialist',
  'Problem Solver'
];
const typedEl = document.getElementById('typed');
let roleIndex = 0, charIndex = 0, deleting = false;

function typeLoop() {
  const current = roles[roleIndex];
  if (!deleting) {
    charIndex++;
    typedEl.textContent = current.slice(0, charIndex);
    if (charIndex === current.length) {
      deleting = true;
      // 1600ms hold on the finished word — long enough to actually read it,
      // short enough that it doesn't feel stuck before it starts backspacing
      setTimeout(typeLoop, 1600);
      return;
    }
  } else {
    charIndex--;
    typedEl.textContent = current.slice(0, charIndex);
    if (charIndex === 0) {
      deleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
    }
  }
  // deleting faster than typing just feels more natural, don't change this ratio
  setTimeout(typeLoop, deleting ? 40 : 80);
}
typeLoop();

// Back to top
document.getElementById('toTop').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Smooth scroll with navbar offset for in-page links
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', function (e) {
    const targetId = this.getAttribute('href');
    if (targetId.length < 2) return;
    const target = document.querySelector(targetId);
    if (!target) return;
    e.preventDefault();
    const offset = 80; // clears the fixed navbar so the section heading doesn't land tucked underneath it
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

// Custom ink cursor — one soft blob that trails the pointer and squashes into
// the direction of travel, like a drop of ink dragged across paper
const inkCursor = document.getElementById('inkCursor');
const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (hasFinePointer && inkCursor) {
  let curX = 0, curY = 0, mouseX = 0, mouseY = 0, hoverScale = 1, targetHoverScale = 1;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function cursorLoop() {
    const dx = mouseX - curX;
    const dy = mouseY - curY;
    // 0.16 lag makes the blob trail rather than snap to the pointer — any lower
    // and it feels laggy/broken, any higher and the ink-drop illusion disappears
    curX += dx * 0.16;
    curY += dy * 0.16;

    hoverScale += (targetHoverScale - hoverScale) * 0.2;

    // speed capped at 0.6 so a fast flick across the screen doesn't turn the
    // blob into a thin line — it's stretch, not a comet tail
    const speed = Math.min(Math.hypot(dx, dy) * 0.05, 0.6);
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
    const stretch = (1 + speed) * hoverScale;
    const squeeze = hoverScale / (1 + speed);

    inkCursor.style.transform =
      `translate(${curX}px, ${curY}px) rotate(${angle}deg) scale(${stretch}, ${squeeze}) rotate(${-angle}deg)`;

    requestAnimationFrame(cursorLoop);
  }

  cursorLoop();

  // 2.2x on hover — big enough to read as "you can click this" without the
  // blob swallowing the text underneath it on the smaller tags
  document.querySelectorAll('a, button, .tag, .skill-group, .tl-card, .edu-card, .contact-card').forEach(el => {
    el.addEventListener('mouseenter', () => { targetHoverScale = 2.2; });
    el.addEventListener('mouseleave', () => { targetHoverScale = 1; });
  });
}

// Touch-ink — mobile's answer to the desktop ink-cursor: since touch has no
// hovering pointer to trail, a tap leaves a same-family ink splash exactly
// where the finger lands, and a swipe leaves a stretched smear in that
// direction. Also doubles as universal click feedback on desktop: every
// pointerdown, on empty space or on an element, gets a visible reaction at
// that exact point.
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  function spawn(className, x, y, rotDeg, life) {
    const el = document.createElement('div');
    el.className = className;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.setProperty('--rot', rotDeg + 'deg');
    document.body.appendChild(el);
    setTimeout(() => el.remove(), life);
  }

  document.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return; // right/middle click stay silent — no reaction to invite on a context-menu attempt
    const jitter = (Math.random() - 0.5) * 30; // slight random tilt so splashes don't look stamped from a template
    spawn('ink-splash', e.clientX, e.clientY, jitter, 600);

    const target = e.target.closest('a, button, .tag, .skill-group, .tl-card, .edu-card, .contact-card, .strength-item');
    if (target) {
      target.classList.add('is-pressed');
      setTimeout(() => target.classList.remove('is-pressed'), 160);
    }
  }, { passive: true });

  // Swipe smear is touch-only — a fine pointer already gets the dragging
  // ink-cursor blob below, it doesn't need a second trail effect.
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  if (!isCoarse) return;

  let startX = 0, startY = 0, lastSmear = 0;
  document.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    startX = t.clientX; startY = t.clientY;
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    const now = Date.now();
    if (now - lastSmear < 120) return; // throttled so swipes read as discrete ink drags, not a continuous smear
    const t = e.touches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    const dist = Math.hypot(dx, dy);
    if (dist < 18) return; // ignore tiny jitter, only react to a real swipe up/down
    lastSmear = now;
    const angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    spawn('ink-smear', t.clientX, t.clientY, angle, 450);
    startX = t.clientX; startY = t.clientY;
  }, { passive: true });
})();

// Magnetic pull — buttons lean toward the cursor within their bounds
document.querySelectorAll('.magnetic').forEach(el => {
  el.addEventListener('mousemove', (e) => {
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    // 0.25 caps the drift to a quarter of the cursor offset — tried 0.5 first,
    // button felt like it was chasing the mouse instead of leaning toward it
    el.style.transform = `translate(${x * 0.25}px, ${y * 0.25}px)`;
  });
  el.addEventListener('mouseleave', () => {
    el.style.transform = '';
  });
});

// Draw the hand-inked squiggle under the accent word once it scrolls into view
const squiggle = document.querySelector('.squiggle');
if (squiggle) {
  // fires on page load, not on scroll-into-view — it's in the hero, always
  // visible on load, so an observer would just fire instantly anyway. Delay is
  // there so it draws after the hero text has settled, not on top of it
  setTimeout(() => squiggle.classList.add('drawn'), 500);
}

// Loose paper-card tilt, following the cursor for a physical feel
document.querySelectorAll('.tl-card, .skill-group, .edu-card').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    // rotateX/Y kept under 4deg on purpose — enough to read as "paper lifting
    // off the desk", past that it starts looking like a broken hover bug
    card.style.transform = `rotate(${px * -2}deg) translateY(-4px) perspective(600px) rotateX(${py * -4}deg) rotateY(${px * 4}deg)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
});
