import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown } from 'lucide-react';
import { formatPropertyPrice } from '../../../utils/formatters';
import {
  HERO_PLATE_URL,
  HERO_VIDEO_URL,
  HOUSE_SHEET_URL,
  ROOM_KEY_LNS,
  ROOM_KEY_TIMES,
  ROOM_PLATE_URL,
  SHOWCASE_FALLBACK_CARDS,
  TOWER_MASK_URL,
  chromaKeyRoomCanvas,
  clamp,
  createMonotoneSpline,
  cubicBezier,
  lerp,
} from '../veraneEngine';

const EASE_PAN = cubicBezier(0.45, 0.6, 0.65, 1);
const EASE_SKY1 = cubicBezier(0.08, 0.9, 0.45, 0.95);
const EASE_SKY2 = cubicBezier(0.45, 0, 0.55, 1);
const EASE_NAV = cubicBezier(0.33, 0, 0.2, 1);
const EASE_HEAD = cubicBezier(0.3, 0.15, 0.2, 1);
const EASE_EXIT = cubicBezier(0.5, 0, 0.75, 0.4);
const EASE_PUSH = cubicBezier(0.45, 0, 0.55, 1);
const EASE_CARDS = cubicBezier(0.25, 0.75, 0.2, 1);
const SPLINE_LNS = createMonotoneSpline(ROOM_KEY_TIMES, ROOM_KEY_LNS);

function CardSpecIcons({ beds, baths, area }) {
  return (
    <div className="specs">
      <span className="spec-item">
        <svg viewBox="0 0 24 24" fill="none" stroke="#9c9bb0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 18v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5" />
          <path d="M3 15h18" />
          <path d="M6 11V7a1 1 0 0 1 1-1h4v5" />
          <path d="M13 11V6h4a1 1 0 0 1 1 1v4" />
        </svg>
        <span>{beds}</span>
      </span>
      <span className="spec-item">
        <svg viewBox="0 0 24 24" fill="none" stroke="#9c9bb0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3z" />
          <path d="M6 12V6a2 2 0 0 1 2-2h1" />
          <path d="M7 19v2M17 19v2" />
        </svg>
        <span>{baths}</span>
      </span>
      <span className="spec-item">
        <svg viewBox="0 0 24 24" fill="none" stroke="#9c9bb0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 11l9-7 9 7" />
          <path d="M5 10v10h14V10" />
          <path d="M9 20v-5h6v5" />
        </svg>
        <span>{area}</span>
      </span>
    </div>
  );
}

