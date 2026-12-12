"use client";
// จอเวที "アプリの つかいかた": ภาพประกอบทีละขั้น (มือถือจำลองหน้าตาเหมือนแอปจริง) ให้ MC อธิบาย
// ลำดับต้องตรงกับ copy.howto.steps
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { STICKERS } from "@/components/booth/stickers";
import { CameraIcon, FrameIcon, GiftIcon, GlobeIcon, SaveIcon } from "@/components/player/icons";
import { Cheshire } from "@/components/player/wonder/Cheshire";
import { Portal } from "@/components/player/wonder/Portal";
import { Ticket } from "@/components/player/wonder/Gate";
import { LANG_NAMES, LANGS } from "@/lib/i18n/player";
import { TEAMS } from "@/lib/teams";
import { BOOK_INK, HOT, NOTE } from "../book/Book";

const GOLD = "#f5c542";
const HEART = TEAMS.find((t) => t.key === "heart") ?? TEAMS[0];
const loop = { repeat: Infinity, repeatDelay: 0.6 } as const;

/** A phone with a dark Wonderland screen. `w` = width in vw. */
function Phone({ w = 13, children, tilt = 0, bg = "radial-gradient(120% 80% at 50% 10%, #3a2257, #0a0612)" }: { w?: number; children: ReactNode; tilt?: number; bg?: string }) {
  return (
    <div
      className="relative shrink-0 overflow-hidden"
      style={{
        width: `${w}vw`,
        aspectRatio: "9 / 19",
        borderRadius: `${w * 0.14}vw`,
        border: `${w * 0.045}vw solid #111`,
        boxShadow: `0.8vw 0.8vw 0 ${BOOK_INK}`,
        background: bg,
        rotate: `${tilt}deg`,
      }}
    >
      <span className="absolute left-1/2 top-[1.5%] z-20 h-[2.4%] w-[30%] -translate-x-1/2 rounded-full bg-[#111]" />
      <div className="absolute inset-0 flex flex-col items-center px-[6%] pb-[6%] pt-[12%] text-white">{children}</div>
    </div>
  );
}

/** Scales a rem/px-sized component (like the real ticket) to fit the width of its box. */
function Fit({ width, children }: { width: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setK(el.clientWidth / width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={box} className="w-full">
      <div style={{ width, transform: `scale(${k})`, transformOrigin: "0 0", height: 0, opacity: k ? 1 : 0 }}>{children}</div>
    </div>
  );
}

/** Speech-bubble style label in the storybook look. */
function Note({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-block -rotate-3 rounded-[1vw] border-[0.25vw] px-[1.2vw] py-[0.6vh] text-[1.8vw] font-black ${className}`}
      style={{ background: "#fff", color: BOOK_INK, borderColor: BOOK_INK, boxShadow: `0.4vw 0.4vw 0 ${BOOK_INK}` }}
    >
      {children}
    </span>
  );
}

function Finger({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`pointer-events-none absolute z-30 h-[2.6vw] w-[2.6vw] rounded-full border-[0.3vw] border-white bg-[#ff4fa8aa] ${className}`} style={style} />
  );
}

/** A QR-looking square (decoration only): the dark cells, worked out once. */
const QR_N = 21;
const QR_CELLS: [number, number][] = (() => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const finder = (x: number, y: number) => x < 7 && y < 7;
  const out: [number, number][] = [];
  for (let y = 0; y < QR_N; y++)
    for (let x = 0; x < QR_N; x++) {
      if (finder(x, y) || finder(QR_N - 1 - x, y) || finder(x, QR_N - 1 - y)) continue;
      if (rnd() < 0.5) out.push([x, y]);
    }
  return out;
})();

function QRFinder({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={7} height={7} />
      <rect x={1} y={1} width={5} height={5} fill="#fff" />
      <rect x={2} y={2} width={3} height={3} />
    </g>
  );
}

function FakeQR({ size = 12 }: { size?: number }) {
  return (
    <svg viewBox={`-1 -1 ${QR_N + 2} ${QR_N + 2}`} style={{ width: `${size}vw`, height: `${size}vw` }} className="rounded-[0.6vw] bg-white" shapeRendering="crispEdges">
      <g fill={BOOK_INK}>
        {QR_CELLS.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />
        ))}
        <QRFinder x={0} y={0} />
        <QRFinder x={QR_N - 7} y={0} />
        <QRFinder x={0} y={QR_N - 7} />
      </g>
    </svg>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex h-full items-center justify-center gap-[5vw]">{children}</div>;
}

