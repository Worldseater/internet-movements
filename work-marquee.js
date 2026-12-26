const workMarquee = document.querySelector('#work-marquee');

if (workMarquee) {
  const track = workMarquee.querySelector('.work-track');
  const row = track.querySelector('.work-row');
  const dialog = document.querySelector('.work-dialog');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cycleDuration = 36_000;
  const speedTransitionDuration = 750;
  const manualScrollResponse = 110;
  let loopWidth = 0;
  let hovering = false;
  let visible = false;
  let animationFrame = null;
  let previousTime = null;
  let remainder = 0;
  let speedProgress = 1;
  let manualDistance = 0;
  let drag = null;
  let suppressClick = false;
  let pressedOutsideDialog = false;

  function isOutsideDialog(event) {
    if (event.target !== dialog) {
      return false;
    }
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX >= right ||
      event.clientY < top || event.clientY >= bottom;
  }

  function duplicateRow() {
    const duplicate = row.cloneNode(true);
    duplicate.setAttribute('aria-hidden', 'true');
    duplicate.querySelectorAll('button').forEach(button => { button.tabIndex = -1; });
    return duplicate;
  }

  function updateLoop() {
    if (reducedMotion.matches) {
      loopWidth = 0;
      return;
    }

    const phase = loopWidth ? (workMarquee.scrollLeft % loopWidth) / loopWidth : 0;
    loopWidth = Math.round(row.getBoundingClientRect().width);
    if (!loopWidth) {
      return;
    }

    if (track.firstElementChild === row) {
      row.before(duplicateRow());
    }
    const copiesNeeded = Math.ceil(workMarquee.clientWidth / loopWidth) + 2;
    while (track.children.length < copiesNeeded) {
      track.append(duplicateRow());
    }
    workMarquee.scrollLeft = loopWidth * (1 + phase);
  }

  function moveBy(distance) {
    const next = workMarquee.scrollLeft + distance;
    const offset = loopWidth ? ((next % loopWidth) + loopWidth) % loopWidth : next;
    workMarquee.scrollLeft = loopWidth + offset;
  }

  function easeSpeed(progress) {
    return progress * progress * (3 - 2 * progress);
  }

  function animate(time) {
    animationFrame = null;
    const elapsed = Math.min(50, time - (previousTime ?? time));
    previousTime = time;
    const focus = document.activeElement;
    const keyboardFocus = workMarquee.contains(focus) && focus.matches(':focus-visible');
    if (drag || dialog.open || keyboardFocus || reducedMotion.matches) {
      speedProgress = 0;
    } else if (Math.abs(manualDistance) >= 0.5) {
      speedProgress = 0;
      if (elapsed > 0) {
        const easing = 1 - Math.exp(-elapsed / manualScrollResponse);
        const remaining = Math.abs(manualDistance);
        const targetPixels = Math.round(remaining);
        const pixels = Math.min(targetPixels, Math.max(1, Math.round(remaining * easing)));
        const step = Math.sign(manualDistance) * pixels;
        moveBy(step);
        manualDistance = pixels === targetPixels ? 0 : manualDistance - step;
      }
    } else {
      const previousSpeed = easeSpeed(speedProgress);
      const speedChange = elapsed / speedTransitionDuration;
      speedProgress = hovering
        ? Math.max(0, speedProgress - speedChange)
        : Math.min(1, speedProgress + speedChange);
      const averageSpeed = (previousSpeed + easeSpeed(speedProgress)) / 2;
      if (averageSpeed > 0 && elapsed > 0) {
        const advance = remainder + elapsed * averageSpeed * loopWidth / cycleDuration;
        const pixels = Math.floor(advance);
        remainder = advance - pixels;
        if (pixels) {
          moveBy(pixels);
        }
        track.style.translate = `${-remainder}px`;
      }
    }
    scheduleAnimation();
  }

  function scheduleAnimation() {
    if (animationFrame === null && visible && !reducedMotion.matches) {
      animationFrame = window.requestAnimationFrame(animate);
    }
  }

  workMarquee.addEventListener('pointerenter', event => {
    hovering = event.pointerType === 'mouse';
  });
  workMarquee.addEventListener('pointerleave', () => { hovering = false; });
  workMarquee.addEventListener('dragstart', event => event.preventDefault());

  workMarquee.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) {
      return;
    }
    if (event.target.closest('.work-row[aria-hidden="true"]')) {
      event.preventDefault();
    }
    manualDistance = 0;
    drag = { id: event.pointerId, lastX: event.clientX, time: event.timeStamp, velocity: 0 };
  });

  window.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) {
      return;
    }
    const distance = drag.lastX - event.clientX;
    if (!suppressClick && Math.abs(distance) < 5) {
      return;
    }
    suppressClick = true;
    drag.velocity = distance / Math.max(8, event.timeStamp - drag.time);
    drag.time = event.timeStamp;
    drag.lastX = event.clientX;
    workMarquee.classList.add('is-dragging');
    moveBy(distance);
  });

  function endDrag() {
    drag = null;
    workMarquee.classList.remove('is-dragging');
  }

  window.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) {
      return;
    }
    if (!reducedMotion.matches && event.timeStamp - drag.time < 70) {
      manualDistance = Math.max(-110, Math.min(110, drag.velocity * 80));
      scheduleAnimation();
    }
    endDrag();
  });
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('blur', endDrag);

  workMarquee.addEventListener('wheel', event => {
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (!event.ctrlKey && !event.metaKey && event.cancelable && (horizontal || event.shiftKey)) {
      event.preventDefault();
    }
  }, { passive: false });

  workMarquee.addEventListener('click', event => {
    if (suppressClick && event.detail > 0) {
      suppressClick = false;
      return;
    }
    const card = event.target.closest('.work-card');
    if (card) {
      manualDistance = 0;
      dialog.querySelector('h2').textContent = card.querySelector('.work-card-title').textContent;
      dialog.showModal();
    }
  });

  dialog.addEventListener('pointerdown', event => {
    pressedOutsideDialog = isOutsideDialog(event);
  });

  dialog.addEventListener('click', event => {
    if (pressedOutsideDialog && isOutsideDialog(event)) {
      dialog.close();
    }
    pressedOutsideDialog = false;
  });

  dialog.addEventListener('close', () => { pressedOutsideDialog = false; });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    previousTime = null;
    scheduleAnimation();
  }).observe(workMarquee);

  const sizeObserver = new ResizeObserver(updateLoop);
  sizeObserver.observe(workMarquee);
  sizeObserver.observe(row);
  reducedMotion.addEventListener('change', () => {
    manualDistance = 0;
    remainder = 0;
    track.style.translate = '';
    previousTime = null;
    updateLoop();
    scheduleAnimation();
  });
  updateLoop();
}
