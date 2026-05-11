// =============================================
//  NASO — Main JS (Landing Page)
// =============================================

// ---- Waveform Animation ----
const waveformLine = document.getElementById('waveformLine');
let wavePhase = 0;

function generateWave(phase, w = 300, h = 80, points = 80) {
  let pts = [];
  for (let i = 0; i <= points; i++) {
    const x = (i / points) * w;
    const y = (h / 2)
      + Math.sin((i / points) * Math.PI * 6 + phase) * 18
      + Math.sin((i / points) * Math.PI * 12 + phase * 1.3) * 8
      + Math.sin((i / points) * Math.PI * 3 + phase * 0.7) * 10;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

function animateWave() {
  wavePhase += 0.06;
  if (waveformLine) {
    waveformLine.setAttribute('points', generateWave(wavePhase));
  }
  requestAnimationFrame(animateWave);
}
animateWave();

// ---- Counter Animation ----
function animateCounter(el, target, duration = 1800) {
  const start = performance.now();
  const isLarge = target > 999;
  const step = (now) => {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.floor(eased * target);
    el.textContent = isLarge ? value.toLocaleString() : value;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const target = parseInt(el.dataset.target);
      animateCounter(el, target);
      observer.unobserve(el);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('[data-target]').forEach(el => observer.observe(el));

// ---- Live Users Counter ----
const liveUsersEl = document.querySelector('[data-live-users]');
let liveUsersCount = liveUsersEl ? parseInt(liveUsersEl.dataset.target, 10) || 0 : 0;

function refreshLiveUsers() {
  if (!liveUsersEl) return;
  liveUsersEl.textContent = liveUsersCount.toLocaleString();
}

function bumpLiveUsers() {
  const delta = Math.floor(Math.random() * 5) - 1;
  liveUsersCount = Math.max(120, liveUsersCount + delta);
  refreshLiveUsers();
}

function initializeLiveUsers() {
  if (!liveUsersEl) return;
  const base = parseInt(liveUsersEl.dataset.target, 10) || 1200;
  liveUsersCount = Math.max(100, Math.floor(base * (0.92 + Math.random() * 0.1)));
  refreshLiveUsers();
}

initializeLiveUsers();
setInterval(bumpLiveUsers, 5200);

// ---- Bar Chart Entrance ----
const barObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll('.bar').forEach((bar, i) => {
        setTimeout(() => {
          bar.style.opacity = '1';
          bar.style.transform = 'scaleY(1)';
        }, i * 80);
      });
    }
  });
}, { threshold: 0.3 });

document.querySelectorAll('.bar-chart').forEach(chart => {
  chart.querySelectorAll('.bar').forEach(bar => {
    bar.style.opacity = '0';
    bar.style.transform = 'scaleY(0)';
    bar.style.transformOrigin = 'bottom';
    bar.style.transition = 'all 0.6s cubic-bezier(0.34,1.56,0.64,1)';
  });
  barObserver.observe(chart);
});

// ---- Scroll-triggered Fade In ----
const fadeEls = document.querySelectorAll('.feature-card, .step-content, .testimonial-card');
const fadeObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      fadeObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

fadeEls.forEach((el, i) => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = `opacity 0.6s ease ${(i % 3) * 0.1}s, transform 0.6s ease ${(i % 3) * 0.1}s`;
  fadeObserver.observe(el);
});

// ---- Navbar Scroll Effect ----
const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.style.background = 'rgba(5,8,16,0.95)';
    navbar.style.borderBottomColor = 'rgba(0,229,255,0.1)';
  } else {
    navbar.style.background = 'rgba(5,8,16,0.8)';
    navbar.style.borderBottomColor = 'rgba(255,255,255,0.07)';
  }
});

// ---- Mobile Nav Toggle ----
const navToggle = document.getElementById('navToggle');
const navLinks = document.querySelector('.nav-links');
if (navToggle) {
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.style.display === 'flex';
    navLinks.style.display = isOpen ? '' : 'flex';
    navLinks.style.flexDirection = 'column';
    navLinks.style.position = 'absolute';
    navLinks.style.top = '70px';
    navLinks.style.left = '0';
    navLinks.style.right = '0';
    navLinks.style.background = 'rgba(5,8,16,0.98)';
    navLinks.style.padding = '24px';
    navLinks.style.gap = '16px';
    navLinks.style.borderBottom = '1px solid rgba(0,229,255,0.1)';
    if (isOpen) navLinks.style.display = 'none';
  });
}
