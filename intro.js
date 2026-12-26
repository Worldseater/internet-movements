const intro = document.querySelector('.site-header');
const brand = intro.querySelector('.intro-brand');
const wordmark = intro.querySelector('.wordmark');
const motto = intro.querySelector('.intro-motto');
const menu = document.querySelector('.site-nav');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const paintStudy = document.querySelector('.paint-study');
const paintReference = paintStudy.querySelector('.paint-reference');
let brushRun = 0;

async function playBrush() {
  if (reducedMotion.matches) return;
  const run = ++brushRun;
  paintReference.hidden = true;
  paintReference.currentTime = 0;
  paintReference.playbackRate = 1.35;

  let timeout;
  let useVideo = false;
  try {
    useVideo = await Promise.race([
      paintReference.play().then(() => true),
      new Promise(resolve => {
        timeout = window.setTimeout(() => resolve(false), 650);
      }),
    ]);
  } catch {
    // When playback is unavailable, the inline SVG is the only brush.
  } finally {
    window.clearTimeout(timeout);
  }

  if (run !== brushRun || reducedMotion.matches || window.scrollY) return;
  if (!useVideo) paintReference.pause();
  paintReference.hidden = !useVideo;
  brand.classList.add('brush-intro');
}

function finishBrush() {
  brushRun++;
  paintReference.pause();
  paintReference.hidden = true;
  brand.classList.remove('brush-intro');
}

paintReference.addEventListener('error', () => {
  if (brand.classList.contains('brush-intro') && !paintReference.hidden) finishBrush();
});
motto.addEventListener('animationend', event => {
  if (event.animationName === 'paint-caption') finishBrush();
});
window.addEventListener('scroll', () => {
  if (window.scrollY > 0) finishBrush();
}, { passive: true });
reducedMotion.addEventListener('change', finishBrush);
if (!window.scrollY && (!location.hash || location.hash === '#top')) playBrush();
const scrollResponseTime = 165;
const wheelResponseTime = 100;
let frame = null;
let previousTime = null;
let displayedDistance = null;
let scrollFrame = null;
let wheelFrame = null;
let wheelPosition = 0;
let wheelTarget = 0;
let wheelTime = 0;
let introWheelTransition = null;
let lastWheelTime = -Infinity;
let lastWheelDirection = 0;
const firstSection = document.querySelector('main > section');

function progress(distance, range) {
  const fraction = Math.max(0, Math.min(1, 1 - distance / range));
  return fraction * fraction * (3 - 2 * fraction);
}

function updateIntro(time, scrollOffset = null) {
  frame = null;

  if (reducedMotion.matches) {
    displayedDistance = null;
    previousTime = null;
    brand.removeAttribute('style');
    wordmark.removeAttribute('style');
    motto.removeAttribute('style');
    menu.removeAttribute('style');
    return;
  }

  const distance = menu.getBoundingClientRect().top;
  const menuHeight = menu.offsetHeight;
  const introHeight = intro.offsetHeight - menuHeight;
  const elapsed = Math.min(32, time - (previousTime ?? time));
  previousTime = time;

  if (scrollOffset !== null) {
    displayedDistance = distance + scrollOffset;
  } else if (displayedDistance === null) {
    displayedDistance = distance;
  } else {
    const lag = (distance - displayedDistance) * Math.exp(-elapsed / scrollResponseTime);
    displayedDistance = Math.abs(lag) < 0.5 ? distance : distance - lag;
  }

  const shrink = progress(displayedDistance, introHeight * 0.8);
  const fadeRange = Math.max(menuHeight * 2.5, introHeight * 0.65);
  const fade = progress(displayedDistance, fadeRange);
  const menuFadeRange = Math.max(menuHeight * 3.25, introHeight * 0.3);
  const mottoFade = progress(displayedDistance - introHeight * 0.24, introHeight * 0.58);
  const mottoShrink = progress(displayedDistance - introHeight * 0.24, introHeight * 0.38);
  const brandScale = 1 - shrink * 0.65;

  brand.style.setProperty('--wordmark-scale', brandScale);
  wordmark.style.setProperty('--wordmark-opacity', 1 - fade);
  motto.style.setProperty('--motto-scale', (1 - mottoShrink * 0.2) / brandScale);
  motto.style.opacity = 1 - mottoFade;
  menu.style.setProperty('--menu-opacity', progress(displayedDistance, menuFadeRange));

  if (scrollOffset === null && displayedDistance !== distance) {
    scheduleUpdate();
  }
}

function scheduleUpdate() {
  if (frame === null) {
    frame = window.requestAnimationFrame(updateIntro);
  }
}

function syncIntro(time, scrollOffset = 0) {
  if (frame !== null) {
    window.cancelAnimationFrame(frame);
  }
  updateIntro(time, scrollOffset);
}

function cancelAnchorScroll() {
  if (scrollFrame !== null) {
    window.cancelAnimationFrame(scrollFrame);
    scrollFrame = null;
  }
}

function cancelWheelScroll() {
  lastWheelTime = -Infinity;
  introWheelTransition = null;
  if (wheelFrame !== null) {
    window.cancelAnimationFrame(wheelFrame);
    wheelFrame = null;
  }
}

