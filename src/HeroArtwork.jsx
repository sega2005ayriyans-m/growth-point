import { useEffect, useRef } from 'react';

const WIDTH = 1200;
const HEIGHT = 840;
const SHOW_MASCOT = false;

function drawBrush(ctx, x, y, length, width, angle, color, seed) {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  for (let i = 0; i < 530; i += 1) {
    const row = random() * 2 - 1;
    const offset = row * width / 2;
    const start = (random() * 0.046 + row * row * 0.045) * length;
    const reach = 0.48 + random() * 0.29 + 0.14 * Math.sin(row * 13) + 0.055 * Math.cos(row * 29);
    const end = length * (i % 14 ? reach : 0.88 + random() * 0.12);
    const drift = (random() - 0.5) * width * 0.12;
    ctx.lineWidth = i % 14 ? 1 + random() * 4 : 0.9;
    ctx.globalAlpha = 0.45 + random() * 0.55;
    ctx.beginPath();
    for (let step = 0; step <= 55; step += 1) {
      const t = step / 55;
      const px = start + (end - start) * t;
      const u = px / length;
      const py = offset * (1 - 0.22 * u) - width * 0.28 * Math.sin(u * Math.PI)
        + drift * t + Math.sin(row * 9) * width * 0.14 * u + (random() - 0.5) * 2;
      if (step === 0 || random() < 0.045 * t) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawSplat(ctx, color) {
  let seed = 8291;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.save();
  ctx.translate(835, 360);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 4;
  ctx.beginPath();
  for (let i = 0; i <= 220; i += 1) {
    const angle = (i / 220) * Math.PI * 2;
    const spike = random() < 0.09 ? random() * 0.28 : 0;
    const texture = 0.82 + 0.09 * Math.sin(angle * 7 + 0.5)
      + 0.08 * Math.sin(angle * 17 + 1.7) + (random() - 0.5) * 0.22 + spike;
    const radius = 128 * texture;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius * 0.9;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function Character() {
  const headRef = useRef(null);
  const headGroupRef = useRef(null);
  const eyeGroupRef = useRef(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const host = document.querySelector('.hero-section');
    const face = document.querySelector('.mascot-face-hit');
    if (!host || !headRef.current || !headGroupRef.current || !eyeGroupRef.current || reduceMotion) return undefined;

    let raf = 0;
    let pointer = null;
    let gaze = { x: -2, y: -1 };
    let gazeTarget = { x: -2, y: -1 };
    let tilt = 0;
    let tiltTarget = 0;
    let blinkAt = performance.now() + 5000;
    let blinkStarted = 0;
    let headPath = headRef.current;
    let headGroup = headGroupRef.current;
    let eyeGroup = eyeGroupRef.current;

    const updatePointer = (event) => { pointer = event; };
    const leave = () => { pointer = null; };
    window.addEventListener('pointermove', updatePointer, { passive: true });
    host.addEventListener('pointerleave', leave, { passive: true });

    function frame(now) {
      if (pointer) {
        const rect = host.getBoundingClientRect();
        const px = pointer.clientX;
        const py = pointer.clientY;
        const inHero = px >= rect.left && px <= rect.right && py >= rect.top && py <= rect.bottom;
        if (inHero) {
          const headX = rect.left + rect.width * 0.70;
          const headY = rect.top + rect.height * 0.54;
          const nx = Math.max(-1, Math.min(1, (px - headX) / Math.max(180, rect.width * 0.44)));
          const ny = Math.max(-1, Math.min(1, (py - headY) / Math.max(140, rect.height * 0.42)));
          gazeTarget = { x: nx * 5, y: ny * 3.2 };
          const faceRect = face?.getBoundingClientRect();
          const overFace = faceRect && px >= faceRect.left && px <= faceRect.right && py >= faceRect.top && py <= faceRect.bottom;
          tiltTarget = overFace ? 0 : nx * 4;
        } else {
          gazeTarget = { x: -2, y: -1 };
          tiltTarget = 0;
        }
      } else {
        gazeTarget = { x: -2, y: -1 };
        tiltTarget = 0;
      }
      gaze.x += (gazeTarget.x - gaze.x) * 0.105;
      gaze.y += (gazeTarget.y - gaze.y) * 0.105;
      tilt += (tiltTarget - tilt) * 0.075;
      headGroup.setAttribute('transform', `rotate(${tilt.toFixed(2)} 835 477)`);
      eyeGroup.setAttribute('transform', `translate(${gaze.x.toFixed(2)} ${gaze.y.toFixed(2)})`);

      const phase = (now / 1000) * (Math.PI * 2 / 5.2);
      const a = Math.sin(phase) * 2.4;
      const b = Math.sin(phase + 1.3) * 1.8;
      headPath.setAttribute('d', `M 795 ${456 + a * 0.25} C 790 ${440 + a} 800 ${425 + b} 820 ${424 + b} C 827 ${414 + b * 0.45} 848 ${416 + a * 0.3} 855 ${428 + a} C 872 ${431 + a * 0.4} 877 ${448 + b} 869 ${461 + b * 0.3} C 865 ${474 + a * 0.4} 852 ${480 + a * 0.3} 837 ${480 + a * 0.15} C 818 ${482 + b * 0.3} 801 ${475 + b} 795 ${456 + a * 0.25} Z`);

      if (now >= blinkAt && !blinkStarted) blinkStarted = now;
      if (blinkStarted) {
        const progress = Math.min(1, (now - blinkStarted) / 150);
        const scaleY = progress < 0.5 ? 1 - progress * 1.82 : 0.09 + (progress - 0.5) * 1.82;
        eyeGroup.setAttribute('transform', `translate(${gaze.x.toFixed(2)} ${gaze.y.toFixed(2)}) translate(835 449) scale(1 ${Math.max(.08, scaleY)}) translate(-835 -449)`);
        if (progress >= 1) {
          blinkStarted = 0;
          blinkAt = now + 4000 + Math.random() * 4000;
          eyeGroup.setAttribute('transform', `translate(${gaze.x.toFixed(2)} ${gaze.y.toFixed(2)})`);
        }
      }
      raf = requestAnimationFrame(frame);
    }

    raf = requestAnimationFrame(frame);
    return () => {
      window.removeEventListener('pointermove', updatePointer);
      host.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <svg className="art-mascot" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      <g className="mascot-body">
        <path d="M 829 474 Q 824 484 827 497 L 833 506 M 834 495 Q 846 488 853 493 L 862 498 M 834 502 Q 842 510 839 522 L 835 538 Q 832 543 824 541 M 839 519 Q 850 522 852 534 L 859 546 Q 863 550 869 547" />
      </g>
      <g className="mascot-head-tilt" ref={headGroupRef}>
        <path ref={headRef} className="mascot-head" d="M795 456 C790 440 800 425 820 424 C827 414 848 416 855 428 C872 431 877 448 869 461 C865 474 852 480 837 480 C818 482 801 475 795 456Z" />
        <g ref={eyeGroupRef} className="mascot-eye-pair">
          <g className="mascot-eye-shape">
            <circle cx="824" cy="449" r="3.1" />
            <circle cx="844" cy="449" r="3.1" />
          </g>
        </g>
      </g>
      <circle className="mascot-face-hit" cx="835" cy="449" r="45" fill="transparent" />
    </svg>
  );
}

export default function HeroArtwork({ theme }) {
  const artRef = useRef(null);
  const dotsRef = useRef(null);
  const brushRef = useRef(null);
  const splatRef = useRef(null);
  const wavesRef = useRef([]);
  const frameRef = useRef(0);

  useEffect(() => {
    const brush = brushRef.current?.getContext('2d');
    if (!brush) return undefined;
    brush.clearRect(0, 0, WIDTH, HEIGHT);
    drawBrush(brush, 415, 650, 665, 102, -0.24, getComputedStyle(document.documentElement).getPropertyValue('--warm').trim(), 73);
    const splat = splatRef.current?.getContext('2d');
    if (splat) {
      splat.clearRect(0, 0, WIDTH, HEIGHT);
      drawSplat(splat, getComputedStyle(document.documentElement).getPropertyValue('--point').trim());
    }
    drawDots(performance.now());
    return () => {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    };
    // Theme is the only input that changes the artwork colors.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  function drawDots(now) {
    const canvas = dotsRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const color = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim();
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = color;
    for (let y = 10; y < HEIGHT; y += 21.3) {
      for (let x = 10; x < WIDTH; x += 21.3) {
        const nx = (x - 600) / 610;
        const ny = (y - 420) / 355;
        const mask = Math.max(0, Math.min(1, (1.12 - Math.hypot(nx, ny)) / 0.34));
        if (!mask) continue;
        let dx = 0;
        let dy = 0;
        wavesRef.current.forEach((wave) => {
          const ox = x - wave.x;
          const oy = y - wave.y;
          const distance = Math.hypot(ox, oy);
          if (distance < 1) return;
          const elapsed = (now - wave.started) / 1000 - distance / 760;
          if (elapsed < 0) return;
          const firstPulse = 1 + 0.5 * Math.exp(-elapsed / 0.16);
          const amplitude = 18 * Math.exp(-distance / 570) * Math.exp(-elapsed / 0.55) * firstPulse;
          const displacement = amplitude * Math.sin(elapsed * Math.PI * 2 * 1.35);
          dx += (ox / distance) * displacement;
          dy += (oy / distance) * displacement;
        });
        ctx.globalAlpha = mask;
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function animateDots(now) {
    drawDots(now);
    wavesRef.current = wavesRef.current.filter((wave) => now - wave.started <= 2900);
    if (wavesRef.current.length) frameRef.current = requestAnimationFrame(animateDots);
    else frameRef.current = 0;
  }

  function startWave(x, y) {
    wavesRef.current = [...wavesRef.current, { x, y, started: performance.now() }].slice(-4);
    if (!frameRef.current) frameRef.current = requestAnimationFrame(animateDots);
  }

  function coordinates(event) {
    const rect = artRef.current.getBoundingClientRect();
    const scale = Math.min(rect.width / WIDTH, rect.height / HEIGHT);
    return {
      x: (event.clientX - rect.left - (rect.width - WIDTH * scale) / 2) / scale,
      y: (event.clientY - rect.top - (rect.height - HEIGHT * scale) / 2) / scale,
    };
  }

  function onArtworkClick(event) {
    const { x, y } = coordinates(event);
    if (((x - 835) / 158) ** 2 + ((y - 360) / 158) ** 2 <= 1) {
      splatRef.current?.animate([
        { transform: 'scale(.52)', opacity: 0.35 },
        { transform: 'scale(1.09)', opacity: 1, offset: 0.62 },
        { transform: 'scale(.97)', opacity: 1, offset: 0.84 },
        { transform: 'scale(1)', opacity: 1 },
      ], { duration: 1050, easing: 'cubic-bezier(.18,.7,.28,1)' });
      return;
    }
    const ax = 415;
    const ay = 650;
    const bx = ax + 665 * Math.cos(-0.24);
    const by = ay + 665 * Math.sin(-0.24);
    const vx = bx - ax;
    const vy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
    if (Math.hypot(x - (ax + t * vx), y - (ay + t * vy)) <= 72) {
      brushRef.current?.animate([
        { clipPath: 'inset(0 65.5% 0 34.5%)' },
        { clipPath: 'inset(0 10% 0 34.5%)' },
      ], { duration: 2200, easing: 'cubic-bezier(.2,.7,.22,1)' });
      return;
    }
    startWave(x, y);
  }

  function onArtworkKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      startWave(600, 420);
    }
  }

  return (
    <div
      className="hero-art"
      ref={artRef}
      role="button"
      tabIndex={0}
      aria-label="Интерактивная иллюстрация Growth Point. Нажми на точки, кляксу или мазок"
      onClick={onArtworkClick}
      onKeyDown={onArtworkKeyDown}
    >
      <canvas className="art-dots" ref={dotsRef} width={WIDTH} height={HEIGHT} aria-hidden="true" />
      <canvas className="art-brush" ref={brushRef} width={WIDTH} height={HEIGHT} aria-hidden="true" />
      <canvas className="art-splat" ref={splatRef} width={WIDTH} height={HEIGHT} aria-hidden="true" />
      {SHOW_MASCOT && <Character />}
    </div>
  );
}
