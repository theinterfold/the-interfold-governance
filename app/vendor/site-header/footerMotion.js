// Each grain owns a non-overlapping set of pixels from the official SVG.
export function mountFooterMotion(footer) {
  const brand = footer.querySelector('.footer-a__brand');
  const svg = brand.querySelector('svg');
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const canAnimate = matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;pointer-events:none;display:none';


  const paths = [...svg.querySelectorAll('path')].map(path => ({
    shape: new Path2D(path.getAttribute('d')),
    fill: path.getAttribute('fill'),
  }));
  const box = svg.viewBox.baseVal;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context) brand.append(canvas);

  let width, height, density, left, top, original, image, output;
  let grains = [], pointer, frame = 0, lastTime = 0, phase = 0;
  let entrance = [];

  function prepare(rect) {
    if (!context || !rect.width || !rect.height) return false;
    const ratio = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
    if (original && width === rect.width && height === rect.height && density === ratio) return true;
    width = rect.width;
    height = rect.height;
    density = ratio;
    const gutter = Math.max(0, Math.min(24, Math.floor(rect.left), Math.floor(document.documentElement.clientWidth - rect.right)));
    left = Math.round(gutter * ratio);
    top = Math.round(44 * ratio);
    const bottom = Math.max(0, Math.min(32, brand.parentElement.getBoundingClientRect().bottom - rect.bottom));
    canvas.width = Math.ceil(width * ratio) + 2 * left;
    canvas.height = Math.ceil((height + bottom) * ratio) + top;
    canvas.style.left = -left / ratio + 'px';
    canvas.style.top = -top / ratio + 'px';
    canvas.style.width = canvas.width / ratio + 'px';
    canvas.style.height = canvas.height / ratio + 'px';

    const scaleX = width * ratio / box.width, scaleY = height * ratio / box.height;
    context.setTransform(scaleX, 0, 0, scaleY, left - box.x * scaleX, top - box.y * scaleY);
    for (const path of paths) {
      context.fillStyle = path.fill;
      context.fill(path.shape);
    }
    context.resetTransform();
    image = context.getImageData(0, 0, canvas.width, canvas.height);
    output = new Uint32Array(image.data.buffer);
    original = output.slice();
    // Jittered Voronoi cells split every ink pixel exactly once. Neighbouring
    // pieces interlock at rest, including the antialiasing on fine serifs.
    const spacing = Math.max(2.2, Math.min(3.4, width / 425)) * ratio;
    const cols = Math.ceil(canvas.width / spacing), rows = Math.ceil(canvas.height / spacing);
    let seed = 41;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const cells = Array.from({ length: cols * rows }, (_, i) => ({
      x: (i % cols + .08 + .84 * random()) * spacing,
      y: (Math.floor(i / cols) + .08 + .84 * random()) * spacing,
      grain: null,
    }));
    grains = [];
    for (let y = top; y < top + Math.ceil(height * ratio); y++) {
      for (let x = left; x < left + Math.ceil(width * ratio); x++) {
        const index = y * canvas.width + x;
        const coverage = image.data[index * 4 + 3] / 255;
        if (!coverage) continue;
        const gx = Math.floor(x / spacing), gy = Math.floor(y / spacing);
        let nearest, best = Infinity;
        for (let cy = Math.max(0, gy - 1); cy <= Math.min(rows - 1, gy + 1); cy++) {
          for (let cx = Math.max(0, gx - 1); cx <= Math.min(cols - 1, gx + 1); cx++) {
            const cell = cells[cy * cols + cx];
            const distance = (x - cell.x) ** 2 + (y - cell.y) ** 2;
            if (distance < best) { best = distance; nearest = cell; }
          }
        }
        let grain = nearest.grain;
        if (!grain) {
          grain = { x: (nearest.x - left) / ratio, y: (nearest.y - top) / ratio,
            pixels: [], area: 0, centerX: 0, centerY: 0, dx: 0, dy: 0,
            speed: .55 + random() * .95, angle: random() * Math.PI * 2,
            release: random(), travel: random() ** 1.6, phase: random() * Math.PI * 2 };
          nearest.grain = grain;
          grains.push(grain);
        }
        grain.pixels.push(index);
        grain.area += coverage;
        grain.centerX += (x + .5) * coverage;
        grain.centerY += (y + .5) * coverage;
      }
    }
    // Give each disc the same area and centre of mass as its patch of ink.
    for (const grain of grains) {
      grain.centerX /= grain.area;
      grain.centerY /= grain.area;
      grain.radius = Math.sqrt(grain.area / Math.PI);
    }
    return true;
  }

  function reset() {
    frame = lastTime = 0;
    pointer = null;
    for (const g of grains) g.dx = g.dy = 0;
    canvas.style.display = 'none';
    svg.style.opacity = '';
  }

  function draw(time) {
    const rect = svg.getBoundingClientRect();
    if (reducedMotion.matches || document.hidden || !brand.isConnected || !prepare(rect)) return reset();
    const dt = Math.min(48, time - (lastTime || time - 16));
    lastTime = time;
    phase += dt * .001;
    const x = pointer ? pointer.x - rect.left : -1;
    const y = pointer ? pointer.y - rect.top : -1;
    const reach = fieldRadius(height);
    let affected = false;
    const moving = [];
    output.set(original);
    for (const g of grains) {
      let targetX = 0, targetY = 0;
      if (pointer) {
        const dx = g.x - x, dy = g.y - y;
        const proximity = 1 - Math.hypot(dx, dy) / reach;
        // Individual thresholds leave a broken ink edge around the opening.
        if (proximity > g.release * .62) {
          affected = true;
          const lift = Math.min(1, (proximity - g.release * .62) * 2.4);
          const outward = Math.atan2(dy, dx);
          const angle = g.angle + .4 * Math.sin(phase * 1.8 + g.phase);
          const travel = reach * (.07 + .60 * g.travel) * lift;
          targetX = travel * (.65 * Math.cos(angle) + .35 * Math.cos(outward));
          targetY = travel * (.55 * Math.sin(angle) + .25 * Math.sin(outward) - .65);
        }
      }
      const follow = 1 - Math.exp(-dt * g.speed / (targetX || targetY ? 130 : 105));
      g.dx += (targetX - g.dx) * follow;
      g.dy += (targetY - g.dy) * follow;
      const shiftX = Math.round(g.dx * density);
      const shiftY = Math.round(g.dy * density);
      if (!shiftX && !shiftY) continue;
      for (const index of g.pixels) output[index] = 0;
      moving.push(g);
    }
    if (!moving.length && !affected) return reset();

    context.putImageData(image, 0, 0);
    context.beginPath();
    for (const grain of moving) {
      const cx = grain.centerX + grain.dx * density;
      const cy = grain.centerY + grain.dy * density;
      context.moveTo(cx + grain.radius, cy);
      context.arc(cx, cy, grain.radius, 0, Math.PI * 2);
    }
    context.fillStyle = paths[0].fill;
    context.fill();
    canvas.style.display = 'block';
    svg.style.opacity = '0';
    frame = requestAnimationFrame(draw);
  }

  function fieldRadius(letterHeight) {
    return Math.max(52, Math.min(155, letterHeight * .82));
  }

  function track(event) {
    if (!canAnimate.matches || event.pointerType === 'touch') return;
    const rect = svg.getBoundingClientRect();
    const reach = fieldRadius(rect.height);
    if (event.clientX < rect.left - reach || event.clientX > rect.right + reach ||
        event.clientY < rect.top - reach || event.clientY > rect.bottom + reach) {
      pointer = null;
      return;
    }
    pointer = { x: event.clientX, y: event.clientY };
    if (!frame && !entrance.length && !svg.hasAttribute('data-awaiting-entry')) frame = requestAnimationFrame(draw);
  }
  footer.addEventListener('pointerenter', track, options);
  footer.addEventListener('pointermove', track, options);
  for (const type of ['pointerleave', 'pointercancel']) {
    footer.addEventListener(type, () => { pointer = null; }, options);
  }
  // Keep the video title's rise and easing, with a wider stagger for the footer.
  const keyframes = Array.from({ length: 33 }, (_, i) => {
    const progress = i / 32;
    const alpha = Math.min(1, Math.max(0, (progress - .015) / .66));
    return { offset: progress, transform: 'translateY(' + 28 * (1 - progress) + 'px)',
      opacity: alpha * alpha * (3 - 2 * alpha) };
  });
  function stopEntrance() {
    entrance.forEach(animation => animation.cancel());
    entrance = [];
  }
  function playEntrance() {
    stopEntrance();
    svg.removeAttribute('data-awaiting-entry');
    if (reducedMotion.matches) return;
    if (frame) { cancelAnimationFrame(frame); reset(); }
    const glyphs = [...svg.querySelectorAll('path')].sort((a, b) => a.getBBox().x - b.getBBox().x);
    // In the official artwork “Th” is a single ligature, followed by “e”.
    const letterInterval = 45;
    const wordInterval = 70;
    entrance = glyphs.map((glyph, i) => glyph.animate(keyframes, {
      duration: 880, delay: i * letterInterval + (i >= 2 ? wordInterval - letterInterval : 0),
      easing: 'cubic-bezier(.30,0,.16,1)', fill: 'backwards',
    }));
    entrance[entrance.length - 1].onfinish = () => {
      entrance = [];
      if (pointer && !frame) frame = requestAnimationFrame(draw);
    };
  }
  const warmup = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && canAnimate.matches && prepare(svg.getBoundingClientRect())) {
        warmup.disconnect();
      }
    }
  }, { rootMargin: '640px 0px' });
  warmup.observe(svg);
  const arrival = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && entry.boundingClientRect.height) {
      if (svg.hasAttribute('data-awaiting-entry')) playEntrance();
    } else {
      stopEntrance();
      if (frame) { cancelAnimationFrame(frame); reset(); }
    }
  }, { threshold: 0 });
  svg.setAttribute('data-awaiting-entry', '');
  arrival.observe(svg);
  const groups = [...footer.querySelectorAll('.footer-a__top > *, .footer-a__copyright')];
  function reveal(group, delay) {
    if (reducedMotion.matches || group.matches(':focus-within')) return;
    group.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
      { duration: 600, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
  }
  const groupObserver = new IntersectionObserver(entries => {
    let delay = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting || !entry.boundingClientRect.height) continue;
      groupObserver.unobserve(entry.target);
      reveal(entry.target, delay);
      delay += 140;
    }
  }, { threshold: .12 });
  groups.forEach(group => groupObserver.observe(group));
  const stopGroup = group => group.getAnimations().forEach(animation => animation.cancel());
  footer.addEventListener('focusin', event => {
    groups.filter(group => group.contains(event.target)).forEach(stopGroup);
  }, options);
  footer.addEventListener('interfold-footer-replay', () => {
    groupObserver.disconnect();
    groups.forEach((group, i) => { stopGroup(group); reveal(group, i * 140); });
    playEntrance();
  }, options);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) { stopEntrance(); groups.forEach(stopGroup); cancelAnimationFrame(frame); reset(); }
  }, options);
  footer.dataset.motionReady = '';
  return () => {
    listeners.abort();
    warmup.disconnect();
    arrival.disconnect();
    groupObserver.disconnect();
    groups.forEach(stopGroup);
    stopEntrance();
    cancelAnimationFrame(frame);
    reset();
    canvas.remove();
    svg.removeAttribute('data-awaiting-entry');
    delete footer.dataset.motionReady;
  };
}