// 1. scan the QR on the stage
function ScanQR() {
  return (
    <Row>
      <div className="flex flex-col items-center gap-[2vh]">
        <div className="-rotate-3 rounded-[1vw] border-[0.35vw] bg-white p-[1vw]" style={{ borderColor: BOOK_INK, boxShadow: `0.8vw 0.8vw 0 ${BOOK_INK}` }}>
          <FakeQR size={15} />
        </div>
        <Note>ステージの QR</Note>
      </div>
      <motion.span className="text-[5vw] font-black" style={{ color: NOTE }} animate={{ x: [0, 20, 0] }} transition={{ duration: 1.2, repeat: Infinity }}>
        →
      </motion.span>
      <Phone bg="#000">
        <div className="relative mt-[20%] flex w-full flex-1 items-start justify-center">
          <div className="relative p-[6%]">
            <FakeQR size={7.5} />
            {/* scan brackets */}
            <motion.div className="absolute inset-0 rounded-[0.8vw] border-[0.3vw] border-[#ffd84a]" animate={{ scale: [1.08, 0.96, 1.08] }} transition={{ duration: 1.4, repeat: Infinity }} />
          </div>
        </div>
        <motion.div
          className="mb-[10%] w-full rounded-[0.8vw] bg-white/90 px-[6%] py-[4%] text-center text-[0.9vw] font-bold text-black"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: [0, 0, 1, 1], y: [10, 10, 0, 0] }}
          transition={{ duration: 3, times: [0, 0.4, 0.55, 1], ...loop }}
        >
          higashikawa … を ひらく
        </motion.div>
      </Phone>
    </Row>
  );
}

// 2. name + class → join; language button top right
function Join() {
  return (
    <Row>
      <Phone w={15}>
        <motion.span
          className="absolute right-[5%] top-[6.5%] z-10 rounded-full border border-white/40 bg-black/50 px-[0.6vw] py-[0.2vw] text-[0.75vw] font-bold"
          animate={{ boxShadow: ["0 0 0 0 #ffd84a00", "0 0 0 0.5vw #ffd84a88", "0 0 0 0 #ffd84a00"] }}
          transition={{ duration: 1.6, repeat: Infinity }}
        >
          <span className="inline-flex items-center gap-[0.2vw]"><GlobeIcon size={12} /> 日本語 ▾</span>
        </motion.span>
        <Cheshire className="mt-[8%] w-[70%]" />
        <p className="mt-[2%] text-[1vw] font-black text-[#f5c542]">ふしぎの くにへ ようこそ</p>
        <p className="mt-[6%] self-start text-[0.8vw] font-bold">なまえ</p>
        <div className="mt-[2%] h-[6%] w-full rounded-[0.6vw] border-2 border-[#d9c2ff55] bg-[#120a1f] px-[5%] text-[1.1vw] leading-[2.2]">
          <motion.span className="inline-block overflow-hidden whitespace-nowrap align-top" animate={{ width: ["0%", "0%", "100%", "100%"] }} transition={{ duration: 3.6, times: [0, 0.1, 0.4, 1], ...loop }}>
            Mai
          </motion.span>
        </div>
        <p className="mt-[5%] self-start text-[0.8vw] font-bold">クラス</p>
        <div className="mt-[2%] grid w-full grid-cols-6 gap-[3%]">
          {"ABCDEF".split("").map((r, i) => (
            <motion.span
              key={r}
              className="flex aspect-square items-center justify-center rounded-[0.4vw] border text-[0.9vw] font-black"
              animate={i === 2 ? { backgroundColor: ["#120a1f", "#120a1f", GOLD, GOLD], color: ["#fff", "#fff", "#2a1840", "#2a1840"] } : undefined}
              transition={{ duration: 3.6, times: [0, 0.45, 0.5, 1], ...loop }}
              style={{ borderColor: "#d9c2ff55", background: "#120a1f" }}
            >
              {r}
            </motion.span>
          ))}
        </div>
        <motion.div
          className="mt-[7%] w-full rounded-[0.7vw] bg-gradient-to-b from-[#ffe27a] to-[#e9a91c] py-[5%] text-center text-[1.05vw] font-black text-[#2a1840]"
          animate={{ scale: [1, 1, 0.92, 1] }}
          transition={{ duration: 3.6, times: [0, 0.7, 0.78, 0.86], ...loop }}
        >
          さんか する
        </motion.div>
      </Phone>
      <div className="flex flex-col items-start gap-[2vh]">
        <Note>ことばを えらべる！</Note>
        <div className="grid grid-cols-2 gap-[0.8vw]">
          {LANGS.map((l) => (
            <span key={l} lang={l} className="rounded-[0.8vw] bg-black/35 px-[1.2vw] py-[0.6vh] text-center text-[1.9vw] font-black">
              {LANG_NAMES[l]}
            </span>
          ))}
        </div>
      </div>
    </Row>
  );
}

