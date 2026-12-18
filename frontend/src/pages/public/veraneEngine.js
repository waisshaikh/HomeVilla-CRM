export const PROXY_BASE = 'https://images.higgs.ai/?default=1&output=webp&q=85';

export function buildProxyUrl(resultUrl, width) {
  return `${PROXY_BASE}&url=${encodeURIComponent(resultUrl)}&w=${width}`;
}

export const HERO_PLATE_URL = buildProxyUrl(
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_114206_b326116b-1b08-4b0a-95c7-e0b20c6986ee.png',
  2048
);

export const ROOM_PLATE_URL = buildProxyUrl(
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_114205_7235737c-137f-49d3-b967-ff0d65b5c4d3.png',
  2048
);

export const HOUSE_SHEET_URL = buildProxyUrl(
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_114207_afc537ef-59b8-44f3-bea8-6e64ae6af08f.png',
  1400
);

export const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_131845_acb065cd-9dea-4e18-8f20-1d2634228a92.mp4';

// Exact SVG mask matching the central cylindrical supertall + blurred crown glow
const TOWER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2048 1360"><defs><filter id="b"><feGaussianBlur stdDeviation="14"/></filter></defs><polygon fill="#fff" points="978,1222 986,1150 990,700 994,420 990,340 994,316 1054,316 1058,340 1062,420 1065,1000 1068,1200 1074,1222"/><ellipse cx="1024" cy="322" rx="62" ry="38" fill="#fff" filter="url(#b)"/></svg>`;
export const TOWER_MASK_URL = `url("data:image/svg+xml,${encodeURIComponent(TOWER_SVG)}")`;

export const ROOM_KEY_TIMES = [9.0, 9.2, 9.5, 9.8, 10.1, 10.4, 10.63, 10.8, 10.97, 11.1, 11.3];
export const ROOM_KEY_LNS = [1.93, 1.749, 1.526, 1.253, 0.956, 0.642, 0.358, 0.166, 0.058, 0, 0];

export const SHOWCASE_FALLBACK_CARDS = [
  {
    id: 'fallback-bandra',
    title: 'Sea-Breeze Modern Villa',
    subtitle: 'Bandra West, Mumbai',
    priceText: '₹9.25 Cr',
    beds: '4',
    baths: '4',
    area: '2,850 sq.ft.',
    sheetPos: '1% 1%',
    href: '/properties?city=Mumbai&propertyType=VILLA',
  },
  {
    id: 'fallback-worli',
    title: 'Skyline Horizon Residence',
    subtitle: 'Worli Sea Face, Mumbai',
    priceText: '₹5.40 Cr',
    beds: '3',
    baths: '3',
    area: '1,520 sq.ft.',
    sheetPos: '99% 1%',
    href: '/properties?city=Mumbai&propertyType=APARTMENT',
  },
  {
    id: 'fallback-baner',
    title: 'Baner Crest Sky Penthouse',
    subtitle: 'Baner, Pune',
    priceText: '₹1.15 L/mo',
    beds: '3',
    baths: '3',
    area: '1,850 sq.ft.',
    sheetPos: '1% 99%',
    href: '/properties?city=Pune&listingType=RENT',
  },
  {
    id: 'fallback-kp',
    title: 'Koregaon Park Garden Suite',
    subtitle: 'Koregaon Park, Pune',
    priceText: '₹2.65 Cr',
    beds: '3',
    baths: '3',
    area: '1,410 sq.ft.',
    sheetPos: '99% 99%',
    href: '/properties?city=Pune&propertyType=APARTMENT',
  },
];

export function clamp(v, a = 0, b = 1) {
  return Math.max(a, Math.min(b, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Evaluates a CSS-compatible cubic-bezier(x1, y1, x2, y2) with Newton iteration + bisection fallback.
 */
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;

  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;

    let t = x;
    for (let i = 0; i < 6; i += 1) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-6) return sampleY(t);
      const dx = sampleDX(t);
      if (Math.abs(dx) < 1e-6) break;
      t -= err / dx;
    }

    let lo = 0;
    let hi = 1;
    t = clamp(t, 0, 1);
    for (let i = 0; i < 10; i += 1) {
      const val = sampleX(t);
      if (Math.abs(val - x) < 1e-6) break;
      if (x > val) lo = t;
      else hi = t;
      t = (lo + hi) * 0.5;
    }
    return sampleY(t);
  };
}

/**
 * Fritsch-Carlson monotone cubic spline interpolator for room pull-back ln(S) keyframes.
 */
export function createMonotoneSpline(xs, ys) {
  const n = xs.length;
  const d = new Array(n - 1);
  const m = new Array(n);

  for (let i = 0; i < n - 1; i += 1) {
    d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  }

  m[0] = d[0];
  for (let i = 1; i < n - 1; i += 1) {
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  }
  m[n - 1] = d[n - 2];

  for (let i = 0; i < n - 1; i += 1) {
    if (Math.abs(d[i]) < 1e-9) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i] / d[i];
      const b = m[i + 1] / d[i];
      const h = Math.hypot(a, b);
      if (h > 3) {
        const t = 3 / h;
        m[i] = t * a * d[i];
        m[i + 1] = t * b * d[i];
      }
    }
  }

  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];

    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xs[mid] <= x) lo = mid;
      else hi = mid;
    }

    const h = xs[lo + 1] - xs[lo];
    const t = (x - xs[lo]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    return h00 * ys[lo] + h10 * h * m[lo] + h01 * ys[lo + 1] + h11 * h * m[lo + 1];
  };
}

/**
 * Chroma keys #00FF00 window glass out of the 2048x1360 room plate onto a 2D canvas.
 */
export function chromaKeyRoomCanvas(canvas, img) {
  if (!canvas || !img) return false;
  const w = 2048;
  const h = 1360;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const len = data.length;
    const inv255 = 1 / 255;
    const invEdge = 1 / (0.38 - 0.1);

    for (let i = 0; i < len; i += 4) {
      const r = data[i] * inv255;
      const g = data[i + 1] * inv255;
      const b = data[i + 2] * inv255;
      const m = r > b ? r : b;
      const k = g - m;
      if (k > 0.05) {
        if (k >= 0.38) {
          data[i + 3] = 0;
        } else if (k > 0.1) {
          const u = (k - 0.1) * invEdge;
          const smooth = u * u * (3 - 2 * u);
          data[i + 3] = ((1 - smooth) * 255) | 0;
        }
        const gMax = m * 0.96;
        if (g > gMax) {
          data[i + 1] = (gMax * 255) | 0;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return true;
  } catch {
    return false;
  }
}
