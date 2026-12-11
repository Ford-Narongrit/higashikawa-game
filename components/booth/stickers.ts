// สติกเกอร์วาดเอง ธีมคริสต์มาส × Alice in Wonderland (SVG ล้วน หน้าตาเหมือนกันทุกเครื่อง)
// ใช้ได้ทั้งเป็น <img> บนจอ และวาดลง canvas ตอนทำรูปจริง

const OUTLINE = "#3a2418";
const S = `stroke="${OUTLINE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

const RAW = {
  santaHat: {
    w: 120,
    h: 100,
    body: `<path d="M14 80 Q22 30 62 16 Q96 8 106 52 L96 56 Q86 34 70 40 Q66 62 70 80 Z" fill="#d7263d" ${S}/>
      <path d="M30 40 Q44 26 62 22" fill="none" stroke="#ff6b7d" stroke-width="5" stroke-linecap="round"/>
      <rect x="6" y="70" width="74" height="22" rx="11" fill="#fff" ${S}/>
      <circle cx="102" cy="58" r="11" fill="#fff" ${S}/>`,
  },
  antlers: {
    w: 160,
    h: 100,
    body: `<g fill="none" stroke="${OUTLINE}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">
        <path d="M56 96 Q50 60 26 36 M38 50 Q20 52 8 40 M30 40 Q32 20 22 6 M47 70 Q60 52 56 34"/>
        <path d="M104 96 Q110 60 134 36 M122 50 Q140 52 152 40 M130 40 Q128 20 138 6 M113 70 Q100 52 104 34"/></g>
      <g fill="none" stroke="#a8693a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M56 96 Q50 60 26 36 M38 50 Q20 52 8 40 M30 40 Q32 20 22 6 M47 70 Q60 52 56 34"/>
        <path d="M104 96 Q110 60 134 36 M122 50 Q140 52 152 40 M130 40 Q128 20 138 6 M113 70 Q100 52 104 34"/></g>`,
  },
  nose: {
    w: 100,
    h: 100,
    body: `<defs><radialGradient id="n" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".45" stop-color="#e01b2f"/><stop offset="1" stop-color="#8f0d1c"/></radialGradient></defs>
      <circle cx="50" cy="50" r="40" fill="url(#n)" ${S}/><ellipse cx="36" cy="34" rx="11" ry="7" fill="#fff" opacity=".85" transform="rotate(-30 36 34)"/>`,
  },
  tree: {
    w: 100,
    h: 120,
    body: `<rect x="42" y="96" width="16" height="18" rx="3" fill="#8a5a2b" ${S}/>
      <path d="M50 14 L88 100 L12 100 Z" fill="#2e9e5b" ${S}/>
      <path d="M50 14 L76 72 L24 72 Z" fill="#3bb46a"/>
      <path d="M22 84 Q50 74 80 88 M30 60 Q52 52 70 62" fill="none" stroke="#f5c542" stroke-width="4" stroke-linecap="round"/>
      <circle cx="38" cy="78" r="5" fill="#e23b4e" ${S}/><circle cx="64" cy="70" r="5" fill="#3d7bf5" ${S}/><circle cx="52" cy="50" r="5" fill="#f5c542" ${S}/><circle cx="68" cy="92" r="5" fill="#ff7eb6" ${S}/>
      <path d="M50 2 L54 12 L65 12 L56 19 L60 30 L50 23 L40 30 L44 19 L35 12 L46 12 Z" fill="#ffd84a" ${S}/>`,
  },
  gift: {
    w: 100,
    h: 100,
    body: `<rect x="12" y="40" width="76" height="54" rx="4" fill="#e23b4e" ${S}/>
      <rect x="6" y="28" width="88" height="18" rx="4" fill="#ff5468" ${S}/>
      <rect x="43" y="28" width="14" height="66" fill="#f5c542" ${S}/>
      <path d="M50 28 Q30 4 20 16 Q14 28 50 28 Q70 4 80 16 Q86 28 50 28 Z" fill="#f5c542" ${S}/>`,
  },
  snowflake: {
    w: 100,
    h: 100,
    body: `<g stroke="#7cc4ff" stroke-width="10" stroke-linecap="round" fill="none">${snowArms()}</g>
      <g stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" fill="none">${snowArms()}</g>`,
  },
  star: {
    w: 100,
    h: 100,
    body: `<path d="M50 6 L62 37 L95 38 L69 58 L78 91 L50 72 L22 91 L31 58 L5 38 L38 37 Z" fill="#ffd84a" ${S}/>
      <path d="M50 18 L58 40 L44 44 Z" fill="#fff6b8" opacity=".9"/>`,
  },
  candyCane: {
    w: 80,
    h: 110,
    body: `<path d="M30 104 L30 38 A20 20 0 0 1 70 38 L70 48" fill="none" stroke="${OUTLINE}" stroke-width="20" stroke-linecap="round"/>
      <path d="M30 104 L30 38 A20 20 0 0 1 70 38 L70 48" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round"/>
      <path d="M30 104 L30 38 A20 20 0 0 1 70 38 L70 48" fill="none" stroke="#e23b4e" stroke-width="14" stroke-dasharray="9 9"/>`,
  },
  bell: {
    w: 100,
    h: 100,
    body: `<path d="M50 16 Q76 18 78 52 Q80 70 92 78 L8 78 Q20 70 22 52 Q24 18 50 16 Z" fill="#f5c542" ${S}/>
      <path d="M32 50 Q34 30 48 26" fill="none" stroke="#fff3b0" stroke-width="5" stroke-linecap="round"/>
      <circle cx="50" cy="84" r="9" fill="#d99a1e" ${S}/>
      <path d="M50 16 Q30 2 26 12 Q24 22 50 16 Q70 2 74 12 Q76 22 50 16 Z" fill="#e23b4e" ${S}/>`,
  },
  snowman: {
    w: 100,
    h: 120,
    body: `<circle cx="50" cy="84" r="30" fill="#fff" ${S}/>
      <circle cx="50" cy="38" r="22" fill="#fff" ${S}/>
      <path d="M28 54 Q50 64 72 54 L74 62 Q50 72 26 62 Z" fill="#e23b4e" ${S}/>
      <path d="M62 60 L68 82 L58 82 Z" fill="#e23b4e" ${S}/>
      <circle cx="42" cy="33" r="3" fill="${OUTLINE}"/><circle cx="58" cy="33" r="3" fill="${OUTLINE}"/>
      <path d="M50 40 L66 44 L50 46 Z" fill="#ff8c2b" ${S}/>
      <circle cx="50" cy="80" r="3" fill="${OUTLINE}"/><circle cx="50" cy="94" r="3" fill="${OUTLINE}"/>
      <rect x="32" y="8" width="36" height="8" rx="2" fill="#2a2233"/><rect x="38" y="-6" width="24" height="16" fill="#2a2233"/>`,
  },
  holly: {
    w: 110,
    h: 80,
    body: `<path d="M54 44 Q40 18 8 22 Q14 30 10 36 Q20 36 22 46 Q30 42 36 50 Q44 42 54 44 Z" fill="#2e9e5b" ${S}/>
      <path d="M56 44 Q70 18 102 22 Q96 30 100 36 Q90 36 88 46 Q80 42 74 50 Q66 42 56 44 Z" fill="#3bb46a" ${S}/>
      <circle cx="46" cy="52" r="9" fill="#e23b4e" ${S}/><circle cx="64" cy="52" r="9" fill="#e23b4e" ${S}/><circle cx="55" cy="64" r="9" fill="#e23b4e" ${S}/>`,
  },
  ornament: {
    w: 100,
    h: 110,
    body: `<rect x="40" y="8" width="20" height="14" rx="3" fill="#f5c542" ${S}/>
      <circle cx="50" cy="64" r="40" fill="#3d7bf5" ${S}/>
      <path d="M12 56 Q50 72 88 56 L89 70 Q50 86 11 70 Z" fill="#ffffff" opacity=".9"/>
      <circle cx="30" cy="62" r="4" fill="#e23b4e"/><circle cx="50" cy="68" r="4" fill="#f5c542"/><circle cx="70" cy="62" r="4" fill="#e23b4e"/>
      <ellipse cx="34" cy="42" rx="10" ry="6" fill="#fff" opacity=".6" transform="rotate(-35 34 42)"/>`,
  },
  gingerbread: {
    w: 100,
    h: 110,
    body: `<path d="M50 6 A18 18 0 0 1 64 36 L90 44 Q98 54 88 58 L66 56 L72 96 Q70 106 60 102 L50 80 L40 102 Q30 106 28 96 L34 56 L12 58 Q2 54 10 44 L36 36 A18 18 0 0 1 50 6 Z" fill="#c07a3a" ${S}/>
      <circle cx="44" cy="22" r="3" fill="#fff"/><circle cx="56" cy="22" r="3" fill="#fff"/>
      <path d="M44 30 Q50 34 56 30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <circle cx="50" cy="52" r="4" fill="#e23b4e"/><circle cx="50" cy="66" r="4" fill="#2e9e5b"/>
      <path d="M14 50 Q18 46 22 50 M78 50 Q82 46 86 50" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  },
  cardHeart: {
    w: 80,
    h: 110,
    body: `<rect x="5" y="5" width="70" height="100" rx="8" fill="#fffdf6" ${S}/>
      <path d="M40 78 Q14 58 18 42 Q22 30 34 32 Q38 34 40 40 Q42 34 46 32 Q58 30 62 42 Q66 58 40 78 Z" fill="#d7263d"/>
      <path d="M14 26 L18 15 L22 26 M15.5 22 L20.5 22" fill="none" stroke="#d7263d" stroke-width="3" stroke-linecap="round"/>
      <path d="M58 84 L62 95 L66 84 M59.5 88 L64.5 88" fill="none" stroke="#d7263d" stroke-width="3" stroke-linecap="round"/>`,
  },
  cardSpade: {
    w: 80,
    h: 110,
    body: `<rect x="5" y="5" width="70" height="100" rx="8" fill="#fffdf6" ${S}/>
      <path d="M40 28 Q66 52 62 64 Q58 76 44 70 L48 82 L32 82 L36 70 Q22 76 18 64 Q14 52 40 28 Z" fill="#2a2233"/>
      <path d="M14 26 L18 15 L22 26 M15.5 22 L20.5 22" fill="none" stroke="#2a2233" stroke-width="3" stroke-linecap="round"/>
      <path d="M58 84 L62 95 L66 84 M59.5 88 L64.5 88" fill="none" stroke="#2a2233" stroke-width="3" stroke-linecap="round"/>`,
  },
  topHat: {
    w: 120,
    h: 100,
    body: `<ellipse cx="60" cy="84" rx="54" ry="12" fill="#2f5d50" ${S}/>
      <path d="M28 84 L22 14 Q60 4 98 14 L92 84 Q60 92 28 84 Z" fill="#3d7a68" ${S}/>
      <path d="M26 58 Q60 66 94 58 L93 72 Q60 80 27 72 Z" fill="#c8102e" ${S}/>
      <rect x="70" y="38" width="22" height="26" fill="#fffdf6" ${S} transform="rotate(12 81 51)"/>
      <path d="M76 46 L86 48 M75 52 L85 54" stroke="${OUTLINE}" stroke-width="2.5"/>`,
  },
  pocketWatch: {
    w: 100,
    h: 110,
    body: `<path d="M50 20 Q60 4 76 8" fill="none" stroke="#d99a1e" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 6"/>
      <rect x="44" y="14" width="12" height="10" rx="3" fill="#f5c542" ${S}/>
      <circle cx="50" cy="64" r="40" fill="#f5c542" ${S}/>
      <circle cx="50" cy="64" r="31" fill="#fffdf6" ${S}/>
      ${ticks()}
      <path d="M50 64 L50 42 M50 64 L64 72" stroke="${OUTLINE}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="50" cy="64" r="4" fill="#c8102e"/>`,
  },
  bunnyEars: {
    w: 120,
    h: 110,
    body: `<path d="M36 106 Q16 60 22 18 Q28 0 40 16 Q54 50 52 106 Z" fill="#fff" ${S}/>
      <path d="M38 96 Q26 60 30 26 Q34 16 39 26 Q46 56 46 96 Z" fill="#ffb3cf"/>
      <path d="M84 106 Q104 60 98 18 Q92 0 80 16 Q66 50 68 106 Z" fill="#fff" ${S}/>
      <path d="M82 96 Q94 60 90 26 Q86 16 81 26 Q74 56 74 96 Z" fill="#ffb3cf"/>`,
  },
  teacup: {
    w: 120,
    h: 100,
    body: `<path d="M44 26 Q36 16 44 8 M60 26 Q52 14 60 4" fill="none" stroke="#c8c0d8" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="54" cy="88" rx="48" ry="9" fill="#fffdf6" ${S}/>
      <path d="M90 46 Q112 44 108 62 Q104 76 84 72" fill="none" stroke="${OUTLINE}" stroke-width="10"/>
      <path d="M90 46 Q112 44 108 62 Q104 76 84 72" fill="none" stroke="#fffdf6" stroke-width="5"/>
      <path d="M16 36 L92 36 Q90 78 54 82 Q18 78 16 36 Z" fill="#fffdf6" ${S}/>
      <path d="M22 50 Q54 58 86 50" fill="none" stroke="#7a5cc4" stroke-width="5"/>
      <circle cx="40" cy="64" r="4" fill="#ff7eb6"/><circle cx="54" cy="68" r="4" fill="#ff7eb6"/><circle cx="68" cy="64" r="4" fill="#ff7eb6"/>`,
  },
  crown: {
    w: 120,
    h: 90,
    body: `<path d="M12 76 L6 22 L36 46 L60 10 L84 46 L114 22 L108 76 Z" fill="#f5c542" ${S}/>
      <rect x="12" y="70" width="96" height="14" rx="3" fill="#e3a91f" ${S}/>
      <circle cx="60" cy="50" r="8" fill="#e23b4e" ${S}/><circle cx="32" cy="58" r="6" fill="#3d7bf5" ${S}/><circle cx="88" cy="58" r="6" fill="#2e9e5b" ${S}/>
      <circle cx="6" cy="20" r="6" fill="#fff6b8" ${S}/><circle cx="60" cy="8" r="6" fill="#fff6b8" ${S}/><circle cx="114" cy="20" r="6" fill="#fff6b8" ${S}/>`,
  },
  sparkles: {
    w: 100,
    h: 100,
    body: `${spark(38, 40, 30, "#ffd84a")}${spark(76, 22, 14, "#fff6b8")}${spark(74, 72, 18, "#ffd84a")}`,
  },
  heart: {
    w: 100,
    h: 90,
    body: `<path d="M50 84 Q8 56 8 30 Q10 8 30 8 Q44 8 50 22 Q56 8 70 8 Q90 8 92 30 Q92 56 50 84 Z" fill="#ff4f6d" ${S}/>
      <ellipse cx="28" cy="28" rx="9" ry="6" fill="#fff" opacity=".7" transform="rotate(-35 28 28)"/>`,
  },
  merry: {
    w: 220,
    h: 80,
    body: `<path d="M10 22 L34 30 L34 66 L10 58 L20 40 Z M210 22 L186 30 L186 66 L210 58 L200 40 Z" fill="#a50f25" ${S}/>
      <path d="M26 16 Q110 2 194 16 L194 56 Q110 42 26 56 Z" fill="#d7263d" ${S}/>
      <text x="110" y="41" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-weight="700" font-size="25" fill="#fff6dc">Merry Christmas</text>`,
  },
} satisfies Record<string, { w: number; h: number; body: string }>;