// 3. wait for the door
function Door() {
  const phones = [-8, 0, 7];
  return (
    <Row>
      <Portal className="w-[17vw]" />
      <div className="flex items-end gap-[1.5vw]">
        {phones.map((tilt, i) => (
          <Phone key={i} w={9} tilt={tilt}>
            <p className="mt-[10%] text-center text-[0.7vw] font-black text-[#f5c542]">とびらが ひらくのを まってね</p>
            <Portal className="mt-[12%] w-[70%]" />
          </Phone>
        ))}
      </div>
    </Row>
  );
}

// 4. save the ticket (it has the PIN)
function SaveTicket() {
  return (
    <Row>
      <Phone w={15}>
        <p className="text-[1.2vw] font-black text-[#f5c542]">ようこそ！</p>
        <div className="mt-[4%] w-[92%]">
          <Fit width={304}>
            <Ticket team={HEART} name="Mai" room="C" pin="4721" />
          </Fit>
        </div>
        <div className="flex-1" />
        <motion.div
          className="flex w-full items-center justify-center gap-[0.4vw] rounded-[0.7vw] bg-gradient-to-b from-[#ffe27a] to-[#e9a91c] py-[5%] text-[1vw] font-black text-[#2a1840]"
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        >
          <SaveIcon size={16} /> チケットを ほぞん
        </motion.div>
      </Phone>
      <div className="flex flex-col items-start gap-[3vh]">
        <Note>PIN が かいてある</Note>
        <span className="rounded-[1vw] px-[2vw] py-[1vh] font-mono text-[6vw] font-black tracking-[0.3em]" style={{ background: "#2a1840", color: "#fff", boxShadow: `0.6vw 0.6vw 0 ${HOT}` }}>
          4721
        </span>
      </div>
    </Row>
  );
}

