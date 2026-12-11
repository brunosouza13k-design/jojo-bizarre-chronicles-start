import { useCallback, useEffect, useRef, useState } from "react";

/* ============ PARTE 4: DIAMOND IS UNBREAKABLE ============ */
const W = 176;
const H = 272;

type Stage = "prologue" | "repair" | "angelo" | "chili" | "harvest" | "kira" | "cinema" | "ending" | "done";
type Card = { title: string; sub: string; btn: string; retry?: boolean } | null;
type DialogLine = { speaker: string; text: string };
type Dialog = { lines: DialogLine[]; page: number; after: "resume" | "cinema" } | null;

const PROLOGUE =
  "Morioh, 1999. Josuke Higashikata só quer proteger sua cidade, seus amigos e sua família. Com o poder de restaurar qualquer coisa ferida ou quebrada, Crazy Diamond enfrentará uma onda de usuários de Stand — e um assassino que deseja apenas uma vida tranquila.";

const CARDS: Partial<Record<Stage, Card>> = {
  repair: {
    title: "O CORAÇÃO DE JOSUKE",
    sub: "Morioh. Aprenda a usar Crazy Diamond: aproxime-se de cada objeto quebrado com contorno dourado e toque em RESTAURAR. Conserte os 3 para provar que seu poder serve para proteger.",
    btn: "PASSEAR POR MORIOH",
  },
  angelo: {
    title: "CAPÍTULO I · AQUA NECKLACE",
    sub: "Anjuro Katagiri ataca através da água. Desvie das gotas e alcance os 3 recipientes dourados para aprisionar Aqua Necklace. Depois, aproxime-se de Angelo e use DORA DORA.",
    btn: "ENFRENTAR ANGELO",
  },
  chili: {
    title: "CAPÍTULO II · RED HOT CHILI PEPPER",
    sub: "Akira Otoishi usa a rede elétrica de Morioh. Evite as descargas vermelhas, desligue os 3 disjuntores dourados e corte a energia do inimigo antes de atacar.",
    btn: "CORRER ATÉ O PORTO",
  },
  harvest: {
    title: "CAPÍTULO III · O ENXAME HARVEST",
    sub: "Shigechi espalhou Harvest pela cidade. Colete as 6 moedas brilhantes com INTERAGIR, mas não deixe o enxame cercar Josuke. As moedas revelarão uma pista sobre o assassino de Morioh.",
    btn: "PROCURAR AS PISTAS",
  },
  kira: {
    title: "CAPÍTULO FINAL · YOSHIKAGE KIRA",
    sub: "Killer Queen transforma tudo em bomba. Desvie das zonas vermelhas, bolhas de ar e do Sheer Heart Attack. Use DORA DORA de perto; seus golpes carregam a ajuda de Okuyasu, THE HAND.",
    btn: "PROTEGER MORIOH",
  },
};

const REPAIRS = [{ x: 34, y: 218 }, { x: 141, y: 188 }, { x: 87, y: 122 }];
const VALVES = [{ x: 30, y: 126 }, { x: 145, y: 165 }, { x: 42, y: 232 }];
const BREAKERS = [{ x: 145, y: 125 }, { x: 30, y: 170 }, { x: 140, y: 230 }];
const COINS = [{ x: 28, y: 120 }, { x: 145, y: 118 }, { x: 88, y: 155 }, { x: 35, y: 205 }, { x: 140, y: 225 }, { x: 88, y: 245 }];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

function px(c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

function blip(freq = 700, dur = 0.1, type: OscillatorType = "square") {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(45, freq * 0.55), ctx.currentTime + dur);
    g.gain.setValueAtTime(0.07, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur + 0.02);
    o.onended = () => void ctx.close();
  } catch { /* áudio opcional */ }
}

/* ---------- pixel art ---------- */
function drawJosuke(c: CanvasRenderingContext2D, x: number, y: number, t: number, hurt = false) {
  if (hurt && Math.floor(t * 18) % 2) return;
  const b = Math.round(Math.sin(t * 8) * 0.5);
  px(c, "rgba(0,0,0,0.35)", x - 7, y, 14, 3);
  px(c, "#171326", x - 6, y - 30 + b, 12, 6);
  px(c, "#29213c", x - 5, y - 34 + b, 10, 5);
  px(c, "#29213c", x - 7, y - 29 + b, 4, 5);
  px(c, "#e2b08f", x - 4, y - 24 + b, 8, 6);
  px(c, "#241b27", x - 3, y - 21 + b, 2, 1); px(c, "#241b27", x + 1, y - 21 + b, 2, 1);
  px(c, "#33254e", x - 6, y - 18 + b, 12, 12);
  px(c, "#5d4778", x - 8, y - 17 + b, 3, 12); px(c, "#5d4778", x + 5, y - 17 + b, 3, 12);
  px(c, "#e1bd5c", x - 5, y - 16 + b, 3, 2); px(c, "#e1bd5c", x + 2, y - 13 + b, 3, 3);
  px(c, "#273d52", x - 2, y - 17 + b, 4, 10);
  px(c, "#2a213e", x - 6, y - 6, 5, 7); px(c, "#2a213e", x + 1, y - 6, 5, 7);
  px(c, "#15101e", x - 6, y, 5, 2); px(c, "#15101e", x + 1, y, 5, 2);
}

function drawCrazyDiamond(c: CanvasRenderingContext2D, x: number, y: number, t: number, rush: boolean) {
  c.save(); c.globalAlpha = 0.84 + Math.sin(t * 9) * 0.1;
  px(c, "#392b64", x - 10, y - 41, 20, 10);
  px(c, "#d783ac", x - 8, y - 38, 16, 13);
  px(c, "#6ec0c4", x - 5, y - 32, 10, 4);
  px(c, "#ead77d", x - 3, y - 29, 6, 3);
  px(c, "#ce729e", x - 11, y - 24, 22, 14);
  px(c, "#6db8bd", x - 9, y - 22, 18, 5);
  px(c, "#f0d784", x - 4, y - 16, 8, 5);
  if (rush) {
    px(c, "#df8db2", x + 9, y - 23, 19, 5); px(c, "#f1c7da", x + 25, y - 24, 6, 7);
    px(c, "#df8db2", x - 27, y - 16, 18, 5); px(c, "#f1c7da", x - 31, y - 17, 6, 7);
  } else {
    px(c, "#bd628f", x - 15, y - 23, 5, 14); px(c, "#bd628f", x + 10, y - 23, 5, 14);
  }
  c.restore();
}