function snowArms() {
  let s = "";
  for (let i = 0; i < 6; i++) {
    const a = i * 60;
    s += `<g transform="rotate(${a} 50 50)"><path d="M50 50 L50 10 M50 24 L40 16 M50 24 L60 16 M50 36 L42 30 M50 36 L58 30"/></g>`;
  }
  return s;
}

function ticks() {
  let s = "";
  for (let i = 0; i < 12; i++) {
    s += `<path d="M50 37 L50 ${i % 3 ? 40 : 43}" stroke="${OUTLINE}" stroke-width="${i % 3 ? 2 : 3}" transform="rotate(${i * 30} 50 64)"/>`;
  }
  return s;
}

function spark(x: number, y: number, r: number, fill: string) {
  const k = r * 0.25;
  return `<path d="M${x} ${y - r} Q${x + k} ${y - k} ${x + r} ${y} Q${x + k} ${y + k} ${x} ${y + r} Q${x - k} ${y + k} ${x - r} ${y} Q${x - k} ${y - k} ${x} ${y - r} Z" fill="${fill}" stroke="${OUTLINE}" stroke-width="2.5" stroke-linejoin="round"/>`;
}

export type StickerKey = keyof typeof RAW;
export type Sticker = { w: number; h: number; url: string };

/** Each sticker as a data: URL with its own pixel size, so <img> and canvas draw it the same way. */
export const STICKERS = Object.fromEntries(
  Object.entries(RAW).map(([k, s]) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${(s.w + 8) * 4}" height="${(s.h + 12) * 4}" viewBox="-4 -8 ${s.w + 8} ${s.h + 12}">${s.body}</svg>`;
    return [k, { w: s.w + 8, h: s.h + 12, url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` }];
  }),
) as Record<StickerKey, Sticker>;

export const STICKER_KEYS = Object.keys(RAW) as StickerKey[];