// 5. the book: team + score
function Book() {
  return (
    <Row>
      <Phone w={15} bg={`radial-gradient(120% 70% at 50% 0%, ${HEART.color}cc, #3a1f5c 55%, #160c28)`}>
        <div className="relative mt-[22%] aspect-[3/4] w-[84%] [perspective:60vw]">
          {/* ticket poking out */}
          <motion.div
            className="absolute right-[8%] top-0 h-[30%] w-[26%] rounded-t-[0.3vw] bg-[#fff8ea]"
            style={{ rotate: 6, background: `linear-gradient(${HEART.color}, #2a1840)` }}
            animate={{ y: ["0%", "0%", "-55%", "-55%", "0%"] }}
            transition={{ duration: 5, times: [0, 0.3, 0.4, 0.9, 1], ...loop }}
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-r-[0.6vw] bg-[#f6eedd] text-[#2a1840]">
            <p className="text-[0.75vw] font-black">あなたの チーム</p>
            <p className="text-[3.6vw] leading-none" style={{ color: "#d7263d" }}>
              {HEART.symbol}
            </p>
            <p className="text-[1.1vw] font-black" style={{ color: HEART.color }}>
              {HEART.name_ja}
            </p>
            <p className="mt-[6%] text-[0.7vw] font-black">チームの スコア</p>
            <p className="text-[2vw] font-black">245</p>
          </div>
          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center gap-[6%] rounded-r-[0.6vw] text-[#f5c542] [backface-visibility:hidden]"
            style={{ transformOrigin: "0% 50%", background: `radial-gradient(120% 90% at 30% 20%, ${HEART.color}, #2a1840 120%)` }}
            animate={{ rotateY: [0, 0, -175, -175, 0] }}
            transition={{ duration: 5, times: [0, 0.2, 0.35, 0.9, 1], ...loop }}
          >
            <span className="text-[0.6vw] font-black tracking-[0.3em]">HIGASHIKAWA</span>
            <span className="flex h-[30%] w-[48%] items-center justify-center rounded-full border-[0.2vw] border-[#f5c542] text-[2.6vw] text-white">{HEART.symbol}</span>
          </motion.div>
        </div>
        <div className="mt-auto grid w-full grid-cols-3 gap-[4%] text-white">
          {[CameraIcon, FrameIcon, GiftIcon].map((I, i) => (
            <span key={i} className="flex aspect-square items-center justify-center rounded-full border-[0.15vw] border-white/80 bg-white/15">
              <I size={18} />
            </span>
          ))}
        </div>
        <Finger style={{ left: "45%", top: "45%" }} className="animate-ping" />
      </Phone>
      <div className="flex flex-col gap-[2vh]">
        <Note>タップで ひらく</Note>
        <Note className="rotate-2">チーム・スコア・チケット</Note>
      </div>
    </Row>
  );
}

// 6. photobooth: shoot → decorate → print
function Booth() {
  return (
    <Row>
      <Phone w={10}>
        <div className="relative mt-[10%] flex aspect-[0.84] w-full items-center justify-center rounded-[0.5vw] bg-[#3b5f3a]">
          <motion.span className="text-[4vw] font-black" animate={{ opacity: [1, 0, 1, 0, 1, 0], scale: [1.4, 1, 1.4, 1, 1.4, 1] }} transition={{ duration: 3, repeat: Infinity }}>
            3
          </motion.span>
        </div>
        <p className="mt-[8%] text-[0.9vw] font-black">① とる</p>
      </Phone>
      <Phone w={10}>
        <div className="relative mt-[10%] aspect-[0.84] w-full rounded-[0.5vw] bg-[#3b5f3a]">
          {(["santaHat", "star", "heart"] as const).map((k, i) => (
            <motion.img
              key={k}
              src={STICKERS[k].url}
              alt=""
              className="absolute w-[38%]"
              style={{ left: `${[8, 55, 30][i]}%`, top: `${[6, 20, 55][i]}%` }}
              animate={{ scale: [0, 0, 1.2, 1, 1] }}
              transition={{ duration: 3, times: [0, 0.15 + i * 0.2, 0.25 + i * 0.2, 0.3 + i * 0.2, 1], repeat: Infinity }}
            />
          ))}
          <span className="absolute bottom-[6%] left-0 right-0 text-center text-[1vw] font-black text-[#ff4f6d] [-webkit-text-stroke:0.12vw_white]">メリクリ!</span>
        </div>
        <p className="mt-[8%] text-[0.9vw] font-black">② かざる</p>
      </Phone>
      <Phone w={10}>
        <div className="relative z-10 mt-[10%] h-[6%] w-full rounded-[0.4vw] bg-gradient-to-b from-white to-[#d9d3e6]">
          <span className="absolute inset-x-[8%] bottom-[25%] h-[20%] rounded-full bg-[#2a1840]" />
        </div>
        <div className="-mt-[2%] h-[48%] w-[80%] overflow-hidden">
          <motion.div className="aspect-[0.7] w-full border-[0.3vw] border-white bg-[#3b5f3a]" animate={{ y: ["-100%", "0%", "0%"] }} transition={{ duration: 3, times: [0, 0.7, 1], repeat: Infinity }} />
        </div>
        <p className="mt-auto text-[0.9vw] font-black">③ プリント</p>
      </Phone>
      <Note className="self-end">セブンで L サイズ プリント</Note>
    </Row>
  );
}

// 7. swipe the photo up to the board
function Swipe() {
  return (
    <Row>
      <Phone w={15}>
        <p className="text-[1.1vw] font-black text-[#f5c542]">ボードに おくる</p>
        <motion.span className="mt-[4%] text-[1.6vw] font-black text-[#f5c542]" animate={{ y: [0, -6, 0] }} transition={{ duration: 1, repeat: Infinity }}>
          ↑
        </motion.span>
        <motion.div
          className="mt-[2%] aspect-[0.7] w-[60%] border-[0.35vw] border-white bg-[#3b5f3a] shadow-xl"
          animate={{ y: ["0%", "0%", "-160%", "-160%", "0%"], opacity: [1, 1, 0, 0, 1] }}
          transition={{ duration: 3.4, times: [0, 0.3, 0.55, 0.95, 1], ...loop }}
        />
        <motion.div className="absolute left-1/2" style={{ top: "62%" }} animate={{ y: ["0vw", "0vw", "-7vw", "-7vw"], opacity: [0, 1, 1, 0] }} transition={{ duration: 3.4, times: [0, 0.25, 0.55, 0.7], ...loop }}>
          <Finger style={{ position: "relative" }} />
        </motion.div>
        <div className="mt-auto w-full rounded-[0.5vw] bg-white px-[5%] py-[4%] text-[0.85vw] text-black">みんな ありがとう！</div>
      </Phone>
      <div className="flex flex-col items-start gap-[2vh]">
        <Note>ひとり 2まい</Note>
        <motion.span
          className="rounded-[1vw] px-[2vw] py-[1vh] text-[5vw] font-black text-white"
          style={{ background: HEART.color, boxShadow: `0.6vw 0.6vw 0 ${BOOK_INK}` }}
          animate={{ scale: [0.8, 1.1, 1] }}
          transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1.4 }}
        >
          {HEART.symbol} +5
        </motion.span>
      </div>
    </Row>
  );
}

