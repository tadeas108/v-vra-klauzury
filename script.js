'use strict';

// ─── initLenis ───────────────────────────────────────────────────────────────
function initLenis() {
  const lenis = new Lenis({
    duration: 1.6,
    easing: t => 1 - Math.pow(1 - t, 5),
    direction: 'vertical',
    gestureDirection: 'vertical',
    smooth: true,
    mouseMultiplier: 0.72,
    smoothTouch: false,
    touchMultiplier: 1.4,
    infinite: false,
  });

  function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);
  return lenis;
}


// ─── handleLoader ────────────────────────────────────────────────────────────
function handleLoader(onDone) {
  const loader = document.getElementById('loader');
  setTimeout(() => {
    loader.classList.add('fade-out');
    setTimeout(() => { loader.style.display = 'none'; if (onDone) onDone(); }, 650);
  }, 2200);
}

// ─── initReveal ──────────────────────────────────────────────────────────────
function initReveal() {
  document.querySelectorAll('.flip-shell').forEach(shell => {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        shell.classList.add('in-view');
        setTimeout(() => shell.classList.add('floating'), 850);
        obs.unobserve(shell);
      });
    }, { threshold: 0.12 });
    obs.observe(shell);
  });

  document.querySelectorAll('.play-btn, .explikace-text, .footer-graphic').forEach(el => {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        el.classList.add('in-view');
        obs.unobserve(el);
      });
    }, { threshold: 0.15 });
    obs.observe(el);
  });
}

// ─── initInteractions ────────────────────────────────────────────────────────
function initInteractions() {
  const playBtn = document.getElementById('play-btn');
  const audio   = document.getElementById('audio');

  const items = [
    { flipId: 'cassette-flip', shellId: 'cassette-shell', flipped: false },
    { flipId: 'jcard-flip',    shellId: 'jcard-shell',    flipped: false },
  ];

  items.forEach(item => {
    const el    = document.getElementById(item.flipId);
    const shell = document.getElementById(item.shellId);
    if (!el) return;

    function doFlip() {
      if (el.classList.contains('is-flipping')) return;
      item.flipped = !item.flipped;
      el.classList.add('is-flipping');
      if (shell) shell.classList.remove('floating');
      el.style.setProperty('--fy', item.flipped ? '180deg' : '0deg');
      setTimeout(() => {
        el.classList.remove('is-flipping');
        if (shell && shell.classList.contains('in-view')) shell.classList.add('floating');
      }, 730);
    }

    el.addEventListener('click', doFlip);
    el.addEventListener('touchend', e => { e.preventDefault(); doFlip(); }, { passive: false });

    function applyTilt(tx, ty) {
      el.style.setProperty('--tx', `${tx}deg`);
      el.style.setProperty('--ty', `${ty}deg`);
    }

    el.addEventListener('mousemove', e => {
      if (el.classList.contains('is-flipping')) return;
      const rect = el.getBoundingClientRect();
      applyTilt(
        ((e.clientY - rect.top)  / rect.height - 0.5) * -12,
        ((e.clientX - rect.left) / rect.width  - 0.5) *  12
      );
    });

    el.addEventListener('mouseleave', () => applyTilt(0, 0));
  });

  // ─── Audio ─────────────────────────────────────────────────────────────────
  if (playBtn && audio) {
    playBtn.addEventListener('click', () => {
      if (audio.paused) {
        audio.play();
        playBtn.textContent = 'Pause';
        playBtn.classList.add('is-playing');
      } else {
        audio.pause();
        playBtn.textContent = 'Play Music';
        playBtn.classList.remove('is-playing');
      }
    });
    audio.addEventListener('ended', () => {
      playBtn.textContent = 'Play Music';
      playBtn.classList.remove('is-playing');
    });

  }
}

// ─── initScrollAnimations ────────────────────────────────────────────────────
function initScrollAnimations(lenis) {
  const items = [
    {
      shell: document.getElementById('cassette-shell'),
      el:    document.getElementById('cassette-flip'),
      sect:  document.getElementById('cassette-viewport'),
    },
    {
      shell: document.getElementById('jcard-shell'),
      el:    document.getElementById('jcard-flip'),
      sect:  document.getElementById('jcard-viewport'),
    },
  ];

  const footerImg = document.querySelector('.footer-graphic img');

  let tgt = 0;   // velocity target set by Lenis
  let vel = 0;   // smoothed velocity driving tilt + scale

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  (function tick() {
    tgt = lerp(tgt, 0, 0.06);       // decay target toward 0
    vel = lerp(vel, tgt, 0.18);     // responsive follow

    const tilt  = clamp(vel * 5, -12, 12);          // forward/back tilt ±12°
    const shrink = 1 - Math.min(Math.abs(vel) * 0.018, 0.04); // subtle scale-down at speed

    items.forEach(({ el, shell }) => {
      if (!el || el.classList.contains('is-flipping')) return;
      el.style.setProperty('--tx', `${tilt}deg`);
      if (shell) shell.style.scale = shrink;
    });

    requestAnimationFrame(tick);
  }());

  lenis.on('scroll', ({ velocity }) => {
    tgt = velocity;

    items.forEach(({ shell, sect }) => {
      if (!shell || !sect) return;
      const progress = sect.getBoundingClientRect().top / window.innerHeight;
      shell.style.translate = `0 ${progress * -38}px`;   // deeper parallax travel
    });

    if (footerImg) {
      const r = footerImg.getBoundingClientRect();
      footerImg.style.transform =
        `translateY(${(r.top + r.height * 0.5 - window.innerHeight * 0.5) * 0.07}px)`;
    }
  });
}

// ─── initParallax (legacy footer fallback) ───────────────────────────────────
function initParallax() {
  // handled inside initScrollAnimations when Lenis is available
  const footerImg = document.querySelector('.footer-graphic img');
  if (!footerImg || typeof Lenis !== 'undefined') return;
  window.addEventListener('scroll', () => {
    const r = footerImg.getBoundingClientRect();
    footerImg.style.transform =
      `translateY(${(r.top + r.height * 0.5 - window.innerHeight * 0.5) * 0.05}px)`;
  }, { passive: true });
}

// ─── Boot ────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const lenis = typeof Lenis !== 'undefined' ? initLenis() : null;
  if (lenis) initScrollAnimations(lenis);
  initInteractions();
  initParallax();
  handleLoader(() => initReveal());
});