function drawAqua(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const b = Math.sin(t * 5) * 2;
  px(c, "#0d2b42", x - 9, y - 28 + b, 18, 27);
  px(c, "#287b9c", x - 7, y - 26 + b, 14, 11);
  px(c, "#8ed2d4", x - 4, y - 22 + b, 2, 2); px(c, "#8ed2d4", x + 2, y - 22 + b, 2, 2);
  px(c, "#3d9ab0", x - 8, y - 15 + b, 16, 12);
  for (let i = 0; i < 4; i++) px(c, "#72c4ca", x - 12 + i * 7, y - 5 + b, 3, 10 + Math.sin(t * 4 + i) * 3);
}

function drawChili(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const b = Math.sin(t * 7) * 2;
  px(c, "#4f3b0d", x - 9, y - 30 + b, 18, 29);
  px(c, "#e8c640", x - 7, y - 29 + b, 14, 12);
  px(c, "#fff0a0", x - 4, y - 24 + b, 2, 2); px(c, "#fff0a0", x + 2, y - 24 + b, 2, 2);
  px(c, "#d6a928", x - 8, y - 17 + b, 16, 12);
  for (let i = 0; i < 4; i++) {
    const dx = i % 2 ? 12 : -14;
    px(c, "#fff099", x + dx, y - 27 + i * 7 + b, 3, 5);
  }
}

function drawKira(c: CanvasRenderingContext2D, x: number, y: number, t: number, queen: boolean) {
  const b = Math.sin(t * 3);
  if (queen) {
    c.save(); c.globalAlpha = 0.7;
    px(c, "#733b70", x - 13, y - 42 + b, 26, 12);
    px(c, "#c77eaf", x - 9, y - 36 + b, 18, 17);
    px(c, "#e6d569", x - 5, y - 30 + b, 3, 2); px(c, "#e6d569", x + 2, y - 30 + b, 3, 2);
    px(c, "#a85591", x - 12, y - 19 + b, 24, 15);
    c.restore();
  }
  px(c, "#342a25", x - 6, y - 31 + b, 12, 6);
  px(c, "#d8c5a4", x - 6, y - 32 + b, 12, 5);
  px(c, "#e2b89b", x - 5, y - 26 + b, 10, 7);
  px(c, "#3b2b30", x - 3, y - 23 + b, 2, 1); px(c, "#3b2b30", x + 1, y - 23 + b, 2, 1);
  px(c, "#71608e", x - 7, y - 19 + b, 14, 14);
  px(c, "#d5b94f", x - 2, y - 18 + b, 4, 12);
  px(c, "#71608e", x - 11, y - 18 + b, 4, 13); px(c, "#71608e", x + 7, y - 18 + b, 4, 13);
  px(c, "#3a303f", x - 6, y - 5, 5, 7); px(c, "#3a303f", x + 1, y - 5, 5, 7);
}

function drawOkuyasu(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const b = Math.sin(t * 4) * 0.5;
  px(c, "#b7b5ad", x - 5, y - 28 + b, 10, 5);
  px(c, "#dcae8b", x - 4, y - 23 + b, 8, 6);
  px(c, "#3c3c43", x - 6, y - 17 + b, 12, 12);
  px(c, "#d3b552", x - 5, y - 16 + b, 3, 2);
  px(c, "#2c2c36", x - 5, y - 5, 4, 6); px(c, "#2c2c36", x + 1, y - 5, 4, 6);
}

type Hazard = { x: number; y: number; vx: number; vy: number; life: number; kind: "water" | "spark" | "harvest" | "bubble" | "tank" };
type Zone = { x: number; y: number; w: number; h: number; t: number; warn: number; hit: boolean; kind: "electric" | "bomb" };
type Game = {
  t: number; px: number; py: number; hp: number; maxHp: number; hurt: number; shake: number;
  msg: string; msgT: number; cool: number; punchT: number; enemyHp: number; enemyMax: number;
  enemyX: number; attackT: number; hazards: Hazard[]; zones: Zone[]; progress: number;
  collected: boolean[]; charge: number; freeze: number; midTalk: boolean; rewind: boolean; over: boolean;
};

function fresh(stage: Stage): Game {
  const g: Game = {
    t: 0, px: 88, py: 224, hp: 5, maxHp: 5, hurt: 0, shake: 0, msg: "", msgT: 0,
    cool: 0, punchT: 0, enemyHp: 0, enemyMax: 0, enemyX: 88, attackT: 1.3,
    hazards: [], zones: [], progress: 0, collected: Array(6).fill(false) as boolean[],
    charge: 0, freeze: 0, midTalk: false, rewind: false, over: false,
  };
  if (stage === "repair") { g.hp = 3; g.maxHp = 3; g.py = 236; }
  if (stage === "angelo") { g.enemyHp = 4; g.enemyMax = 4; }
  if (stage === "chili") { g.enemyHp = 5; g.enemyMax = 5; g.py = 220; }
  if (stage === "harvest") { g.hp = 6; g.maxHp = 6; g.py = 236; }
  if (stage === "kira") { g.hp = 9; g.maxHp = 9; g.enemyHp = 14; g.enemyMax = 14; g.py = 226; }
  return g;
}

type UI = { hp: number; maxHp: number; enemyHp: number; progress: number; charge: number; near: boolean; collected: number };

