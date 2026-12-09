import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HomeShopSections } from './components/HomeShopSections';
import { ActivePanel, ShopPanels } from './components/ShopPanels';
import { CartItem, PACK_OPTIONS, SLIDES } from './data/nocturneData';

// Signature switch constants (Section 5)
const K = 2302;
const P = 2.4;
const TEXT_TRANSITION_FACTOR = 1.13;
const A = 214;
const T0 = 0.533;
const TAU = 0.197;
const CAP = 900;
const IN_ART = 0.47;
const F0 = 0.18;
const F1 = 0.82;
const END = 1.7;
const SPEED_STREAK_THRESHOLD = 750;
const KS = 0.07;
const AUTOPLAY_MS = 4500;
const STEP_COOLDOWN_MS = 1100;
const STEP_QUEUE_MAX_AGE_MS = 1600;

interface SwitchAnim {
  from: number;
  to: number;
  d: number;
  carry: number;
  startTime: number;
  rafId: number;
  swappedUi: boolean;
  lastD: number;
  lastIx: number;
  fromPlateGhosts: HTMLElement[];
  fromTextGhosts: HTMLElement[];
  toPlateGhosts: HTMLElement[];
  toTextGhosts: HTMLElement[];
}

export default function App() {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const slideRefs = useRef<(HTMLElement | null)[]>([]);
  const mvRefs = useRef<(HTMLDivElement | null)[]>([]);
  const heroTextRefs = useRef<(HTMLDivElement | null)[]>([]);
  const vidBoxRefs = useRef<(HTMLDivElement | null)[]>([]);
  const preImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const plateImgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const dashRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cartRef = useRef<HTMLButtonElement | null>(null);
  const badgeRef = useRef<HTMLSpanElement | null>(null);

  const uRef = useRef(1);
  const curRef = useRef(0);
  const animRef = useRef<SwitchAnim | null>(null);
  const autoplayRef = useRef<number | null>(null);
  const clipTokenRef = useRef<number[]>([0, 0, 0]);
  const warmedRef = useRef<boolean[]>([false, false, false]);
  const warmStartedRef = useRef(false);

  // Input rate-limiting & wheel gesture state
  const lastStepAtRef = useRef(0);
  const queuedStepRef = useRef<{ dir: number; at: number } | null>(null);
  const queueTimerRef = useRef<number | null>(null);
  const wheelStateRef = useRef({
    lastAt: 0,
    dir: 0,
    armed: true,
    deltas: [] as number[],
  });
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // React UI state for Shop, Cart, Search, and Editorial panels
  const [panel, setPanel] = useState<ActivePanel>(null);
  const panelRef = useRef<ActivePanel>(null);
  panelRef.current = panel;

  const [cart, setCart] = useState<CartItem[]>([]);
  const prevCartCountRef = useRef(0);

  const isReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Animate cart squish & badge pop whenever cart count increases
  const bumpCartFeedback = useCallback((prevCount: number) => {
    if (isReducedMotion()) return;
    cartRef.current?.animate(
      [
        { transform: 'scale(1, 1)' },
        { transform: 'scale(1.14, 0.84)', offset: 0.28 },
        { transform: 'scale(0.95, 1.08)', offset: 0.58 },
        { transform: 'scale(1.02, 0.98)', offset: 0.8 },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 560, easing: 'ease-out' }
    );
    requestAnimationFrame(() => {
      badgeRef.current?.animate(
        [
          { transform: prevCount === 0 ? 'scale(0)' : 'scale(1)' },
          { transform: 'scale(1.35)', offset: 0.45 },
          { transform: 'scale(1)' },
        ],
        { duration: 420, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }
      );
    });
  }, []);

  const addToCart = useCallback(
    (item: Omit<CartItem, 'quantity'>, quantity = 1, animateBump = true) => {
      setCart((prev) => {
        const prevTotal = prev.reduce((s, x) => s + x.quantity, 0);
        const existing = prev.find((x) => x.key === item.key);
        const next = existing
          ? prev.map((x) =>
              x.key === item.key ? { ...x, quantity: x.quantity + quantity } : x
            )
          : [...prev, { ...item, quantity }];
        if (animateBump) {
          window.setTimeout(() => bumpCartFeedback(prevTotal), 0);
        }
        return next;
      });
    },
    [bumpCartFeedback]
  );

  const updateCartQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((x) => (x.key === key ? { ...x, quantity: x.quantity + delta } : x))
        .filter((x) => x.quantity > 0)
    );
  }, []);

  const removeCartItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((x) => x.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  useEffect(() => {
    prevCartCountRef.current = cartCount;
  }, [cartCount]);

  // Fit 1440x900 design frame
  const fit = useCallback(() => {
    const hero = heroRef.current;
    const page = pageRef.current;
    if (!hero || !page) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const isSmall = W <= 820 || H > W;
    hero.classList.toggle('sm', isSmall);
    page.classList.toggle('sm', isSmall);

    let u: number;
    let ox: number;
    let oy: number;
    let nu: number;

    if (isSmall) {
      let textHeight = 240;
      heroTextRefs.current.forEach((element) => {
        if (element) textHeight = Math.max(textHeight, element.offsetHeight);
      });
      const navH = 64;
      const dashH = 64;
      u = Math.min(W / 600, (H - navH - dashH - textHeight - 8) / 425);
      ox = W / 2 - 728 * u;
      oy =
        navH +
        Math.max(0, (H - navH - dashH - (425 * u + textHeight)) / 2) -
        80 * u;
      nu = Math.max(0.62, Math.min(W / 760, 1));
    } else {
      const contain = Math.min(W / 1440, H / 900);
      const cover = Math.max(W / 1440, H / 900);
      nu = Math.min(W / 1440, Math.max(H / 900, 0.8));
      u = Math.min(cover, contain * 1.12, (H - 68 * nu) / 790);
      ox = (W - 1440 * u) / 2;
      oy = Math.min((H - 900 * u) / 2, H - 870 * u);
    }

    uRef.current = u;
    hero.style.setProperty('--u', `${u}px`);
    hero.style.setProperty('--ox', `${ox}px`);
    hero.style.setProperty('--oy', `${oy}px`);
    page.style.setProperty('--nu', `${nu}px`);
    hero.classList.toggle('gx', ox > 0.5);
    hero.classList.toggle('gy', !isSmall && oy > 0.5);
  }, []);

  // Entrance clip controls
  const stopClip = useCallback((idx: number) => {
    clipTokenRef.current[idx] += 1;
    const vidBox = vidBoxRefs.current[idx];
    const video = videoRefs.current[idx];
    if (video) {
      video.pause();
      video.classList.remove('on');
    }
    if (vidBox) {
      vidBox.classList.remove('on');
    }
  }, []);

  const warmOtherDecoders = useCallback(async () => {
    if (warmStartedRef.current || isReducedMotion()) return;
    warmStartedRef.current = true;
    for (const idx of [1, 2]) {
      const v = videoRefs.current[idx];
      if (!v || warmedRef.current[idx]) continue;
      if (curRef.current === idx || animRef.current?.to === idx) {
        warmedRef.current[idx] = true;
        continue;
      }
      warmedRef.current[idx] = true;
      try {
        v.muted = true;
        v.defaultPlaybackRate = 1;
        v.playbackRate = 1;
        await v.play();
        await new Promise((r) => window.setTimeout(r, 120));
        if (curRef.current !== idx && animRef.current?.to !== idx) {
          v.pause();
          v.currentTime = 0;
        }
      } catch {
        // Ignore if playback cannot prewarm
      }
    }
  }, []);

  const playClip = useCallback(
    (idx: number) => {
      if (isReducedMotion()) return;
      const vidBox = vidBoxRefs.current[idx];
      const video = videoRefs.current[idx];
      if (!vidBox || !video) return;

      const token = ++clipTokenRef.current[idx];
      vidBox.classList.add('on');
      video.classList.remove('on');

      try {
        video.currentTime = 0;
      } catch {
        // ignore before metadata
      }
      video.defaultPlaybackRate = 1.5;
      video.playbackRate = 1.5;

      const revealVideo = () => {
        if (clipTokenRef.current[idx] !== token) return;
        video.classList.add('on');
      };

      const vAny = video as HTMLVideoElement & {
        requestVideoFrameCallback?: (cb: () => void) => number;
      };

      if (typeof vAny.requestVideoFrameCallback === 'function') {
        vAny.requestVideoFrameCallback(() => revealVideo());
      } else {
        video.addEventListener('playing', revealVideo, { once: true });
      }

      const onPlaying = () => {
        if (idx === 0 && !warmStartedRef.current) {
          void warmOtherDecoders();
        }
        if (typeof vAny.requestVideoFrameCallback !== 'function') {
          revealVideo();
        }
      };
      video.addEventListener('playing', onPlaying, { once: true });

      video.play().catch(() => {
        // fallback: still remains visible
      });
    },
    [warmOtherDecoders]
  );

  // Ghost builders for motion smear
  const makePlateGhosts = useCallback((idx: number, count: number): HTMLElement[] => {
    const mv = mvRefs.current[idx];
    const art = mv?.parentElement;
    const plateImg = plateImgRefs.current[idx];
    const vidBox = vidBoxRefs.current[idx];
    const preImg = preImgRefs.current[idx];
    const video = videoRefs.current[idx];
    if (!mv || !art || !plateImg) return [];

    let snapshotCanvas: HTMLCanvasElement | null = null;
    if (vidBox && vidBox.classList.contains('on')) {
      const c = document.createElement('canvas');
      c.width = 960;
      c.height = 540;
      const ctx = c.getContext('2d');
      if (ctx) {
        if (video && video.classList.contains('on') && video.readyState >= 2) {
          ctx.drawImage(video, 0, 0, 960, 540);
          snapshotCanvas = c;
        } else if (preImg && preImg.complete && preImg.naturalWidth > 0) {
          const sw = preImg.naturalWidth;
          const sh = sw * (9 / 16);
          ctx.drawImage(preImg, 0, 0, sw, sh, 0, 0, 960, 540);
          snapshotCanvas = c;
        }
      }
    }

    const ghosts: HTMLElement[] = [];
    for (let i = 0; i < count; i++) {
      const g = document.createElement('div');
      g.className = 'mv ghost';
      g.setAttribute('aria-hidden', 'true');

      const imgClone = document.createElement('img');
      imgClone.className = 'plate';
      imgClone.src = plateImg.currentSrc || plateImg.src;
      imgClone.alt = '';
      imgClone.referrerPolicy = 'no-referrer';
      g.appendChild(imgClone);

      const mirL = document.createElement('i');
      mirL.className = 'mir l';
      mirL.setAttribute('aria-hidden', 'true');
      g.appendChild(mirL);

      const mirR = document.createElement('i');
      mirR.className = 'mir r';
      mirR.setAttribute('aria-hidden', 'true');
      g.appendChild(mirR);

      if (snapshotCanvas) {
        const vidClone = document.createElement('div');
        vidClone.className = 'vid on';
        const cClone = document.createElement('canvas');
        cClone.width = 960;
        cClone.height = 540;
        const cCtx = cClone.getContext('2d');
        if (cCtx) cCtx.drawImage(snapshotCanvas, 0, 0);
        vidClone.appendChild(cClone);
        g.appendChild(vidClone);
      }

      const seam = document.createElement('i');
      seam.className = 'seam';
      seam.setAttribute('aria-hidden', 'true');
      g.appendChild(seam);

      art.appendChild(g);
      ghosts.push(g);
    }
    return ghosts;
  }, []);

  const makeTextGhosts = useCallback((idx: number, count: number): HTMLElement[] => {
    const textElement = heroTextRefs.current[idx];
    const slide = slideRefs.current[idx];
    if (!textElement || !slide) return [];

    const ghosts: HTMLElement[] = [];
    for (let i = 0; i < count; i++) {
      const g = textElement.cloneNode(true) as HTMLElement;
      g.classList.add('ghost');
      g.setAttribute('aria-hidden', 'true');
      (g as HTMLElement & { inert: boolean }).inert = true;
      g.querySelectorAll('img').forEach((im) => {
        im.alt = '';
      });
      g.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
      slide.appendChild(g);
      ghosts.push(g);
    }
    return ghosts;
  }, []);

  const applyPlateStreak = (
    main: HTMLElement | null,
    ghosts: HTMLElement[],
    base: number,
    speed: number,
    u: number
  ) => {
    if (!main) return;
    const L = Math.min(220, Math.max(0, speed - SPEED_STREAK_THRESHOLD) * KS);
    if (L < 1.5) {
      main.style.transform = `translate3d(${base * u}px, 0, 0)`;
      main.style.opacity = '1';
      for (let i = 0; i < ghosts.length; i++) {
        ghosts[i].style.transform = `translate3d(${base * u}px, 0, 0)`;
        ghosts[i].style.opacity = '0.001';
      }
      return;
    }
    const layers = [main, ...ghosts];
    const n = layers.length;
    for (let j = 0; j < n; j++) {
      const off = (j / (n - 1) - 0.5) * L;
      layers[j].style.transform = `translate3d(${(base + off) * u}px, 0, 0)`;
      layers[j].style.opacity = String(1 / (j + 1));
    }
  };

  const applyTextStreak = (
    main: HTMLElement | null,
    ghosts: HTMLElement[],
    base: number,
    speed: number,
    u: number
  ) => {
    if (!main) return;
    const L = Math.min(220, Math.max(0, speed - SPEED_STREAK_THRESHOLD) * KS);
    if (L < 1.5) {
      main.style.transform = `translate3d(${base * u}px, 0, 0)`;
      main.style.opacity = '1';
      for (let i = 0; i < ghosts.length; i++) {
        ghosts[i].style.transform = `translate3d(${base * u}px, 0, 0)`;
        ghosts[i].style.opacity = '0.001';
      }
      return;
    }
    const w = 1 - 0.75 * Math.min(1, L / 20);
    const layers = [main, ...ghosts];
    const n = layers.length;
    for (let j = 0; j < n; j++) {
      const off = (j / (n - 1) - 0.5) * L;
      layers[j].style.transform = `translate3d(${(base + off) * u}px, 0, 0)`;
      layers[j].style.opacity = String(w);
    }
  };

  const syncUiImmediate = useCallback((idx: number) => {
    const page = pageRef.current;
    if (page) {
      page.style.setProperty('--navInk', SLIDES[idx].colors.navInk);
    }
    dashRefs.current.forEach((d, i) => {
      if (d) d.setAttribute('aria-selected', i === idx ? 'true' : 'false');
    });
  }, []);

  const endSwitch = useCallback(
    (interrupted: boolean, keepVisibleA?: number, keepVisibleB?: number) => {
      const anim = animRef.current;
      if (!anim) return;
      cancelAnimationFrame(anim.rafId);

      [...anim.fromPlateGhosts, ...anim.fromTextGhosts, ...anim.toPlateGhosts, ...anim.toTextGhosts].forEach(
        (g) => g.remove()
      );

      SLIDES.forEach((_, idx) => {
        const s = slideRefs.current[idx];
        const mv = mvRefs.current[idx];
        const textElement = heroTextRefs.current[idx];
        if (mv) {
          mv.style.transform = '';
          mv.style.opacity = '';
        }
        if (textElement) {
          textElement.style.transform = '';
          textElement.style.opacity = '';
        }
        if (s) {
          if (interrupted) {
            if (idx !== keepVisibleA && idx !== keepVisibleB) {
              s.classList.remove('is-on');
              s.style.visibility = 'hidden';
              s.style.opacity = '';
              s.style.zIndex = '';
            }
          } else {
            if (idx === anim.to) {
              s.classList.add('is-on');
              s.style.visibility = 'visible';
              s.style.opacity = '1';
              s.style.zIndex = '2';
            } else {
              s.classList.remove('is-on');
              s.style.visibility = 'hidden';
              s.style.opacity = '';
              s.style.zIndex = '';
            }
          }
        }
      });

      if (!interrupted) {
        syncUiImmediate(anim.to);
        if (anim.from !== anim.to) {
          stopClip(anim.from);
        }
      } else {
        SLIDES.forEach((_, idx) => {
          if (idx !== keepVisibleA && idx !== keepVisibleB) {
            stopClip(idx);
          }
        });
      }

      animRef.current = null;
    },
    [stopClip, syncUiImmediate]
  );

  // Autoplay timer
  const restartAutoplay = useCallback(() => {
    if (autoplayRef.current !== null) {
      window.clearTimeout(autoplayRef.current);
      autoplayRef.current = null;
    }
    if (isReducedMotion() || document.hidden || panelRef.current !== null) return;
    autoplayRef.current = window.setTimeout(() => {
      goRef.current(curRef.current + 1, 1);
    }, AUTOPLAY_MS);
  }, []);

  const go = useCallback(
    (targetIdx: number, dirOverride?: number) => {
      const N = SLIDES.length;
      const to = ((targetIdx % N) + N) % N;
      const prevAnim = animRef.current;
      const from = curRef.current;

      restartAutoplay();

      if (to === from && !prevAnim) return;

      const d = dirOverride ?? (to < from ? -1 : 1);

      if (isReducedMotion()) {
        if (prevAnim) endSwitch(true, from, to);
        curRef.current = to;
        SLIDES.forEach((_, idx) => {
          const s = slideRefs.current[idx];
          if (!s) return;
          if (idx === to) {
            s.classList.add('is-on');
            s.style.visibility = 'visible';
            s.style.opacity = '1';
            s.style.zIndex = '2';
          } else {
            s.classList.remove('is-on');
            s.style.visibility = 'hidden';
            s.style.opacity = '';
            s.style.zIndex = '';
          }
          stopClip(idx);
        });
        syncUiImmediate(to);
        return;
      }

      const carry = prevAnim ? prevAnim.lastD * prevAnim.lastIx : 0;
      if (prevAnim) {
        endSwitch(true, from, to);
      }

      curRef.current = to;
      playClip(to);

      const fromSlide = slideRefs.current[from];
      const toSlide = slideRefs.current[to];
      if (!fromSlide || !toSlide) return;

      SLIDES.forEach((_, idx) => {
        const s = slideRefs.current[idx];
        if (!s) return;
        if (idx !== from && idx !== to) {
          s.classList.remove('is-on');
          s.style.visibility = 'hidden';
          s.style.opacity = '';
          s.style.zIndex = '';
        }
      });

      if (from !== to) {
        fromSlide.classList.remove('is-on');
        fromSlide.style.visibility = 'visible';
        fromSlide.style.opacity = '1';
        fromSlide.style.zIndex = '1';
      }

      toSlide.classList.add('is-on');
      toSlide.style.visibility = 'visible';
      toSlide.style.opacity = '0.001';
      toSlide.style.zIndex = '2';

      const fromPlateGhosts = from !== to ? makePlateGhosts(from, 3) : [];
      const fromTextGhosts = from !== to ? makeTextGhosts(from, 9) : [];
      const toPlateGhosts = makePlateGhosts(to, 3);
      const toTextGhosts = makeTextGhosts(to, 9);

      const anim: SwitchAnim = {
        from,
        to,
        d,
        carry,
        startTime: performance.now(),
        rafId: 0,
        swappedUi: false,
        lastD: d,
        lastIx: CAP,
        fromPlateGhosts,
        fromTextGhosts,
        toPlateGhosts,
        toTextGhosts,
      };
      animRef.current = anim;

      const tick = (now: number) => {
        if (animRef.current !== anim) return;
        const t = Math.max(0, (now - anim.startTime) / 1000);
        const u = uRef.current;

        const rawF = (t - F0) / (F1 - F0);
        const cf = Math.max(0, Math.min(1, rawF));
        const f = cf * cf * (3 - 2 * cf);

        toSlide.style.opacity = String(Math.max(f, 0.001));

        if (f >= 0.5 && !anim.swappedUi) {
          syncUiImmediate(to);
          anim.swappedUi = true;
        }

        if (from !== to) {
          if (f >= 1) {
            fromSlide.style.visibility = 'hidden';
          } else {
            const tPow = Math.pow(t, P);
            const tPowM1 = t > 0 ? Math.pow(t, P - 1) : 0;
            const outArtX = d * (-K * tPow) + carry * IN_ART;
            const outArtV = K * P * tPowM1;
            const outTextX = d * (-K * tPow) * TEXT_TRANSITION_FACTOR + carry;
            const outTextV = K * P * tPowM1 * TEXT_TRANSITION_FACTOR;

            applyPlateStreak(mvRefs.current[from], fromPlateGhosts, outArtX, outArtV, u);
            applyTextStreak(heroTextRefs.current[from], fromTextGhosts, outTextX, outTextV, u);
          }
        }

        const rawIx = A * Math.exp(-(t - T0) / TAU);
        const capped = rawIx > CAP;
        const ix = capped ? CAP : rawIx;
        const inTextX = d * ix;
        const inTextV = capped ? 0 : ix / TAU;
        const inArtX = d * ix * IN_ART;
        const inArtV = IN_ART * inTextV;

        anim.lastD = d;
        anim.lastIx = ix;

        applyPlateStreak(mvRefs.current[to], toPlateGhosts, inArtX, inArtV, u);
        applyTextStreak(heroTextRefs.current[to], toTextGhosts, inTextX, inTextV, u);

        if (t >= END) {
          endSwitch(false);
          return;
        }

        anim.rafId = requestAnimationFrame(tick);
      };

      anim.rafId = requestAnimationFrame(tick);
    },
    [
      endSwitch,
      makeTextGhosts,
      makePlateGhosts,
      playClip,
      restartAutoplay,
      stopClip,
      syncUiImmediate,
    ]
  );

  const goRef = useRef(go);
  goRef.current = go;

  // Non-wrapping step helper for horizontal wheel, swipe, and left/right keys
  const requestStep = useCallback((dir: number) => {
    const target = curRef.current + dir;
    if (target < 0 || target >= SLIDES.length) return;

    const now = performance.now();
    const elapsed = now - lastStepAtRef.current;

    if (elapsed >= STEP_COOLDOWN_MS) {
      lastStepAtRef.current = now;
      queuedStepRef.current = null;
      if (queueTimerRef.current !== null) {
        window.clearTimeout(queueTimerRef.current);
        queueTimerRef.current = null;
      }
      goRef.current(target, dir);
    } else {
      queuedStepRef.current = { dir, at: now };
      if (queueTimerRef.current === null) {
        queueTimerRef.current = window.setTimeout(() => {
          queueTimerRef.current = null;
          const q = queuedStepRef.current;
          queuedStepRef.current = null;
          if (!q || panelRef.current !== null) return;
          const fireNow = performance.now();
          if (fireNow - q.at < STEP_QUEUE_MAX_AGE_MS) {
            const nextTarget = curRef.current + q.dir;
            if (nextTarget >= 0 && nextTarget < SLIDES.length) {
              lastStepAtRef.current = fireNow;
              goRef.current(nextTarget, q.dir);
            }
          }
        }, STEP_COOLDOWN_MS - elapsed);
      }
    }
  }, []);

  // Initial mount: fit, image decode, entrance clip, scroll navbar state, resize, visibilitychange, horizontal wheel/swipe/keys
  useEffect(() => {
    fit();
    syncUiImmediate(0);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => fit());
    }

    const onResize = () => fit();
    window.addEventListener('resize', onResize);

    const onScroll = () => {
      if (!navRef.current) return;
      navRef.current.classList.toggle('scrolled', window.scrollY > window.innerHeight * 0.65);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    let cancelled = false;
    const decodePromises = plateImgRefs.current.map((img) => {
      if (!img) return Promise.resolve();
      if (typeof img.decode === 'function') {
        return img.decode().catch(() => {});
      }
      if (img.complete) return Promise.resolve();
      return new Promise<void>((res) => {
        img.addEventListener('load', () => res(), { once: true });
        img.addEventListener('error', () => res(), { once: true });
      });
    });

    Promise.allSettled(decodePromises).then(() => {
      if (cancelled) return;
      if (!isReducedMotion() && !document.hidden && panelRef.current === null) {
        playClip(0);
        restartAutoplay();
      }
    });

    const onVisibility = () => {
      if (document.hidden) {
        if (autoplayRef.current !== null) {
          window.clearTimeout(autoplayRef.current);
          autoplayRef.current = null;
        }
        const v = videoRefs.current[curRef.current];
        if (v) v.pause();
      } else {
        if (panelRef.current !== null || isReducedMotion()) return;
        const idx = curRef.current;
        const vidBox = vidBoxRefs.current[idx];
        const v = videoRefs.current[idx];
        if (v && vidBox?.classList.contains('on') && !v.ended) {
          v.play().catch(() => {});
        }
        restartAutoplay();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Horizontal wheel/trackpad on the hero switches slides; vertical wheel scrolls down to Shop & Offer
    const onWheel = (e: WheelEvent) => {
      if (panelRef.current !== null || window.scrollY > window.innerHeight * 0.4) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();

      let delta = e.deltaX;
      if (e.deltaMode === 1) delta *= 40;
      else if (e.deltaMode === 2) delta *= window.innerWidth;

      const a = Math.abs(delta);
      if (a < 1) return;

      const s = delta > 0 ? 1 : -1;
      const now = performance.now();
      const ws = wheelStateRef.current;
      const gapThreshold = now - lastStepAtRef.current < STEP_COOLDOWN_MS ? 400 : 180;

      if (now - ws.lastAt > gapThreshold || s !== ws.dir) {
        ws.deltas = [];
        ws.armed = true;
        ws.dir = s;
      }
      ws.lastAt = now;

      const prevDelta = ws.deltas[ws.deltas.length - 1];
      if (ws.deltas.length > 0 && a < prevDelta * 0.97) {
        ws.armed = true;
      }

      const last4 = ws.deltas.slice(-4);
      const avg = last4.length > 0 ? last4.reduce((sum, x) => sum + x, 0) / last4.length : 0;

      if (
        ws.armed &&
        (ws.deltas.length === 0 || (a > avg * 1.35 + 2 && a > prevDelta * 1.1))
      ) {
        requestStep(s);
        ws.armed = false;
      } else if (
        ws.deltas.length >= 2 &&
        a >= avg * 0.98 &&
        a >= 8 &&
        now - lastStepAtRef.current >= STEP_COOLDOWN_MS
      ) {
        requestStep(s);
        ws.armed = false;
      }

      ws.deltas.push(a);
      if (ws.deltas.length > 8) ws.deltas.shift();
    };

    const onTouchStart = (e: TouchEvent) => {
      if (panelRef.current !== null || e.touches.length === 0) return;
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (
        panelRef.current !== null ||
        !touchStartRef.current ||
        e.changedTouches.length === 0 ||
        window.scrollY > window.innerHeight * 0.4
      )
        return;
      const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
      const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
      touchStartRef.current = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        requestStep(dx < 0 ? 1 : -1);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (panelRef.current !== null) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        requestStep(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        requestStep(-1);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
      if (autoplayRef.current !== null) window.clearTimeout(autoplayRef.current);
      if (queueTimerRef.current !== null) window.clearTimeout(queueTimerRef.current);
      if (animRef.current) cancelAnimationFrame(animRef.current.rafId);
    };
  }, [fit, playClip, requestStep, restartAutoplay, syncUiImmediate]);

  // Pause autoplay when an overlay panel is open, resume when closed
  useEffect(() => {
    if (panel !== null) {
      if (autoplayRef.current !== null) {
        window.clearTimeout(autoplayRef.current);
        autoplayRef.current = null;
      }
    } else {
      restartAutoplay();
    }
  }, [panel, restartAutoplay]);

  // Shared flying-can-to-cart engine (supports single can or staggered 3-can trio volley!)
  const flyCanToCart = useCallback(
    (
      sourceInput: HTMLImageElement | null | (HTMLImageElement | null)[],
      itemPayload: Omit<CartItem, 'quantity'>,
      quantity = 1
    ) => {
      restartAutoplay();

      if (isReducedMotion()) {
        addToCart(itemPayload, quantity, true);
        return;
      }

      const cartEl = cartRef.current;
      const rawList = Array.isArray(sourceInput) ? sourceInput : [sourceInput];
      const sources = rawList.filter((el): el is HTMLImageElement => Boolean(el));

      if (sources.length === 0 || !cartEl) {
        addToCart(itemPayload, quantity, true);
        return;
      }

      const cartRect = cartEl.getBoundingClientRect();
      if (cartRect.height <= 0) {
        addToCart(itemPayload, quantity, true);
        return;
      }

      let landedCount = 0;

      sources.forEach((sourceImg, idx) => {
        const plateRect = sourceImg.getBoundingClientRect();
        if (plateRect.width <= 0) {
          landedCount += 1;
          if (landedCount === sources.length) {
            addToCart(itemPayload, quantity, true);
          }
          return;
        }

        const k = plateRect.width / 2048;
        const canW = 224 * k;
        const canH = 564 * k;

        const sx = plateRect.left + (806 + 112) * k;
        const sy = plateRect.top + (134 + 282) * k;
        const ex = cartRect.left + cartRect.width / 2;
        const ey = cartRect.top + 0.55 * cartRect.height;
        const cx = sx + 0.8 * (ex - sx);
        const cy = Math.max(6, ey - 80);

        const endScale = (0.95 * cartRect.height) / canH;
        const rotDir = ex >= sx ? 1 : -1;
        const duration = 1050;
        const delayMs = idx * 95;

        window.setTimeout(() => {
          const fly = document.createElement('div');
          fly.className = 'fly';
          fly.style.width = `${canW}px`;
          fly.style.height = `${canH}px`;
          fly.style.backgroundImage = `url("${sourceImg.currentSrc || sourceImg.src}")`;
          fly.style.backgroundSize = `${plateRect.width}px auto`;
          fly.style.backgroundPosition = `${-806 * k}px ${-134 * k}px`;
          fly.style.transform = `translate3d(${sx - canW / 2}px, ${sy - canH / 2}px, 0) scale(1)`;
          document.body.appendChild(fly);

          const start = performance.now();

          const stepFly = (now: number) => {
            const p = Math.min(1, (now - start) / duration);
            const t = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

            const x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * ex;
            const y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ey;

            const lift = p < 0.14 ? 1 + 0.06 * Math.sin((p / 0.14) * (Math.PI / 2)) : 1.06;
            const scale = lift * (1 + (endScale - 1) * Math.pow(t, 0.6));
            const rot = 14 * Math.sin(Math.PI * t) * rotDir;
            const opacity = p > 0.9 ? Math.max(0, 1 - (p - 0.9) / 0.1) : 1;

            fly.style.transform = `translate3d(${x - canW / 2}px, ${y - canH / 2}px, 0) rotate(${rot}deg) scale(${scale})`;
            fly.style.opacity = String(opacity);

            if (p < 1) {
              requestAnimationFrame(stepFly);
            } else {
              fly.remove();
              landedCount += 1;
              if (landedCount === sources.length) {
                addToCart(itemPayload, quantity, true);
              } else {
                cartRef.current?.animate(
                  [
                    { transform: 'scale(1, 1)' },
                    { transform: 'scale(1.08, 0.9)', offset: 0.4 },
                    { transform: 'scale(1, 1)' },
                  ],
                  { duration: 220, easing: 'ease-out' }
                );
              }
            }
          };

          requestAnimationFrame(stepFly);
        }, delayMs);
      });
    },
    [addToCart, restartAutoplay]
  );

  // Hero "Shop Now": fly can into cart
  const handleHeroShopNow = (slideIdx: number, e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const slide = SLIDES[slideIdx];
    const singlePack = PACK_OPTIONS[0];
    flyCanToCart(plateImgRefs.current[slideIdx], {
      key: `${slide.id}:${singlePack.id}`,
      productId: slide.id,
      name: `${slide.headline[0]} ${slide.headline[1]}`,
      packId: singlePack.id,
      packLabel: `${singlePack.label} · ${singlePack.sizeNote}`,
      unitPrice: singlePack.price,
      imageUrl: slide.plateUrl,
      accent: slide.product.accent,
    });
  };

  const scrollToHero = () => {
    setPanel(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    restartAutoplay();
  };

  const scrollToShop = () => {
    setPanel(null);
    const shopEl = document.getElementById('shop');
    if (shopEl) {
      shopEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="nocturne-page" ref={pageRef}>
      {/* Fixed Top Navigation across Hero, Shop, and Offer */}
      <header className="nav" ref={navRef}>
        <button
          type="button"
          className="logo"
          onClick={scrollToHero}
          aria-label="Nocturne Home"
        >
          Nocturne
        </button>

        <nav className="nav-links" aria-label="Primary">
          <button
            type="button"
            aria-current={panel === null ? 'page' : undefined}
            onClick={scrollToHero}
          >
            Home
          </button>
          <button
            type="button"
            aria-current={panel?.type === 'shop' ? 'page' : undefined}
            onClick={scrollToShop}
          >
            Shop
          </button>
          <button
            type="button"
            aria-current={panel?.type === 'story' ? 'page' : undefined}
            onClick={() => setPanel({ type: 'story' })}
          >
            Our Story
          </button>
          <button
            type="button"
            aria-current={panel?.type === 'contact' ? 'page' : undefined}
            onClick={() => setPanel({ type: 'contact' })}
          >
            Contact Us
          </button>
          <button
            type="button"
            aria-current={panel?.type === 'journal' ? 'page' : undefined}
            onClick={() => setPanel({ type: 'journal' })}
          >
            Journal
          </button>
        </nav>

        <button
          type="button"
          className="search-btn"
          aria-label="Search Nocturne"
          onClick={() => setPanel({ type: 'search' })}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle
              cx="10.5"
              cy="10.5"
              r="7"
              stroke="currentColor"
              strokeWidth="2.2"
            />
            <line
              x1="16"
              y1="16"
              x2="21.5"
              y2="21.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <button
          ref={cartRef}
          type="button"
          className="cart"
          aria-label={
            cartCount > 0
              ? `Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`
              : 'Cart'
          }
          onClick={() => setPanel({ type: 'cart' })}
        >
          <span>Cart</span>
          {cartCount > 0 && (
            <span ref={badgeRef} className="badge">
              {cartCount}
            </span>
          )}
        </button>
      </header>

      {/* SECTION 1: HERO SLIDER */}
      <section className="hero" ref={heroRef} aria-label="Nocturne cold brew showcase">
        {SLIDES.map((slide, idx) => {
          const HeadingTag = idx === 0 ? 'h1' : 'h2';
          const slideVars = {
            '--stage': slide.colors.stage,
            '--ink': slide.colors.ink,
            '--muted': slide.colors.muted,
            '--pill': slide.colors.pill,
            '--fill': slide.colors.fill,
            '--fillInk': slide.colors.fillInk,
            '--line': slide.colors.line,
            '--lineInk': slide.colors.lineInk,
            '--navInk': slide.colors.navInk,
            '--img': `url("${slide.plateUrl}")`,
            '--vy': slide.vy,
            '--vs': slide.vs,
          } as React.CSSProperties;

          return (
            <section
              key={slide.id}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              className={idx === 0 ? 'slide is-on' : 'slide'}
              style={slideVars}
              aria-roledescription="slide"
              aria-label={`${slide.headline[0]} ${slide.headline[1]}`}
            >
              <div className="art">
                <div
                  className="mv"
                  ref={(el) => {
                    mvRefs.current[idx] = el;
                  }}
                >
                  <img
                    ref={(el) => {
                      plateImgRefs.current[idx] = el;
                    }}
                    className="plate"
                    src={slide.plateUrl}
                    alt={slide.alt}
                    referrerPolicy="no-referrer"
                    decoding="async"
                  />
                  <i className="mir l" aria-hidden="true" />
                  <i className="mir r" aria-hidden="true" />
                  <div
                    className="vid"
                    ref={(el) => {
                      vidBoxRefs.current[idx] = el;
                    }}
                  >
                    <img
                      ref={(el) => {
                        preImgRefs.current[idx] = el;
                      }}
                      className="pre"
                      src={slide.beforeUrl}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      decoding="async"
                    />
                    <video
                      ref={(el) => {
                        videoRefs.current[idx] = el;
                      }}
                      src={slide.videoUrl}
                      muted
                      playsInline
                      disablePictureInPicture
                      crossOrigin="anonymous"
                      preload={idx === 0 ? 'auto' : 'metadata'}
                      aria-hidden="true"
                    />
                  </div>
                  <i className="seam" aria-hidden="true" />
                </div>
              </div>

              <div
                className="hero-text"
                ref={(el) => {
                  heroTextRefs.current[idx] = el;
                }}
              >
                <span className="tag">{slide.tag}</span>
                <HeadingTag className="hl">
                  <span>{slide.headline[0]}</span>
                  <span>{slide.headline[1]}</span>
                </HeadingTag>
                <p className="body">
                  <span>{slide.body[0]} </span>
                  <span>{slide.body[1]}</span>
                </p>
                <div className="btns">
                  <a
                    href="#shop"
                    className="btn fill"
                    onClick={(e) => handleHeroShopNow(idx, e)}
                  >
                    Shop Now
                  </a>
                  <button
                    type="button"
                    className="btn line"
                    onClick={() => setPanel({ type: 'detail', slideIndex: idx })}
                  >
                    Learn More
                  </button>
                </div>
              </div>
            </section>
          );
        })}

        {/* Hero Side Arrows */}
        <button
          id="prev"
          type="button"
          className="arrow"
          aria-label="Previous slide"
          onClick={() => go(curRef.current - 1, -1)}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <polyline
              points="15 18 9 12 15 6"
              stroke="#0b0f18"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <button
          id="next"
          type="button"
          className="arrow"
          aria-label="Next slide"
          onClick={() => go(curRef.current + 1, 1)}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <polyline
              points="9 18 15 12 9 6"
              stroke="#0b0f18"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Hero Bottom Dashes */}
        <div id="dashes" role="tablist" aria-label="Choose slide">
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              ref={(el) => {
                dashRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              className="dash"
              aria-selected={idx === 0 ? 'true' : 'false'}
              aria-label={`${slide.headline[0]} ${slide.headline[1]}`}
              onClick={() => {
                if (idx === curRef.current) {
                  restartAutoplay();
                } else {
                  go(idx, idx < curRef.current ? -1 : 1);
                }
              }}
            />
          ))}
        </div>

        <div className="fx-lightleak fx-lightleak-sm hero-credit" data-text="Build By MuuSaYed">
          Build By MuuSaYed
        </div>
      </section>

      {/* SECTION 2 (Shop), SECTION 3 (3-Brew Trio Offer), & FOOTER (Build By MuuSaYed) */}
      <HomeShopSections
        onFlyAddToCart={flyCanToCart}
        onOpenPanel={setPanel}
        onJumpToHeroSlide={(idx) => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (idx !== curRef.current) {
            go(idx, idx < curRef.current ? -1 : 1);
          }
        }}
      />

      {/* Drawers for Cart, Brew Detail, Search, Story, Journal & Contact */}
      <ShopPanels
        panel={panel}
        onClose={() => {
          setPanel(null);
          restartAutoplay();
        }}
        onOpenPanel={(nextPanel) => {
          if (nextPanel?.type === 'shop') {
            scrollToShop();
            return;
          }
          setPanel(nextPanel);
        }}
        onJumpToSlide={(idx) => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (idx !== curRef.current) {
            go(idx, idx < curRef.current ? -1 : 1);
          }
        }}
        cart={cart}
        onAddToCart={(item, qty) => addToCart(item, qty, true)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={clearCart}
      />
    </div>
  );
}