export default function CinematicIntro({
  featuredProperties = [],
  onFilterAndScroll,
  onScrollToSection,
}) {
  const storyRef = useRef(null);
  const stageRef = useRef(null);
  const navRef = useRef(null);
  const logoRef = useRef(null);
  const pillRef = useRef(null);
  const langRef = useRef(null);
  const ctaRef = useRef(null);

  const viewRef = useRef(null);
  const skyRef = useRef(null);
  const heroImgRef = useRef(null);
  const heroVidRef = useRef(null);
  const headRef = useRef(null);
  const wordRef = useRef(null);
  const towerRef = useRef(null);
  const towerImgRef = useRef(null);
  const scriptRef = useRef(null);
  const roomRef = useRef(null);
  const roomCvRef = useRef(null);
  const scrollHintRef = useRef(null);
  const cardRefs = useRef([]);

  const cardsData = useMemo(
    () =>
      SHOWCASE_FALLBACK_CARDS.map((fallback, idx) => {
        const live = featuredProperties[idx];
        if (!live) return fallback;
        return {
          id: live.id || fallback.id,
          title: live.title || fallback.title,
          subtitle: `${live.locality || ''}${live.city ? `, ${live.city}` : ''}` || fallback.subtitle,
          priceText: formatPropertyPrice(live),
          beds: String(live.bedrooms ?? fallback.beds),
          baths: String(live.bathrooms ?? fallback.baths),
          area: live.carpetAreaSqFt ? `${live.carpetAreaSqFt} sq.ft.` : fallback.area,
          sheetPos: fallback.sheetPos,
          href: live.slug ? `/properties/${live.slug}` : fallback.href,
        };
      }),
    [featuredProperties]
  );

  useEffect(() => {
    const story = storyRef.current;
    const stage = stageRef.current;
    const navEl = navRef.current;
    const logoEl = logoRef.current;
    const pillEl = pillRef.current;
    const langEl = langRef.current;
    const ctaEl = ctaRef.current;
    const viewEl = viewRef.current;
    const skyEl = skyRef.current;
    const heroImg = heroImgRef.current;
    const heroVid = heroVidRef.current;
    const headEl = headRef.current;
    const wordEl = wordRef.current;
    const towerEl = towerRef.current;
    const towerImg = towerImgRef.current;
    const scriptEl = scriptRef.current;
    const roomEl = roomRef.current;
    const roomCv = roomCvRef.current;
    const hintEl = scrollHintRef.current;

    if (!story || !stage || !heroImg || !headEl || !wordEl || !scriptEl || !roomEl || !roomCv) {
      return undefined;
    }

    const measureCanvas = document.createElement('canvas');
    const measureCtx = measureCanvas.getContext('2d');

    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mqReduced.matches;
    story.classList.toggle('hv-reduced-motion', reducedMotion);

    // State shared between layout solver & rAF loop
    let W = stage.clientWidth || window.innerWidth;
    let H = stage.clientHeight || window.innerHeight;
    let sc = 1;
    let ox = 0;
    let oy = 0;
    let s = 1;
    let g = { x: 0, y: 0, w: 0, h: 0 };
    let sEnd = 1;
    let gyEnd = 0;
    let roomKeyed = false;
    let introStarted = false;
    let introStartMs = 0;
    let fontsReady = false;
    let heroReady = Boolean(heroImg.complete && heroImg.naturalWidth);

    const cardSpecs = [0, 1, 2, 3].map(() => ({
      x: 0,
      y: 0,
      w: 266,
      side: -1,
      startT: 11.25,
      endT: 13.1,
    }));

    const startVideoIfAllowed = () => {
      if (!heroVid) return;
      if (reducedMotion) {
        heroVid.pause();
        heroVid.classList.remove('on');
        return;
      }
      const tryPlay = heroVid.play?.();
      if (tryPlay && typeof tryPlay.catch === 'function') {
        tryPlay.catch(() => {});
      }
    };

    const onVideoPlaying = () => {
      if (!reducedMotion && heroVid) {
        heroVid.classList.add('on');
      }
    };
    heroVid?.addEventListener('playing', onVideoPlaying);
    heroVid?.addEventListener('canplay', startVideoIfAllowed);

    const onReducedChange = (e) => {
      reducedMotion = e.matches;
      story.classList.toggle('hv-reduced-motion', reducedMotion);
      startVideoIfAllowed();
    };
    mqReduced.addEventListener('change', onReducedChange);

    // Load room plate cleanly offscreen with CORS and chroma key #00FF00 glass
    const roomPlate = new Image();
    roomPlate.crossOrigin = 'anonymous';
    roomPlate.decoding = 'async';
    roomPlate.src = ROOM_PLATE_URL;
    roomPlate.onload = () => {
      const runKey = () => {
        if (chromaKeyRoomCanvas(roomCv, roomPlate)) {
          roomKeyed = true;
        }
      };
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(runKey, { timeout: 600 });
      } else {
        setTimeout(runKey, 60);
      }
    };

    const tryStartIntro = () => {
      if (introStarted) return;
      if (heroReady && fontsReady) {
        introStarted = true;
        introStartMs = performance.now();
        startVideoIfAllowed();
      }
    };

    const markHeroReady = () => {
      if (heroReady) return;
      heroReady = true;
      tryStartIntro();
    };

    if (heroImg.complete && heroImg.naturalWidth) {
      if (typeof heroImg.decode === 'function') {
        heroImg.decode().then(markHeroReady).catch(markHeroReady);
      } else {
        markHeroReady();
      }
    } else {
      heroImg.addEventListener(
        'load',
        () => {
          if (typeof heroImg.decode === 'function') {
            heroImg.decode().then(markHeroReady).catch(markHeroReady);
          } else {
            markHeroReady();
          }
        },
        { once: true }
      );
    }

    if (document.fonts?.load) {
      Promise.all([
        document.fonts.load('330 100px "Outfit"'),
        document.fonts.load('400 100px "Pinyon Script"'),
        document.fonts.load('400 16px "Poppins"'),
        document.fonts.ready,
      ])
        .then(() => {
          fontsReady = true;
          layoutStage();
          tryStartIntro();
        })
        .catch(() => {
          fontsReady = true;
          tryStartIntro();
        });
    } else if (document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          fontsReady = true;
          layoutStage();
          tryStartIntro();
        })
        .catch(() => {
          fontsReady = true;
          tryStartIntro();
        });
    } else {
      fontsReady = true;
    }

    const failsafeTimer = setTimeout(() => {
      heroReady = true;
      fontsReady = true;
      tryStartIntro();
    }, 3500);

    function layoutStage() {
      W = stage.clientWidth || window.innerWidth;
      H = stage.clientHeight || window.innerHeight;
      const phone = H > 1.15 * W;

      story.classList.toggle('phone', phone);
      s = phone ? Math.min(W / 390, H / 700, 1.9) : clamp(Math.min(W / 1440, H / 900), 0.62, 1.35);

      story.style.setProperty('--s', s.toFixed(6));
      story.style.setProperty('--travel', `${(3.4 * H).toFixed(2)}px`);

      // Plate cover geometry
      sc = Math.max(W / 2048, H / 1360);
      const pw = 2048 * sc;
      const ph = 1360 * sc;
      ox = (W - pw) / 2;
      oy = (H - ph) / 2;

      if (skyEl) {
        skyEl.style.left = `${ox}px`;
        skyEl.style.top = `${oy - 0.6 * ph}px`;
        skyEl.style.width = `${pw}px`;
        skyEl.style.height = `${1.6 * ph}px`;
      }

      [heroImg, towerImg].forEach((img) => {
        if (!img) return;
        img.style.left = `${ox}px`;
        img.style.top = `${oy}px`;
        img.style.width = `${pw}px`;
        img.style.height = `${ph}px`;
      });

      if (heroVid) {
        heroVid.style.left = `${ox}px`;
        heroVid.style.top = `${oy + 208 * sc}px`;
        heroVid.style.width = `${pw}px`;
        heroVid.style.height = `${1152 * sc}px`;
      }

      roomEl.style.width = `${pw}px`;
      roomEl.style.height = `${ph}px`;

      g = {
        x: ox + 1025 * sc,
        y: oy + 561.5 * sc,
        w: 1004 * sc,
        h: 773 * sc,
      };
      sEnd = phone ? Math.min(1, (0.92 * W) / g.w) : 1;

      // 1. Place Nav items & measure navBottom
      let navBottom = 0;
      if (navEl && logoEl && pillEl && langEl && ctaEl) {
        if (phone) {
          const signTop = 18 * s;
          ctaEl.style.left = '';
          ctaEl.style.right = `${20 * s}px`;
          ctaEl.style.top = `${signTop}px`;
          const ctaH = ctaEl.offsetHeight || 36;
          const ctaW = ctaEl.offsetWidth || 100;
          const ctaMid = signTop + ctaH / 2;

          logoEl.style.right = '';
          logoEl.style.left = `${20 * s}px`;
          logoEl.style.top = `${ctaMid - (logoEl.offsetHeight || 30) / 2}px`;

          langEl.style.left = '';
          langEl.style.right = `${20 * s + ctaW + 14 * s}px`;
          langEl.style.top = `${ctaMid - (langEl.offsetHeight || 20) / 2}px`;

          pillEl.style.right = '';
          pillEl.style.left = '50%';
          pillEl.style.top = `${signTop + ctaH + 12 * s}px`;
        } else {
          const cy = H * (67 / 1012);
          logoEl.style.right = '';
          logoEl.style.left = `${W * (93 / 1418)}px`;
          logoEl.style.top = `${cy - (logoEl.offsetHeight || 34) / 2}px`;

          pillEl.style.right = '';
          pillEl.style.left = '50%';
          pillEl.style.top = `${cy - (pillEl.offsetHeight || 40) / 2}px`;

          const ctaRight = W * (92 / 1418);
          ctaEl.style.left = '';
          ctaEl.style.right = `${ctaRight}px`;
          ctaEl.style.top = `${cy - (ctaEl.offsetHeight || 40) / 2}px`;

          const engRight = Math.max(W * (216 / 1418), ctaRight + (ctaEl.offsetWidth || 110) + 16 * s);
          langEl.style.left = '';
          langEl.style.right = `${engRight}px`;
          langEl.style.top = `${cy - (langEl.offsetHeight || 24) / 2}px`;
        }

        [logoEl, pillEl, langEl, ctaEl].forEach((child) => {
          const bottom = child.offsetTop + child.offsetHeight;
          if (bottom > navBottom) navBottom = bottom;
        });
      }

      // 2. Measure & place "Invest in" script + "SKYLINE" headline via canvas ink metrics
      if (measureCtx) {
        let wordW = phone ? W - 40 * s : W * (1303 / 1440);
        let cap = phone
          ? (wordW * 150) / 1303
          : Math.min((150 * H) / 900 * 1.22, (wordW * 150) / 1303);
        if (!phone) {
          wordW = Math.min(wordW, ((cap * 1303) / 150) * 1.25);
        }
        const wordInkLeft = phone ? 20 * s : W * (70 / 1440);

        // Script "Invest in"
        measureCtx.font = '400 100px "Pinyon Script", cursive';
        const sM100 = measureCtx.measureText('Invest in');
        const sInkW100 = Math.max(1, sM100.actualBoundingBoxLeft + sM100.actualBoundingBoxRight);

        const scriptInkW = phone
          ? Math.min(W * 0.5, 260 * s)
          : Math.min(W * (406 / 1440), wordW * (406 / 1303));
        const scriptInkLeft = phone ? 20 * s : W * (73 / 1440);
        const scriptFontSize = (100 * scriptInkW) / sInkW100;

        measureCtx.font = `400 ${scriptFontSize}px "Pinyon Script", cursive`;
        const sM = measureCtx.measureText('Invest in');
        const sAsc = sM.actualBoundingBoxAscent;
        const sDesc = sM.actualBoundingBoxDescent;
        const sFAsc = sM.fontBoundingBoxAscent ?? sAsc;
        const sFDesc = sM.fontBoundingBoxDescent ?? sDesc;
        const sInkH = sAsc + sDesc;
        const sHalfLead = (scriptFontSize - (sFAsc + sFDesc)) / 2;

        // Headline "SKYLINE"
        measureCtx.font = '330 100px "Outfit", system-ui, sans-serif';
        const wM100 = measureCtx.measureText('SKYLINE');
        const capAsc100 = Math.max(1, wM100.actualBoundingBoxAscent);
        const wordFontSize = (100 * cap) / capAsc100;

        measureCtx.font = `330 ${wordFontSize}px "Outfit", system-ui, sans-serif`;
        const wM = measureCtx.measureText('SKYLINE');
        const wInkW = Math.max(1, wM.actualBoundingBoxLeft + wM.actualBoundingBoxRight);
        const scaleX = wordW / wInkW;
        const wFAsc = wM.fontBoundingBoxAscent ?? wM.actualBoundingBoxAscent;
        const wFDesc = wM.fontBoundingBoxDescent ?? wM.actualBoundingBoxDescent;
        const wCAsc = wM.actualBoundingBoxAscent;
        const wHalfLead = (wordFontSize - (wFAsc + wFDesc)) / 2;

        let capTop = H * (446 / 900);
        let scriptInkTop = capTop - sInkH * 0.836;

        if (phone) {
          scriptInkTop = navBottom + 36 * s;
          capTop = scriptInkTop + sInkH * 1.04;
        }

        wordEl.style.fontSize = `${wordFontSize.toFixed(2)}px`;
        wordEl.style.transform = `scaleX(${scaleX.toFixed(5)})`;
        headEl.style.left = `${(wordInkLeft + wM.actualBoundingBoxLeft * scaleX).toFixed(2)}px`;
        headEl.style.top = `${(capTop - (wHalfLead + (wFAsc - wCAsc))).toFixed(2)}px`;

        scriptEl.style.fontSize = `${scriptFontSize.toFixed(2)}px`;
        scriptEl.style.left = `${(scriptInkLeft + sM.actualBoundingBoxLeft).toFixed(2)}px`;
        scriptEl.style.top = `${(scriptInkTop - (sHalfLead + (sFAsc - sAsc))).toFixed(2)}px`;
      }

      // 3. Card Finale layout solver
      const cardEls = cardRefs.current;
      const applyCardVars = (csVal, phVal) => {
        cardEls.forEach((cEl) => {
          if (!cEl) return;
          cEl.style.setProperty('--cs', csVal.toFixed(5));
          cEl.style.setProperty('--ph', phVal.toFixed(4));
          cEl.classList.toggle('compact', csVal < 0.8);
        });
      };

      if (phone) {
        const gap = 10 * s;
        const cw = Math.min(266 * s * 0.9, (W - 32 * s - gap) / 2);
        const csCard = cw / 266;
        const phCard = H < 680 ? 0.65 : 0.85;
        applyCardVars(csCard, phCard);

        const cH = cardEls[0]?.offsetHeight || 200;
        const startX = (W - (2 * cw + gap)) / 2;
        const startY = H - 16 * s - (2 * cH + gap);

        const coords = [
          { x: startX, y: startY, side: -1, startT: 11.25, endT: 13.1 },
          { x: startX + cw + gap, y: startY, side: 1, startT: 11.25, endT: 13.1 },
          { x: startX, y: startY + cH + gap, side: -1, startT: 11.55, endT: 13.3 },
          { x: startX + cw + gap, y: startY + cH + gap, side: 1, startT: 11.55, endT: 13.3 },
        ];
        coords.forEach((c, idx) => {
          cardSpecs[idx] = { ...c, w: cw };
        });

        const stepLimit = startY - 6 * s - (860 - 561.5) * sc * sEnd;
        const minGyForNav = navBottom + 10 * s + (g.h * sEnd) / 2;
        gyEnd = Math.max(minGyForNav, Math.min(g.y, stepLimit));
      } else {
        let csCard = s;
        let phCard = 1;
        const minTop = navBottom + 14 * s;
        const maxBot = H - 12 * s;
        const gap = 12 * s;
        const availH = maxBot - minTop;

        applyCardVars(csCard, phCard);
        let cH = cardEls[0]?.offsetHeight || 240;

        while (2 * cH + gap > availH && csCard > 0.5) {
          csCard = Math.max(0.5, csCard - 0.04);
          applyCardVars(csCard, phCard);
          cH = cardEls[0]?.offsetHeight || cH;
        }
        while (2 * cH + gap > availH && phCard > 0.45) {
          phCard = Math.max(0.45, phCard - 0.05);
          applyCardVars(csCard, phCard);
          cH = cardEls[0]?.offsetHeight || cH;
        }

        if (2 * cH + gap <= availH) {
          const cW = 266 * csCard;
          const topY = Math.min(Math.max(minTop, H * (195 / 998)), maxBot - 2 * cH - gap);
          const botY = Math.max(Math.min(maxBot - cH, H * (581 / 998)), minTop + cH + gap);

          cardSpecs[0] = { x: W * (79 / 1418), y: topY, w: cW, side: -1, startT: 11.25, endT: 13.1 };
          cardSpecs[1] = { x: W * ((1351 - 12) / 1418) - cW, y: topY, w: cW, side: 1, startT: 11.25, endT: 13.1 };
          cardSpecs[2] = { x: W * (212 / 1418), y: botY, w: cW, side: -1, startT: 11.55, endT: 13.3 };
          cardSpecs[3] = { x: W * ((1221 - 12) / 1418) - cW, y: botY, w: cW, side: 1, startT: 11.55, endT: 13.3 };
        } else {
          // Landscape-phone fallback: single bottom row [0, 2, 1, 3]
          const cw = Math.min(266 * s, (W - 24 * s - 3 * 8 * s) / 4);
          csCard = cw / 266;
          phCard = 0.5;
          applyCardVars(csCard, phCard);
          const rowCH = cardEls[0]?.offsetHeight || 120;
          const gapRow = 8 * s;
          const startX = (W - (4 * cw + 3 * gapRow)) / 2;
          const rowY = maxBot - rowCH;
          const rowOrder = [0, 2, 1, 3];
          rowOrder.forEach((cardIdx, slotPos) => {
            const isLeft = slotPos < 2;
            const isInner = slotPos === 1 || slotPos === 2;
            cardSpecs[cardIdx] = {
              x: startX + slotPos * (cw + gapRow),
              y: rowY,
              w: cw,
              side: isLeft ? -1 : 1,
              startT: isInner ? 11.55 : 11.25,
              endT: isInner ? 13.3 : 13.1,
            };
          });
        }
        gyEnd = g.y;
      }
    }

    layoutStage();
    const onResize = () => layoutStage();
    window.addEventListener('resize', onResize, { passive: true });

    let pCur = 0;
    let lastNow = 0;
    let rafId = 0;

    const render = (now) => {
      const dt = lastNow ? Math.min(0.1, Math.max(0.001, (now - lastNow) / 1000)) : 1 / 60;
      lastNow = now;

      const I = reducedMotion ? 999 : introStarted ? (now - introStartMs) / 1000 : 0;

      // Scroll progress over #story (0..1)
      const rect = story.getBoundingClientRect();
      const travelPx = Math.max(1, story.offsetHeight - H);
      const pT = clamp(-rect.top / travelPx, 0, 1);

      if (reducedMotion) {
        pCur = pT >= 0.5 ? 1 : 0;
      } else {
        pCur += (pT - pCur) * (1 - Math.exp(-dt / 0.187));
        if (Math.abs(pT - pCur) < 1e-4) pCur = pT;
      }

      const T = 6.8 + pCur * 6.6;

      // Intro Clocks
      const panP = clamp(I / 2.6, 0, 1);
      const panEase = EASE_PAN(panP);
      const panY = lerp(0.355 * H, 0, panEase);
      const panScale = lerp(1.13, 1, panEase);

      let skyOffset = 0;
      if (I < 1.15) {
        skyOffset = 0.45;
      } else if (I < 2.2) {
        skyOffset = lerp(0.45, -0.063, EASE_SKY1((I - 1.15) / 1.05));
      } else if (I < 3.5) {
        skyOffset = lerp(-0.063, 0, EASE_SKY2((I - 2.2) / 1.3));
      }

      const navOp = EASE_NAV(clamp((I - 1.45) / 0.55, 0, 1));
      const headIntroY = lerp(0.62 * H, 0, EASE_HEAD(clamp((I - 2.6) / 1.9, 0, 1)));
      const scriptIntroY = lerp(0.62 * H, 0, EASE_HEAD(clamp((I - 2.75) / 1.9, 0, 1)));

      // Scroll Timeline Clocks
      const scriptExitP = EASE_EXIT(clamp((T - 6.82) / 0.43, 0, 1));
      const headExitP = EASE_EXIT(clamp((T - 7.0) / 0.42, 0, 1));

      const lnS = T <= 9.0 ? 1.93 : T >= 11.1 ? 0 : SPLINE_LNS(T);
      const q = clamp(1 - lnS / 1.93, 0, 1);

      const pushP = clamp((T - 7.5) / 0.85, 0, 1);
      const push = 1 + 0.3 * EASE_PUSH(pushP) * (1 - q);

      const S = Math.exp(lnS) * Math.pow(sEnd, q);
      const gy = lerp(g.y, gyEnd, q);

      let R = { w: W, h: H, cx: W / 2, cy: H / 2, bottom: H };
      const showRoom = T >= 8.98 && roomKeyed;
      if (showRoom) {
        const gw = g.w * S;
        const gh = g.h * S;
        const x0 = Math.max(0, g.x - gw / 2);
        const y0 = Math.max(0, gy - gh / 2);
        const x1 = Math.min(W, g.x + gw / 2);
        const y1 = Math.min(H, gy + gh / 2);
        R = {
          w: Math.max(1, x1 - x0),
          h: Math.max(1, y1 - y0),
          cx: (x0 + x1) / 2,
          cy: (y0 + y1) / 2,
          bottom: y1,
        };
      }

      const kc = Math.max(R.w / W, R.h / H);
      const viewScale = Math.max(0.001, kc * panScale);

      // Apply Nav fade-in
      if (navEl) {
        navEl.style.opacity = navOp.toFixed(4);
      }

      // Apply View + Tower transforms
      const sharedTransform = `translate3d(${R.cx.toFixed(2)}px, ${R.bottom.toFixed(2)}px, 0) scale(${push.toFixed(5)}) translate3d(${(-R.cx).toFixed(2)}px, ${(-R.bottom).toFixed(2)}px, 0) translate3d(${R.cx.toFixed(2)}px, ${(R.cy + panY).toFixed(2)}px, 0) scale(${viewScale.toFixed(5)}) translate3d(${(-W / 2).toFixed(2)}px, ${(-H / 2).toFixed(2)}px, 0)`;

      if (viewEl) viewEl.style.transform = sharedTransform;
      if (towerEl) towerEl.style.transform = sharedTransform;

      // Skyline independent vertical rise inside #view
      const skyY = ((skyOffset * H - panY) / viewScale).toFixed(2);
      const skyTransform = `translate3d(0, ${skyY}px, 0)`;
      heroImg.style.transform = skyTransform;
      if (heroVid) heroVid.style.transform = skyTransform;

      // Headline & Script
      const hideIntroText = showRoom && q > 0.02;
      const headOp = hideIntroText ? 0 : 1 - headExitP;
      const scriptOp = hideIntroText ? 0 : 1 - scriptExitP;

      headEl.style.opacity = headOp.toFixed(4);
      headEl.style.transform = `translate3d(0, ${(headIntroY + panY + 25 * s * headExitP).toFixed(2)}px, 0)`;

      scriptEl.style.opacity = scriptOp.toFixed(4);
      scriptEl.style.transform = `translate3d(0, ${(scriptIntroY + panY + 25 * s * scriptExitP).toFixed(2)}px, 0)`;

      // Room layer
      if (showRoom) {
        roomEl.style.visibility = 'visible';
        roomEl.style.opacity = '1';
        roomEl.style.transform = `translate3d(${g.x.toFixed(2)}px, ${gy.toFixed(2)}px, 0) scale(${S.toFixed(5)}) translate3d(${(-g.x + ox).toFixed(2)}px, ${(-g.y + oy).toFixed(2)}px, 0)`;
      } else {
        roomEl.style.visibility = 'hidden';
        roomEl.style.opacity = '0';
      }

      // 4 White Property Cards
      cardRefs.current.forEach((cEl, i) => {
        if (!cEl) return;
        const spec = cardSpecs[i];
        const cardP = clamp((T - spec.startT) / (spec.endT - spec.startT), 0, 1);
        const cardE = reducedMotion ? (T >= 11.25 ? 1 : 0) : EASE_CARDS(cardP);
        const offScreenOffset =
          spec.side < 0 ? -(spec.x + spec.w + 40) : W - spec.x + 40;
        const curX = spec.x + offScreenOffset * (1 - cardE);
        const isVisible = cardE > 0.01 && showRoom;

        cEl.style.opacity = isVisible ? Math.min(1, cardE * 2.5).toFixed(4) : '0';
        cEl.style.transform = `translate3d(${curX.toFixed(2)}px, ${spec.y.toFixed(2)}px, 0)`;
        cEl.classList.toggle('ready', cardE > 0.85 && showRoom);
      });

      // Scroll-down cue once room finale settles cleanly
      if (hintEl) {
        hintEl.classList.toggle('show', T >= 12.9);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(failsafeTimer);
      heroVid?.removeEventListener('playing', onVideoPlaying);
      heroVid?.removeEventListener('canplay', startVideoIfAllowed);
      mqReduced.removeEventListener('change', onReducedChange);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const handleNavClick = (e, sectionId, filterPatch) => {
    if (filterPatch && onFilterAndScroll) {
      e.preventDefault();
      onFilterAndScroll(filterPatch);
      return;
    }
    if (sectionId && onScrollToSection) {
      e.preventDefault();
      onScrollToSection(sectionId);
    }
  };

  return (
    <section id="story" ref={storyRef} className="hv-verane-root" aria-label="Homevilla Realty architectural introduction">
      <div className="stage" ref={stageRef}>
        {/* 1. Navigation inside sticky stage */}
        <header className="nav" ref={navRef}>
          <a
            href="#top"
            ref={logoRef}
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="v-logo"
          >
            <img src="/homevillalogo.png" alt="Homevilla Realty" />
          </a>

          <nav className="pill" ref={pillRef} aria-label="Hero quick navigation">
            <a
              href="#featured-properties"
              className="active"
              onClick={(e) => handleNavClick(e, 'featured-properties')}
            >
              Properties
            </a>
            <a href="#featured-properties" onClick={(e) => handleNavClick(e, null, { listingType: 'SALE' })}>
              Buy
            </a>
            <a href="#featured-properties" onClick={(e) => handleNavClick(e, null, { listingType: 'RENT' })}>
              Rent
            </a>
            <a href="#why-homevilla" onClick={(e) => handleNavClick(e, 'why-homevilla')}>
              About
            </a>
            <a href="#contact-advisory" onClick={(e) => handleNavClick(e, 'contact-advisory')}>
              Contact
            </a>
          </nav>

          <a
            href="#our-locations"
            ref={langRef}
            onClick={(e) => handleNavClick(e, 'our-locations')}
            className="v-lang"
            aria-label="Mumbai and Pune Markets"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.3">
              <circle cx="12" cy="12" r="9.5" />
              <ellipse cx="12" cy="12" rx="4.2" ry="9.5" />
              <path d="M3 9h18M2.5 12h19M3 15h18" />
            </svg>
            <span>IN</span>
          </a>

          <a
            href="#contact-advisory"
            ref={ctaRef}
            onClick={(e) => handleNavClick(e, 'contact-advisory')}
            className="v-cta"
          >
            Book a Viewing
          </a>
        </header>

        {/* 2. View Layer (Sky + Masked Hero Plate + Kling Video) */}
        <div id="view" ref={viewRef}>
          <div className="sky" ref={skyRef} />
          <img
            id="heroImg"
            ref={heroImgRef}
            src={HERO_PLATE_URL}
            crossOrigin="anonymous"
            alt=""
            fetchPriority="high"
          />
          <video
            id="heroVid"
            ref={heroVidRef}
            src={HERO_VIDEO_URL}
            muted
            loop
            playsInline
            preload="auto"
            crossOrigin="anonymous"
            aria-hidden="true"
          />
        </div>

        {/* 3. Large Thin "SKYLINE" Headline Behind the Tower */}
        <div id="head" ref={headRef}>
          <span id="word" ref={wordRef}>SKYLINE</span>
        </div>

        {/* 4. Masked Central Tower Layer Passing in Front of "SKYLINE" */}
        <div id="tower" ref={towerRef} aria-hidden="true">
          <img
            id="towerImg"
            ref={towerImgRef}
            src={HERO_PLATE_URL}
            crossOrigin="anonymous"
            alt=""
            style={{
              WebkitMaskImage: TOWER_MASK_URL,
              maskImage: TOWER_MASK_URL,
            }}
          />
        </div>

        {/* 5. Script "Invest in" Sits in Front of the Tower */}
        <span id="script" ref={scriptRef}>Invest in</span>

        {/* 6. Indigo Room Pull-Back Layer with Chroma-Keyed 3-Pane Window */}
        <div id="room" ref={roomRef} aria-hidden="true">
          <span className="side-ext left" />
          <span className="side-ext right" />
          <canvas id="roomCv" ref={roomCvRef} />
        </div>

        {/* 7. Four Floating Property Cards Around the Window */}
        {cardsData.map((card, i) => (
          <article
            key={card.id}
            className="card"
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
          >
            <Link to={card.href} className="card-link">
              <div
                className="photo"
                style={{
                  backgroundImage: `url("${HOUSE_SHEET_URL}")`,
                  backgroundPosition: card.sheetPos,
                }}
              />
              <div className="meta">
                <div className="meta-left">
                  <div className="title">{card.title}</div>
                  <div className="sub">{card.subtitle}</div>
                </div>
                <div className="price">{card.priceText}</div>
              </div>
              <CardSpecIcons beds={card.beds} baths={card.baths} area={card.area} />
            </Link>
          </article>
        ))}

        {/* Scroll Continuation Cue at Finale */}
        <a
          href="#property-search"
          ref={scrollHintRef}
          onClick={(e) => handleNavClick(e, 'property-search')}
          className="scroll-hint"
        >
          Scroll to Search Listings
          <ArrowDown className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