function cancelScroll() {
  cancelAnchorScroll();
  cancelWheelScroll();
}

function updateWheelScroll(time) {
  const elapsed = Math.max(0, Math.min(32, time - wheelTime));
  wheelTime = time;
  if (introWheelTransition) {
    const { start, startedAt } = introWheelTransition;
    const fraction = Math.max(0, Math.min(1, (time - startedAt) / 1000));
    const eased = fraction * fraction * (3 - 2 * fraction);
    wheelPosition = fraction === 1 ? wheelTarget : start + (wheelTarget - start) * eased;
  } else {
    const remaining = (wheelTarget - wheelPosition) * Math.exp(-elapsed / wheelResponseTime);
    wheelPosition = Math.abs(remaining) < 0.5 ? wheelTarget : wheelTarget - remaining;
  }
  window.scrollTo({ top: wheelPosition, behavior: 'instant' });
  syncIntro(time);

  wheelFrame = wheelPosition === wheelTarget ? null : window.requestAnimationFrame(updateWheelScroll);
}

window.addEventListener('wheel', (event) => {
  if (reducedMotion.matches || event.defaultPrevented || !event.cancelable ||
      event.ctrlKey || event.metaKey || event.shiftKey ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
    return;
  }

  const root = document.documentElement;
  const now = performance.now();
  const direction = Math.sign(event.deltaY);
  const continuingGesture = direction === lastWheelDirection && now - lastWheelTime < 150;
  lastWheelTime = now;
  lastWheelDirection = direction;
  event.preventDefault();
  if (introWheelTransition && direction === introWheelTransition.direction &&
      (continuingGesture || wheelFrame !== null)) return;
  cancelAnchorScroll();
  const isScrolling = wheelFrame !== null;
  const limit = Math.max(0, root.scrollHeight - root.clientHeight);
  const firstTop = Math.min(limit, Math.max(0,
    window.scrollY + firstSection.getBoundingClientRect().top - menu.offsetHeight));
  const y = window.scrollY;
  if ((direction > 0 && y < firstTop - 1) || (direction < 0 && y <= firstTop + 1 && y > 0)) {
    wheelTarget = direction > 0 ? firstTop : 0;
    introWheelTransition = { start: y, startedAt: now, direction };
  } else {
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientHeight : 1;
    const from = isScrolling && direction * (wheelTarget - y) > 0 ? wheelTarget : y;
    const floor = y > firstTop + 1 ? firstTop : 0;
    wheelTarget = Math.max(floor, Math.min(limit, from + event.deltaY * unit));
    introWheelTransition = null;
  }
  if (!isScrolling) {
    wheelPosition = window.scrollY;
    wheelTime = now;
    wheelFrame = window.requestAnimationFrame(updateWheelScroll);
  }
}, { passive: false });

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || reducedMotion.matches) {
    return;
  }

  const link = event.target.closest('a[href^="#"]');
  if (!link || link.classList.contains('skip-link')) {
    return;
  }

  cancelScroll();
  const hash = link.hash;
  const destination = document.getElementById(hash.slice(1));
  if (!destination) {
    return;
  }

  const root = document.documentElement;
  const start = window.scrollY;
  const offset = parseFloat(getComputedStyle(destination).scrollMarginTop) || 0;
  const distance = destination === menu
    ? intro.getBoundingClientRect().bottom - menu.offsetHeight
    : destination.getBoundingClientRect().top - offset;
  const target = Math.max(0, Math.min(start + distance, root.scrollHeight - root.clientHeight));
  const followsClickScroll = link === wordmark;
  const duration = parseFloat(getComputedStyle(root).getPropertyValue('--motion-duration'));
  if (!duration || Math.abs(target - start) < 1) {
    return;
  }

  event.preventDefault();
  if (window.location.hash !== hash) {
    window.history.pushState(null, '', hash);
  }
  const startedAt = performance.now();
  const distanceAtClick = menu.getBoundingClientRect().top;
  const offsetAtClick = (displayedDistance ?? distanceAtClick) - distanceAtClick;

  function scrollToAnchor(time) {
    const fraction = Math.max(0, Math.min(1, (time - startedAt) / duration));
    const position = fraction * fraction * (3 - 2 * fraction);
    window.scrollTo({ top: start + (target - start) * position, behavior: 'instant' });

    if (followsClickScroll) {
      syncIntro(time, offsetAtClick * (1 - position));
    }

    if (fraction < 1) {
      scrollFrame = window.requestAnimationFrame(scrollToAnchor);
      return;
    }

    scrollFrame = null;
    destination.focus({ preventScroll: true });
  }

  scrollFrame = window.requestAnimationFrame(scrollToAnchor);
});

window.addEventListener('touchstart', cancelScroll, { passive: true });
window.addEventListener('pointerdown', cancelScroll, { passive: true });
window.addEventListener('keydown', cancelScroll);
window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', () => {
  cancelScroll();
  scheduleUpdate();
});
window.addEventListener('pageshow', scheduleUpdate);
window.addEventListener('popstate', cancelScroll);
reducedMotion.addEventListener('change', () => {
  cancelScroll();
  scheduleUpdate();
});
updateIntro(performance.now());