export function DiamondIsUnbreakable({ onExit }: { onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage>("prologue");
  const pendingStage = useRef<Stage | null>(null);
  const G = useRef<Game>(fresh("prologue"));
  const paused = useRef(true);
  const input = useRef({ x: 0, y: 0 });
  const keys = useRef<Record<string, boolean>>({});
  const [stage, setStageState] = useState<Stage>("prologue");
  const [card, setCard] = useState<Card>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [typed, setTyped] = useState(0);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [saved, setSaved] = useState<Stage | null>(null);
  const [endPage, setEndPage] = useState(0);
  const [ui, setUi] = useState<UI>({ hp: 3, maxHp: 3, enemyHp: 0, progress: 0, charge: 0, near: false, collected: 0 });

  useEffect(() => {
    try {
      const value = localStorage.getItem("jojo-part4-stage") as Stage | null;
      if (value && ["repair", "angelo", "chili", "harvest", "kira"].includes(value)) setSaved(value);
    } catch { /* armazenamento opcional */ }
  }, []);

  const openDialog = useCallback((lines: DialogLine[], after: "resume" | "cinema" = "resume") => {
    paused.current = true; setDialog({ lines, page: 0, after });
  }, []);

  const complete = useCallback((next: Stage, title: string, sub: string) => {
    paused.current = true; pendingStage.current = next;
    setCard({ title, sub, btn: "CONTINUAR JORNADA" }); blip(1250, 0.25, "triangle");
  }, []);

  const goStage = useCallback((s: Stage) => {
    pendingStage.current = null; stageRef.current = s; G.current = fresh(s); setStageState(s); setDialog(null); setEndPage(0);
    if (["repair", "angelo", "chili", "harvest", "kira"].includes(s)) {
      try { localStorage.setItem("jojo-part4-stage", s); } catch { /* opcional */ }
    }
    const nextCard = CARDS[s];
    if (nextCard) { paused.current = true; setCard(nextCard); }
    else { setCard(null); paused.current = s === "prologue" || s === "ending" || s === "done"; }
  }, []);

  const flash = (g: Game, text: string) => { g.msg = text; g.msgT = 1.6; };
  const damage = useCallback((g: Game, text: string, amount = 1) => {
    if (g.hurt > 0 || g.over) return;
    g.hp = Math.max(0, g.hp - amount); g.hurt = 0.95; g.shake = 0.35; flash(g, text); blip(140, 0.25, "sawtooth");
    if (g.hp <= 0) {
      g.over = true; paused.current = true; setDialog(null);
      setCard({ title: "JOSUKE CAIU!", sub: "Morioh ainda precisa de você. Retome este capítulo e use Crazy Diamond para mudar o destino.", btn: "TENTAR NOVAMENTE", retry: true });
    }
  }, []);

  useEffect(() => {
    if (stage !== "prologue" || typed >= PROLOGUE.length) return;
    const id = window.setTimeout(() => setTyped((n) => n + 1), 28);
    return () => window.clearTimeout(id);
  }, [stage, typed]);

  const pressAction = () => {
    const g = G.current; const s = stageRef.current;
    if (paused.current || g.over) return;
    if (g.cool > 0) return;
    g.cool = s === "kira" ? 0.38 : 0.52; g.punchT = 0.32;
    if (s === "repair") {
      const target = REPAIRS[g.progress];
      if (target && dist(g.px, g.py, target.x, target.y) < 27) {
        g.progress++; g.shake = 0.15; blip(1100 + g.progress * 100, 0.18, "triangle");
        flash(g, `RESTAURADO! ${g.progress}/3`);
        if (g.progress >= 3) complete("angelo", "CRAZY DIAMOND DESPERTOU", "Josuke domina seu poder de restauração. Mas uma presença aquática invade a casa dos Higashikata: Aqua Necklace.");
      } else flash(g, "ALCANCE O OBJETO DOURADO!");
    } else if (s === "angelo") {
      if (g.progress < 3) {
        const target = VALVES[g.progress]!;
        if (dist(g.px, g.py, target.x, target.y) < 25) {
          g.progress++; blip(900, 0.16, "triangle"); flash(g, g.progress >= 3 ? "AQUA NECKLACE APRISIONADO!" : `RECIPIENTE SELADO! ${g.progress}/3`);
        } else flash(g, "VÁ ATÉ O RECIPIENTE DOURADO!");
      } else if (dist(g.px, g.py - 10, g.enemyX, 76) < 82) {
        g.enemyHp--; g.shake = 0.25; blip(250, 0.1); flash(g, `DORA! ANGELO ${Math.max(0, g.enemyHp)}/4`);
        if (g.enemyHp <= 0) complete("chili", "ANGELO DERROTADO", "O criminoso foi detido. No porto, Akira Otoishi e Red Hot Chili Pepper roubam energia de toda Morioh.");
      } else flash(g, "APROCIME-SE DE ANGELO!");
    } else if (s === "chili") {
      if (g.progress < 3) {
        const target = BREAKERS[g.progress]!;
        if (dist(g.px, g.py, target.x, target.y) < 25) {
          g.progress++; g.zones = []; blip(680, 0.14, "triangle"); flash(g, g.progress >= 3 ? "ENERGIA CORTADA!" : `DISJUNTOR DESLIGADO! ${g.progress}/3`);
        } else flash(g, "ALCANCE O DISJUNTOR DOURADO!");
      } else if (dist(g.px, g.py - 10, g.enemyX, 76) < 84) {
        g.enemyHp--; g.shake = 0.22; blip(260, 0.1); flash(g, `DORA! CHILI PEPPER ${Math.max(0, g.enemyHp)}/5`);
        if (g.enemyHp <= 0) complete("harvest", "RED HOT CHILI PEPPER DERROTADO", "A energia volta ao normal. Shigechi e seu Harvest encontram uma pista: um botão perdido por Yoshikage Kira.");
      } else flash(g, "CHEGUE MAIS PERTO!");
    } else if (s === "harvest") {
      const idx = COINS.findIndex((coin, i) => !g.collected[i] && dist(g.px, g.py, coin.x, coin.y) < 18);
      if (idx >= 0) {
        g.collected[idx] = true; g.progress++; blip(1200 + g.progress * 50, 0.1, "triangle"); flash(g, `MOEDA ${g.progress}/6`);
        if (g.progress >= 6) complete("kira", "A PISTA FINAL", "Entre as moedas, Josuke encontra o botão do terno de Kira. Rohan confirma: o assassino está escondido à vista de todos.");
      } else flash(g, "PROCURE UMA MOEDA BRILHANTE!");
    } else if (s === "kira") {
      if (dist(g.px, g.py - 10, g.enemyX, 80) < 86) {
        g.enemyHp--; g.charge = Math.min(3, g.charge + 0.5); g.shake = 0.23; blip(240 + Math.random() * 70, 0.08);
        flash(g, `DORA! KIRA ${Math.max(0, g.enemyHp)}/14`);
        if (g.enemyHp === 7 && !g.midTalk) {
          g.midTalk = true; g.charge = 3;
          openDialog([{ speaker: "Kira", text: "Sheer Heart Attack não tem fraqueza. E Killer Queen já tocou em tudo ao seu redor." }, { speaker: "Josuke", text: "Okuyasu, abra um caminho! Eu vou proteger Morioh... DORA DORA DORA!" }]);
        } else if (g.enemyHp === 4 && !g.rewind) {
          g.rewind = true; g.enemyHp = 7; g.hazards = []; g.zones = []; g.px = 88; g.py = 226; g.shake = 0.7;
          flash(g, "BITES THE DUST! O TEMPO RETROCEDE!"); blip(90, 0.8, "sawtooth");
        } else if (g.enemyHp <= 0) {
          openDialog([{ speaker: "Kira", text: "Minha vida tranquila... eu só queria viver sem ser perturbado..." }, { speaker: "Josuke", text: "Você tirou a paz de Morioh. Agora vai responder por tudo." }], "cinema");
        }
      } else flash(g, "KIRA ESTÁ FORA DE ALCANCE!");
    }
  };

  const activateHand = () => {
    const g = G.current;
    if (stageRef.current !== "kira" || paused.current || g.charge < 3) return;
    g.charge = 0; g.freeze = 2.5; g.hazards = []; g.zones = [];
    flash(g, "OKUYASU: THE HAND! CAMINHO LIMPO!"); blip(180, 0.45, "sawtooth");
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.key] = true;
      if (e.key === " " && !e.repeat) { e.preventDefault(); pressAction(); }
      if ((e.key === "q" || e.key === "Q") && !e.repeat) activateHand();
    };
    const up = (e: KeyboardEvent) => { keys.current[e.key] = false; };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  });

  useEffect(() => {
    const c = canvasRef.current?.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    let raf = 0; let last = performance.now(); let lastUi = "";
    const stars = Array.from({ length: 35 }, () => ({ x: rnd(0, W), y: rnd(0, H), a: rnd(0.25, 0.9) }));

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const g = G.current; const s = stageRef.current; const run = !paused.current;
      let ix = input.current.x; let iy = input.current.y; const k = keys.current;
      if (k["ArrowLeft"] || k["a"]) ix = -1; if (k["ArrowRight"] || k["d"]) ix = 1;
      if (k["ArrowUp"] || k["w"]) iy = -1; if (k["ArrowDown"] || k["s"]) iy = 1;
      const mag = Math.hypot(ix, iy); const nx = mag > 0.15 ? ix / Math.max(1, mag) : 0; const ny = mag > 0.15 ? iy / Math.max(1, mag) : 0;
      if (run || s === "cinema") g.t += dt;
      if (run) { g.hurt = Math.max(0, g.hurt - dt); g.msgT = Math.max(0, g.msgT - dt); g.cool = Math.max(0, g.cool - dt); g.punchT = Math.max(0, g.punchT - dt); }
      g.shake = Math.max(0, g.shake - dt);
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); if (g.shake > 0) c.translate(rnd(-2, 2), rnd(-2, 2));

      if (["repair", "angelo", "chili", "harvest", "kira"].includes(s)) {
        if (run) {
          g.px = clamp(g.px + nx * 86 * dt, 13, 163); g.py = clamp(g.py + ny * 86 * dt, 104, 253);
          if (s !== "repair" && s !== "harvest" && g.freeze <= 0) g.enemyX = 88 + Math.sin(g.t * (s === "kira" ? 1.0 : 0.8)) * 50;
          if (s === "kira" && g.freeze > 0) g.freeze -= dt;
          if (s !== "repair" && g.freeze <= 0) {
            g.attackT -= dt;
            if (g.attackT <= 0) {
              if (s === "angelo" || s === "harvest") {
                const originX = s === "angelo" ? g.enemyX : rnd(15, 161); const originY = s === "angelo" ? 76 : 90;
                const a = Math.atan2(g.py - 10 - originY, g.px - originX);
                const count = s === "harvest" ? 2 : 1;
                for (let i = 0; i < count; i++) g.hazards.push({ x: originX + i * 5, y: originY, vx: Math.cos(a + i * 0.15) * (s === "harvest" ? 72 : 88), vy: Math.sin(a + i * 0.15) * (s === "harvest" ? 72 : 88), life: 4, kind: s === "harvest" ? "harvest" : "water" });
                g.attackT = s === "harvest" ? rnd(1.0, 1.35) : rnd(0.95, 1.35);
              } else if (s === "chili") {
                if (Math.random() < 0.65) g.zones.push({ x: clamp(g.px + rnd(-14, 14), 12, 152), y: 100, w: 12, h: 166, t: 0, warn: 0.95, hit: false, kind: "electric" });
                else { const a = Math.atan2(g.py - 76, g.px - g.enemyX); g.hazards.push({ x: g.enemyX, y: 76, vx: Math.cos(a) * 100, vy: Math.sin(a) * 100, life: 3.5, kind: "spark" }); }
                g.attackT = rnd(0.9, 1.3);
              } else if (s === "kira") {
                const roll = Math.random();
                if (roll < 0.38) g.zones.push({ x: clamp(g.px - 13 + rnd(-8, 8), 8, 140), y: clamp(g.py - 12, 110, 238), w: 27, h: 23, t: 0, warn: 1.05, hit: false, kind: "bomb" });
                else {
                  const a = Math.atan2(g.py - 80, g.px - g.enemyX); const tank = roll > 0.78;
                  g.hazards.push({ x: g.enemyX, y: 80, vx: Math.cos(a) * (tank ? 55 : 82), vy: Math.sin(a) * (tank ? 55 : 82), life: tank ? 6 : 4.5, kind: tank ? "tank" : "bubble" });
                }
                g.attackT = g.enemyHp <= 7 ? rnd(0.85, 1.15) : rnd(1.05, 1.4);
              }
            }
          }
        }
      }

      /* cenários */
      if (s === "repair") {
        px(c, "#152d38", 0, 0, W, H); px(c, "#315363", 0, 88, W, 184);
        for (let y = 96; y < H; y += 18) for (let x = 0; x < W; x += 24) px(c, (x + y) % 48 ? "#3b626e" : "#345864", x, y, 22, 16);
        px(c, "#172d3b", 10, 30, 50, 58); px(c, "#24465a", 116, 24, 52, 64);
        for (const x of [18, 34, 124, 142]) px(c, "#d7b96d", x, 43, 10, 16);
        REPAIRS.forEach((r, i) => {
          const fixed = i < g.progress; const active = i === g.progress;
          px(c, fixed ? "#4f8b76" : active ? "#d4b354" : "#655747", r.x - 12, r.y - 8, 24, 15);
          px(c, fixed ? "#78b399" : "#897254", r.x - 8, r.y - 13, 16, 7);
          if (!fixed) { px(c, "#211b22", r.x - 2, r.y - 13, 3, 21); px(c, "#211b22", r.x - 11, r.y - 2, 23, 2); }
          if (active) { c.strokeStyle = "#ffe99a"; c.strokeRect(r.x - 16, r.y - 17, 32, 30); }
        });
        if (g.punchT > 0) drawCrazyDiamond(c, g.px, g.py - 2, g.t, true);
      }

      if (s === "angelo") {
        px(c, "#101d29", 0, 0, W, H); px(c, "#243746", 0, 90, W, 182);
        for (let y = 96; y < H; y += 16) for (let x = 0; x < W; x += 16) px(c, (x + y) % 32 ? "#2d4350" : "#263b49", x, y, 15, 15);
        for (let i = 0; i < 18; i++) px(c, "rgba(110,190,210,0.3)", (i * 37) % W, (g.t * 25 + i * 29) % H, 1, 4);
        VALVES.forEach((v, i) => {
          const sealed = i < g.progress; const active = i === g.progress;
          px(c, "#131a22", v.x - 10, v.y - 14, 20, 26);
          px(c, sealed ? "#365a60" : active ? "#e1c35e" : "#718991", v.x - 8, v.y - 12, 16, 22);
          px(c, sealed ? "#17272b" : "#a9d6d3", v.x - 5, v.y - 9, 10, 15);
          if (active) { c.strokeStyle = "#fff0a0"; c.strokeRect(v.x - 13, v.y - 17, 26, 32); }
        });
        drawAqua(c, g.enemyX, 92, g.t); if (g.punchT > 0) drawCrazyDiamond(c, g.px, g.py - 2, g.t, true);
      }

      if (s === "chili") {
        px(c, "#131422", 0, 0, W, H); px(c, "#242a3b", 0, 92, W, 180);
        for (let y = 100; y < H; y += 18) px(c, "#30374b", 0, y, W, 2);
        px(c, "#4b4c56", 12, 30, 6, 62); px(c, "#4b4c56", 156, 30, 6, 62);
        BREAKERS.forEach((b, i) => {
          const off = i < g.progress; const active = i === g.progress;
          px(c, "#11131a", b.x - 11, b.y - 14, 22, 28);
          px(c, off ? "#333b42" : active ? "#d8b744" : "#66717c", b.x - 9, b.y - 12, 18, 24);
          px(c, off ? "#171b1f" : "#ec6850", b.x - 3, b.y - 6, 6, 10);
          if (active) { c.strokeStyle = "#ffe99a"; c.strokeRect(b.x - 14, b.y - 17, 28, 34); }
        });
        for (let i = 0; i < 8; i++) px(c, "#f3dd70", (i * 43 + g.t * 70) % W, 48 + (i % 4) * 10, 5, 2);
        drawChili(c, g.enemyX, 92, g.t); if (g.punchT > 0) drawCrazyDiamond(c, g.px, g.py - 2, g.t, true);
      }

      if (s === "harvest") {
        px(c, "#21332d", 0, 0, W, H); px(c, "#4e6250", 0, 88, W, 184);
        for (let y = 94; y < H; y += 22) for (let x = 0; x < W; x += 28) px(c, (x + y) % 56 ? "#5a705a" : "#526852", x, y, 26, 20);
        px(c, "#233f3b", 8, 26, 44, 62); px(c, "#36524b", 124, 34, 44, 54);
        COINS.forEach((coin, i) => {
          if (g.collected[i]) return;
          const pulse = 1 + Math.sin(g.t * 6 + i) * 0.2;
          c.fillStyle = "rgba(255,224,110,0.3)"; c.beginPath(); c.arc(coin.x, coin.y, 8 * pulse, 0, Math.PI * 2); c.fill();
          px(c, "#f0d265", coin.x - 4, coin.y - 4, 8, 8); px(c, "#fff0a0", coin.x - 2, coin.y - 3, 3, 2);
        });
        for (let i = 0; i < 8; i++) { px(c, "#739348", 18 + i * 20, 72 + Math.sin(g.t * 4 + i) * 4, 7, 5); px(c, "#b4ca6b", 20 + i * 20, 70 + Math.sin(g.t * 4 + i) * 4, 3, 2); }
        if (g.punchT > 0) drawCrazyDiamond(c, g.px, g.py - 2, g.t, true);
      }

      if (s === "kira") {
        px(c, "#17101e", 0, 0, W, H); px(c, "#35253d", 0, 34, W, 58); px(c, "#2a2030", 0, 92, W, 180);
        for (let y = 96; y < H; y += 18) for (let x = 0; x < W; x += 24) px(c, (x + y) % 48 ? "#34283b" : "#2c2232", x, y, 22, 16);
        px(c, "#121019", 16, 40, 36, 42); px(c, "#121019", 124, 40, 36, 42);
        drawKira(c, g.enemyX, 94, g.t, g.freeze > 0 || g.enemyHp <= 7); drawOkuyasu(c, 20, 108, g.t);
        if (g.punchT > 0) drawCrazyDiamond(c, g.px, g.py - 2, g.t, true);
        px(c, "#120d17", 35, 10, 106, 10); px(c, "#4c2738", 37, 13, 102, 5); px(c, "#d784ad", 37, 13, 102 * Math.max(0, g.enemyHp) / 14, 5);
        c.fillStyle = "#ead8e5"; c.font = "7px monospace"; c.fillText("KIRA · KILLER QUEEN", 47, 29);
        px(c, "#120d17", 48, 242, 80, 8); for (let i = 0; i < 3; i++) px(c, i < Math.floor(g.charge + 0.01) ? "#7ed1cd" : "#3a2b43", 50 + i * 26, 244, 22, 4);
        if (g.freeze > 0) { c.fillStyle = "rgba(60,190,185,0.16)"; c.fillRect(0, 0, W, H); c.fillStyle = "#a8f0e7"; c.font = "bold 12px monospace"; c.fillText("THE HAND!", 54, 135); }
      }

      /* perigos */
      if (["angelo", "chili", "harvest", "kira"].includes(s)) {
        if (run && g.freeze <= 0) {
          for (const h of g.hazards) {
            if (h.kind === "tank" || h.kind === "bubble" || h.kind === "harvest") {
              const a = Math.atan2(g.py - 10 - h.y, g.px - h.x); const turn = h.kind === "tank" ? 32 : 18;
              h.vx += Math.cos(a) * turn * dt; h.vy += Math.sin(a) * turn * dt;
            }
            h.x += h.vx * dt; h.y += h.vy * dt; h.life -= dt;
            if (dist(h.x, h.y, g.px, g.py - 11) < (h.kind === "tank" ? 10 : 8)) {
              h.life = 0; damage(g, h.kind === "tank" ? "SHEER HEART ATTACK!" : h.kind === "bubble" ? "BOLHA EXPLOSIVA!" : h.kind === "harvest" ? "HARVEST!" : h.kind === "spark" ? "DESCARGA ELÉTRICA!" : "AQUA NECKLACE!", h.kind === "tank" ? 2 : 1);
            }
          }
          g.hazards = g.hazards.filter((h) => h.life > 0 && h.x > -20 && h.x < W + 20 && h.y > -20 && h.y < H + 20);
        }
        for (const h of g.hazards) {
          if (h.kind === "water") { px(c, "#55b8c7", h.x - 4, h.y - 4, 8, 8); px(c, "#c2f1ec", h.x, h.y - 3, 3, 2); }
          else if (h.kind === "spark") { px(c, "#fff095", h.x - 5, h.y - 2, 10, 4); px(c, "#e0a827", h.x - 1, h.y - 5, 3, 10); }
          else if (h.kind === "harvest") { px(c, "#789e48", h.x - 4, h.y - 3, 8, 6); px(c, "#d0df85", h.x + 1, h.y - 2, 2, 2); }
          else if (h.kind === "bubble") { c.strokeStyle = "#c8b5e5"; c.beginPath(); c.arc(h.x, h.y, 5, 0, Math.PI * 2); c.stroke(); px(c, "#f0d5f0", h.x - 2, h.y - 3, 2, 2); }
          else { px(c, "#b8a649", h.x - 7, h.y - 5, 14, 10); px(c, "#3d3422", h.x - 5, h.y - 3, 10, 6); px(c, "#e95b55", h.x - 2, h.y - 2, 4, 3); }
        }
      }
      if (["chili", "kira"].includes(s)) {
        if (run && g.freeze <= 0) {
          for (const z of g.zones) {
            z.t += dt;
            if (!z.hit && z.t >= z.warn) {
              z.hit = true;
              if (g.px > z.x - 4 && g.px < z.x + z.w + 4 && g.py - 8 > z.y - 4 && g.py - 8 < z.y + z.h + 4) damage(g, z.kind === "bomb" ? "KILLER QUEEN!" : "REDE ELÉTRICA!", z.kind === "bomb" ? 2 : 1);
            }
          }
          g.zones = g.zones.filter((z) => z.t < z.warn + 0.38);
        }
        for (const z of g.zones) {
          const active = z.t >= z.warn;
          c.fillStyle = active ? "rgba(255,240,210,0.9)" : `rgba(255,55,60,${0.22 + Math.sin(z.t * 25) * 0.15})`; c.fillRect(z.x, z.y, z.w, z.h);
          if (active && z.kind === "electric") { px(c, "#f4e984", z.x + 4, z.y, 3, z.h); }
        }
      }

      if (s === "repair" || s === "angelo" || s === "chili" || s === "harvest" || s === "kira") drawJosuke(c, g.px, g.py, g.t, g.hurt > 0);

      if (s === "cinema") {
        const t = g.t; const dawn = clamp((t - 4) / 3, 0, 1);
        const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, dawn > 0 ? `rgb(${Math.round(28 + dawn * 100)},${Math.round(28 + dawn * 95)},${Math.round(55 + dawn * 80)})` : "#1d1429"); bg.addColorStop(1, "#52394e");
        c.fillStyle = bg; c.fillRect(0, 0, W, H);
        for (const st of stars) { c.globalAlpha = (1 - dawn) * st.a; px(c, "#f3e7bd", st.x, st.y, 1, 1); } c.globalAlpha = 1;
        px(c, "#263d47", 0, 208, W, 64); for (let x = 0; x < W; x += 28) { px(c, "#345563", x, 170 + (x % 56 ? 10 : 0), 24, 45); px(c, "#dec574", x + 6, 181, 6, 8); }
        if (t < 4.4) {
          drawJosuke(c, 42, 224, t); drawCrazyDiamond(c, 49, 217, t, t > 1); drawOkuyasu(c, 20, 225, t);
          if (t < 3.8) drawKira(c, 132, 220, t, t < 1);
          if (t > 1 && t < 3.8) { c.fillStyle = "#f0d273"; c.font = "bold 12px monospace"; c.fillText("DORA DORA DORA!", 35 + Math.sin(t * 20) * 3, 145); for (let i = 0; i < 5; i++) px(c, "#efbed6", 86 + i * 8 + Math.sin(t * 17 + i) * 4, 190 + (i % 2) * 10, 10, 3); }
          if (t >= 3.8) { c.fillStyle = "rgba(255,235,190,0.8)"; c.fillRect(0, 0, W, H); }
        } else {
          c.fillStyle = `rgba(255,209,120,${dawn * 0.65})`; c.beginPath(); c.arc(132, 190 - dawn * 95, 24, 0, Math.PI * 2); c.fill();
          drawJosuke(c, 52, 224, t); drawOkuyasu(c, 30, 225, t);
          const flash = Math.floor(t * 5) % 2; px(c, flash ? "#e76a75" : "#6fa9dc", 126, 210, 30, 4);
          c.fillStyle = "#f4e4b0"; c.font = "bold 10px monospace"; c.fillText("MORIOH ESTÁ SEGURA", 30, 50);
        }
        if (t > 8) { stageRef.current = "ending"; setStageState("ending"); paused.current = true; }
      }

      if (s === "prologue" || s === "ending" || s === "done") {
        px(c, "#0b0914", 0, 0, W, H); for (const st of stars) { c.fillStyle = `rgba(255,235,190,${st.a})`; c.fillRect(st.x, st.y, 1, 1); }
        c.strokeStyle = "rgba(110,195,195,0.22)"; c.lineWidth = 2; c.beginPath(); c.moveTo(88, 62); c.lineTo(142, 140); c.lineTo(88, 224); c.lineTo(34, 140); c.closePath(); c.stroke();
      }

      if (g.msgT > 0 && g.msg) {
        c.setTransform(1, 0, 0, 1, 0, 0); c.font = "bold 7px monospace"; const width = Math.min(W - 8, c.measureText(g.msg).width + 10);
        px(c, "rgba(0,0,0,0.82)", (W - width) / 2, 154, width, 14); c.fillStyle = "#f3df92"; c.fillText(g.msg, (W - width) / 2 + 5, 164, width - 10);
      }

      const target = s === "repair" ? REPAIRS[g.progress] : s === "angelo" && g.progress < 3 ? VALVES[g.progress] : s === "chili" && g.progress < 3 ? BREAKERS[g.progress] : undefined;
      const near = Boolean((target && dist(g.px, g.py, target.x, target.y) < 27) || (s === "harvest" && COINS.some((coin, i) => !g.collected[i] && dist(g.px, g.py, coin.x, coin.y) < 18)));
      const next: UI = { hp: g.hp, maxHp: g.maxHp, enemyHp: Math.max(0, g.enemyHp), progress: g.progress, charge: g.charge, near, collected: g.progress };
      const key = JSON.stringify(next); if (key !== lastUi) { lastUi = key; setUi(next); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [damage]);

  const onStick = (e: React.PointerEvent) => {
    const b = baseRef.current?.getBoundingClientRect(); if (!b) return;
    const radius = b.width / 2; let dx = e.clientX - (b.left + radius); let dy = e.clientY - (b.top + radius); const d = Math.hypot(dx, dy);
    if (d > radius) { dx = dx / d * radius; dy = dy / d * radius; }
    input.current = { x: dx / radius, y: dy / radius }; setKnob({ x: dx, y: dy });
  };
  const endStick = () => { input.current = { x: 0, y: 0 }; setKnob({ x: 0, y: 0 }); };

  const onCard = () => {
    const current = card; if (!current) return; blip(760, 0.08, "triangle");
    if (current.retry) { setCard(null); G.current = fresh(stageRef.current); paused.current = false; return; }
    if (pendingStage.current) { goStage(pendingStage.current); return; }
    setCard(null);
    if (stageRef.current === "kira") openDialog([{ speaker: "Kira", text: "Você não entende. Eu nunca perco. Minha vida tranquila será protegida por Killer Queen." }, { speaker: "Josuke", text: "Você já perdeu quando decidiu machucar essa cidade. DORA!" }, { speaker: "Okuyasu", text: "Deixa um pedaço do caminho pra mim, Josuke! THE HAND!" }]);
    else paused.current = false;
  };

  const advanceDialog = () => {
    if (!dialog) return; blip(820, 0.07, "triangle");
    if (dialog.page < dialog.lines.length - 1) { setDialog({ ...dialog, page: dialog.page + 1 }); return; }
    const after = dialog.after; setDialog(null); if (after === "cinema") goStage("cinema"); else paused.current = false;
  };

  const finishPart = () => {
    try {
      const current = Number(localStorage.getItem("jojo-unlocked") || "1"); localStorage.setItem("jojo-unlocked", String(Math.max(current, 5)));
      localStorage.setItem("jojo-part4-done", "1"); localStorage.setItem("jojo-part4-stage", "done");
    } catch { /* armazenamento opcional */ }
    stageRef.current = "done"; setStageState("done"); blip(1450, 0.45, "triangle");
  };

  const playing = ["repair", "angelo", "chili", "harvest", "kira"].includes(stage);
  const actionLabel = stage === "repair" ? "RESTAURAR" : stage === "harvest" ? "INTERAGIR" : "DORA DORA";
  const objective = stage === "repair" ? `Restaurar os objetos (${ui.progress}/3)` : stage === "angelo" ? (ui.progress < 3 ? `Aprisionar Aqua Necklace (${ui.progress}/3)` : `Angelo · ${ui.enemyHp}/4`) : stage === "chili" ? (ui.progress < 3 ? `Cortar a energia (${ui.progress}/3)` : `Chili Pepper · ${ui.enemyHp}/5`) : stage === "harvest" ? `Coletar pistas (${ui.collected}/6)` : stage === "kira" ? `Derrotar Kira · ${ui.enemyHp}/14` : "Diamond is Unbreakable";
  const actionGlow = ui.near || stage === "angelo" && ui.progress >= 3 || stage === "chili" && ui.progress >= 3 || stage === "kira";
  const chapterName = saved === "repair" ? "Crazy Diamond" : saved === "angelo" ? "Aqua Necklace" : saved === "chili" ? "Red Hot Chili Pepper" : saved === "harvest" ? "Harvest" : saved === "kira" ? "Yoshikage Kira" : "";

  return (
    <section className="pb-game jojo-fade-in relative z-20 flex h-[100dvh] flex-col items-center">
      <header className="pb-hud">
        <button className="pb-icon" onClick={onExit} aria-label="Voltar às partes">✕</button>
        <div className="pb-objective"><span className="pb-part">PARTE 4 · DIAMOND IS UNBREAKABLE</span><span>◆ {objective}</span>{playing && <span className="bt-hp" aria-label={`Vida ${ui.hp} de ${ui.maxHp}`}>{Array.from({ length: ui.maxHp }, (_, i) => i < ui.hp ? "♥" : "♡").join(" ")}</span>}</div>
        <span className="pb-icon bt-spacer" aria-hidden="true" />
      </header>
      <div className="pb-stage">
        <canvas ref={canvasRef} width={W} height={H} className="pb-canvas" />
        {stage === "prologue" && <div className="pb-solved sc-prologue"><p className="pb-part">PARTE 4 · PRÓLOGO</p><h2 className="pb-solved-title sc-title">DIAMOND IS UNBREAKABLE</h2><p className="sc-route">MORIOH · 1999<br />JOSUKE · OKUYASU · KOICHI · ROHAN</p><p className="bt-prologue-text">{PROLOGUE.slice(0, typed)}<span className="bt-caret">▌</span></p><button className="jojo-btn jojo-btn-primary" onClick={() => typed < PROLOGUE.length ? setTyped(PROLOGUE.length) : goStage("repair")}>{typed < PROLOGUE.length ? "PULAR" : "COMEÇAR JORNADA"}</button>{saved && <button className="sc-resume" onClick={() => goStage(saved)}>Continuar checkpoint: {chapterName}</button>}</div>}
        {card && <div className="pb-solved jojo-fade-in"><p className="pb-solved-title bt-card-title">{card.title}</p><p className="pb-solved-sub">{card.sub}</p><button className="jojo-btn jojo-btn-primary" onClick={onCard}>{card.btn}</button></div>}
        {dialog && <button className="pb-dialog" onClick={advanceDialog}><span className="pb-dialog-name">{dialog.lines[dialog.page]?.speaker}</span><span className="pb-dialog-text">{dialog.lines[dialog.page]?.text}</span><span className="pb-dialog-next">▼</span></button>}
        {stage === "ending" && <button className="pb-dialog" onClick={() => endPage === 0 ? setEndPage(1) : finishPart()}><span className="pb-dialog-name">Narrador</span><span className="pb-dialog-text">{endPage === 0 ? "Yoshikage Kira nunca mais teria sua vida tranquila. O assassino de Morioh foi derrotado pelos jovens que ele subestimou." : "Ao amanhecer, Josuke e seus amigos voltaram às ruas. Pequenos milagres de amizade e coragem continuariam tornando Morioh uma cidade bizarra — e inquebrável."}</span><span className="pb-dialog-next">▼</span></button>}
        {stage === "done" && <div className="pb-solved jojo-fade-in"><p className="pb-solved-title">PARTE 4 CONCLUÍDA</p><div className="bt-lock" aria-hidden="true"><span className="bt-lock-half bt-lock-l">🔒</span><span className="bt-lock-half bt-lock-r">🔒</span><span className="bt-lock-burst">ダイヤ!</span></div><p className="pb-solved-sub">Progresso salvo.<br />PARTE 5: Golden Wind desbloqueada!</p><p className="pb-tbc">TO BE CONTINUED ⟶</p><button className="jojo-btn" onClick={onExit}>VOLTAR ÀS PARTES</button></div>}
      </div>
      <div className="pb-controls sc-controls" style={{ visibility: playing ? "visible" : "hidden" }}>
        <div ref={baseRef} className="pb-stick" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onStick(e); }} onPointerMove={(e) => e.buttons && onStick(e)} onPointerUp={endStick} onPointerCancel={endStick}><div className="pb-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} /></div>
        {stage === "kira" && <button className={`sc-world du-hand ${ui.charge >= 3 ? "sc-world-ready" : ""}`} disabled={ui.charge < 3} onClick={activateHand}>THE HAND<small>{ui.charge >= 3 ? "OKUYASU PRONTO" : `${Math.floor(ui.charge)}/3`}</small></button>}
        <button className={`pb-interact ${actionGlow ? "pb-interact-on" : ""}`} onPointerDown={(e) => { e.preventDefault(); pressAction(); }}>{actionLabel}<small>{stage === "repair" ? "Crazy Diamond" : stage === "harvest" ? "perto da moeda" : "Crazy Diamond"}</small></button>
      </div>
    </section>
  );
}