// 8. gift boxes with a QR
function Gift() {
  return (
    <Row>
      <div className="relative flex flex-col items-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG sticker */}
        <img src={STICKERS.gift.url} alt="" className="w-[16vw]" />
        <div className="absolute -right-[3vw] top-[40%] rotate-6 rounded-[0.6vw] border-[0.25vw] bg-white p-[0.5vw]" style={{ borderColor: BOOK_INK }}>
          <FakeQR size={6} />
        </div>
      </div>
      <Phone w={14}>
        <p className="mt-[10%] text-[1.1vw] font-black">プレゼントを あける</p>
        <div className="mt-[8%] w-full rounded-[0.6vw] bg-[#120a1f] py-[5%] text-center font-mono text-[1.3vw] tracking-[0.3em]">ABC234</div>
        <motion.div
          className="mt-[18%] flex flex-col items-center"
          animate={{ scale: [0, 0, 1.3, 1, 1], rotate: [0, 0, -8, 0, 0] }}
          transition={{ duration: 3.4, times: [0, 0.35, 0.5, 0.6, 1], ...loop }}
        >
          <span className="text-[1vw] font-black">おめでとう！</span>
          <span className="mt-[0.5vh] rounded-[0.8vw] px-[1.2vw] text-[3.2vw] font-black" style={{ background: HEART.color }}>
            +50
          </span>
        </motion.div>
      </Phone>
      <Note className="self-end">＋10 〜 ＋100</Note>
    </Row>
  );
}

// 9. closed the page? just open it again (or もどる + PIN)
function Reopen() {
  return (
    <Row>
      <div className="flex flex-col items-center gap-[2vh]">
        <Phone w={11}>
          <div className="flex flex-1 items-center justify-center text-[2.4vw] font-black text-white/40">z z z</div>
        </Phone>
        <Note>とじちゃった…</Note>
      </div>
      <span className="text-[5vw] font-black" style={{ color: NOTE }}>
        →
      </span>
      <div className="flex flex-col items-center gap-[2vh]">
        <Phone w={11} bg={`radial-gradient(120% 70% at 50% 0%, ${HEART.color}cc, #3a1f5c 55%, #160c28)`}>
          <div className="mt-[30%] flex aspect-[3/4] w-[80%] items-center justify-center rounded-r-[0.5vw] text-[3vw] text-white" style={{ background: `radial-gradient(120% 90% at 30% 20%, ${HEART.color}, #2a1840 120%)` }}>
            {HEART.symbol}
          </div>
        </Phone>
        <Note className="rotate-2">ひらけば もどれる</Note>
      </div>
      <div className="flex flex-col items-center gap-[2vh]">
        <span className="rounded-[1vw] bg-white/10 px-[1.5vw] py-[1vh] text-[2vw] font-black">べつの スマホ</span>
        <span className="rounded-[1vw] px-[1.5vw] py-[1vh] text-[2.2vw] font-black text-[#2a1840]" style={{ background: GOLD }}>
          もどる ＋ PIN
        </span>
      </div>
    </Row>
  );
}

export const HOWTO_SCENES = [ScanQR, Join, Door, SaveTicket, Book, Booth, Swipe, Gift, Reopen];
