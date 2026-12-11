import { useCallback, useEffect, useRef, useState } from "react";
import dioPortrait from "@/assets/dio-portrait.png";

/* ============ PARTE 3: STARDUST CRUSADERS ============ */
const W = 176;
const H = 272;

type Stage =
  "prologue" | "awakening" | "ship" | "mirrors" | "sun" | "dio" | "cinema" | "ending" | "done";
type Card = { title: string; sub: string; btn: string; retry?: boolean } | null;
type DialogLine = { speaker: string; text: string };
type Dialog = { lines: DialogLine[]; page: number; after: "resume" | "cinema" } | null;

const PROLOGUE =
  "Japão, 1989. Um espírito de batalha desperta em Jotaro Kujo: o Star Platinum. Para salvar sua mãe, Holy, ele atravessará o mundo com seus aliados até o Cairo, onde DIO aguarda no coração da noite. A jornada dos Stardust Crusaders começa agora.";

const CARDS: Partial<Record<Stage, Card>> = {
  awakening: {
    title: "O DESPERTAR DO STAR PLATINUM",
    sub: "Tóquio. Jotaro precisa dominar o poder que chamava de espírito maligno. Toque em STAR PLATINUM quando o marcador cruzar a faixa dourada e quebre os 3 selos da cela.",
    btn: "DESPERTAR O STAND",
  },
  ship: {
    title: "CAPÍTULO I · MAR DO SUDESTE ASIÁTICO",
    sub: "A bordo do navio, Dark Blue Moon controla as correntes e os redemoinhos. Aproxime-se, desvie dos jatos e use ORA ORA para vencer o usuário do Stand aquático.",
    btn: "LUTAR NO CONVÉS",
  },
  mirrors: {
    title: "CAPÍTULO II · CALCUTÁ",
    sub: "Hanged Man se esconde nos reflexos. Alcance o espelho dourado que estiver piscando e destrua os 3 reflexos. Sem esconderijo, o inimigo poderá receber os golpes de Star Platinum.",
    btn: "SEGUIR OS REFLEXOS",
  },
  sun: {
    title: "CAPÍTULO III · DESERTO DA ARÁBIA",
    sub: "O Sol artificial queima o deserto. Use a sombra das rochas para baixar o calor. Perto da rocha dourada, toque em ARREMESSAR e atinja o inimigo 3 vezes.",
    btn: "CRUZAR O DESERTO",
  },
  dio: {
    title: "CAPÍTULO FINAL · CAIRO",
    sub: "DIO e The World esperam na mansão. Aproxime-se para atacar com ORA ORA. Acertar golpes carrega seu poder: quando estiver cheio, use THE WORLD para mover-se no tempo parado.",
    btn: "SUBIR AS ESCADAS",
  },
};

const MIRRORS = [
  { x: 30, y: 126 },
  { x: 145, y: 165 },
  { x: 42, y: 232 },
];
const ROCKS = [
  { x: 34, y: 218 },
  { x: 141, y: 188 },
  { x: 87, y: 122 },
];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

function px(
  c: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

function blip(freq = 700, dur = 0.1, type: OscillatorType = "square") {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(45, freq * 0.55), ctx.currentTime + dur);
    g.gain.setValueAtTime(0.07, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur + 0.02);
    o.onended = () => void ctx.close();
  } catch {
    /* áudio opcional */
  }
}

/* ---------- pixel art ---------- */
function drawJotaro(c: CanvasRenderingContext2D, x: number, y: number, t: number, hurt = false) {
  if (hurt && Math.floor(t * 18) % 2) return;
  const b = Math.round(Math.sin(t * 8) * 0.5);
  px(c, "rgba(0,0,0,0.4)", x - 7, y - 1, 14, 3);
  px(c, "#090910", x - 6, y - 29 + b, 12, 6);
  px(c, "#191923", x - 5, y - 25 + b, 10, 5);
  px(c, "#e0ae8e", x - 4, y - 20 + b, 8, 5);
  px(c, "#15121b", x - 3, y - 18 + b, 2, 1);
  px(c, "#15121b", x + 1, y - 18 + b, 2, 1);
  px(c, "#171522", x - 6, y - 15 + b, 12, 10);
  px(c, "#252133", x - 8, y - 14 + b, 3, 12);
  px(c, "#252133", x + 5, y - 14 + b, 3, 12);
  px(c, "#d7ad4e", x - 5, y - 14 + b, 2, 1);
  px(c, "#d7ad4e", x - 3, y - 13 + b, 2, 1);
  px(c, "#d7ad4e", x - 1, y - 12 + b, 2, 1);
  px(c, "#161420", x - 6, y - 5, 5, 6);
  px(c, "#161420", x + 1, y - 5, 5, 6);
  px(c, "#09090e", x - 6, y, 5, 2);
  px(c, "#09090e", x + 1, y, 5, 2);
}

function drawStarPlatinum(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  rush: boolean,
) {
  const pulse = 0.82 + Math.sin(t * 9) * 0.12;
  c.save();
  c.globalAlpha = pulse;
  px(c, "#28123f", x - 11, y - 39, 22, 10);
  px(c, "#512276", x - 9, y - 37, 18, 13);
  px(c, "#a06ac4", x - 5, y - 31, 10, 8);
  px(c, "#e4c35e", x - 5, y - 26, 10, 2);
  px(c, "#743d9c", x - 10, y - 23, 20, 13);
  px(c, "#d6b456", x - 10, y - 14, 20, 3);
  px(c, "#5c2b82", x - 8, y - 11, 16, 10);
  if (rush) {
    px(c, "#9d5fc2", x + 9, y - 24, 18, 5);
    px(c, "#e2c5ee", x + 24, y - 25, 6, 7);
    px(c, "#9d5fc2", x - 26, y - 18, 18, 5);
    px(c, "#e2c5ee", x - 30, y - 19, 6, 7);
  } else {
    px(c, "#743d9c", x - 15, y - 22, 5, 14);
    px(c, "#743d9c", x + 10, y - 22, 5, 14);
  }
  c.restore();
}

function drawDarkBlueMoon(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const b = Math.sin(t * 4) * 2;
  px(c, "#071b27", x - 10, y - 30 + b, 20, 29);
  px(c, "#236a79", x - 8, y - 28 + b, 16, 11);
  px(c, "#61a4a1", x - 5, y - 24 + b, 10, 7);
  px(c, "#e8d76d", x - 4, y - 22 + b, 2, 2);
  px(c, "#e8d76d", x + 2, y - 22 + b, 2, 2);
  px(c, "#164554", x - 8, y - 17 + b, 16, 12);
  for (let i = 0; i < 4; i++) {
    px(c, "#2b8390", x - 14 + i * 8, y - 7 + b, 3, 12 + Math.sin(t * 5 + i) * 3);
  }
}

function drawHangedMan(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const b = Math.sin(t * 6) * 2;
  px(c, "#100c16", x - 8, y - 28 + b, 16, 28);
  px(c, "#bbb1a4", x - 6, y - 27 + b, 12, 9);
  px(c, "#5d354f", x - 4, y - 23 + b, 2, 2);
  px(c, "#5d354f", x + 2, y - 23 + b, 2, 2);
  px(c, "#81776d", x - 7, y - 18 + b, 14, 13);
  for (let i = 0; i < 4; i++) px(c, "#d3c8b7", x - 7, y - 17 + b + i * 3, 14, 1);
  px(c, "#c7bbaa", x - 14, y - 18 + b, 7, 3);
  px(c, "#c7bbaa", x + 7, y - 12 + b, 7, 3);
  px(c, "#e8d778", x - 15, y - 19 + b, 3, 2);
  px(c, "#e8d778", x + 12, y - 13 + b, 3, 2);
}

function drawDio(c: CanvasRenderingContext2D, x: number, y: number, t: number, world: boolean) {
  const b = Math.sin(t * 3) * 1;
  if (world) {
    c.save();
    c.globalAlpha = 0.65;
    px(c, "#b7a23d", x - 13, y - 42 + b, 26, 12);
    px(c, "#d2bd58", x - 9, y - 36 + b, 18, 17);
    px(c, "#494022", x - 4, y - 30 + b, 2, 2);
    px(c, "#494022", x + 2, y - 30 + b, 2, 2);
    px(c, "#8c7b2c", x - 12, y - 19 + b, 24, 15);
    c.restore();
  }
  px(c, "#18100d", x - 7, y - 31 + b, 14, 7);
  px(c, "#e3bf48", x - 6, y - 32 + b, 12, 7);
  px(c, "#e9bd97", x - 5, y - 25 + b, 10, 7);
  px(c, "#3b1c20", x - 3, y - 22 + b, 2, 1);
  px(c, "#3b1c20", x + 1, y - 22 + b, 2, 1);
  px(c, "#5f9b52", x - 6, y - 27 + b, 12, 2);
  px(c, "#d6aa39", x - 7, y - 18 + b, 14, 13);
  px(c, "#6b9d4d", x - 2, y - 18 + b, 4, 13);
  px(c, "#d6aa39", x - 11, y - 17 + b, 4, 13);
  px(c, "#d6aa39", x + 7, y - 17 + b, 4, 13);
  px(c, "#3c2c23", x - 6, y - 5, 5, 7);
  px(c, "#3c2c23", x + 1, y - 5, 5, 7);
}

type Hazard = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  kind: "water" | "knife";
};
type Zone = {
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  warn: number;
  hit: boolean;
  kind: "water" | "sun" | "roller";
};

type Game = {
  t: number;
  px: number;
  py: number;
  hp: number;
  maxHp: number;
  hurt: number;
  shake: number;
  msg: string;
  msgT: number;
  cool: number;
  punchT: number;
  seals: number;
  enemyHp: number;
  enemyMax: number;
  enemyX: number;
  attackT: number;
  hazards: Hazard[];
  zones: Zone[];
  progress: number;
  heat: number;
  charge: number;
  freeze: number;
  stopWarn: number;
  midTalk: boolean;
  over: boolean;
};

function fresh(stage: Stage): Game {
  const g: Game = {
    t: 0,
    px: 88,
    py: 224,
    hp: 5,
    maxHp: 5,
    hurt: 0,
    shake: 0,
    msg: "",
    msgT: 0,
    cool: 0,
    punchT: 0,
    seals: 0,
    enemyHp: 0,
    enemyMax: 0,
    enemyX: 88,
    attackT: 1.4,
    hazards: [],
    zones: [],
    progress: 0,
    heat: 15,
    charge: 0,
    freeze: 0,
    stopWarn: 0,
    midTalk: false,
    over: false,
  };
  if (stage === "awakening") {
    g.hp = 3;
    g.maxHp = 3;
  }
  if (stage === "ship") {
    g.enemyHp = 6;
    g.enemyMax = 6;
    g.py = 220;
  }
  if (stage === "mirrors") {
    g.enemyHp = 3;
    g.enemyMax = 3;
    g.py = 224;
  }
  if (stage === "sun") {
    g.enemyHp = 3;
    g.enemyMax = 3;
    g.py = 236;
  }
  if (stage === "dio") {
    g.hp = 8;
    g.maxHp = 8;
    g.enemyHp = 12;
    g.enemyMax = 12;
    g.py = 226;
  }
  return g;
}

type UI = {
  hp: number;
  maxHp: number;
  enemyHp: number;
  enemyMax: number;
  seals: number;
  progress: number;
  heat: number;
  charge: number;
  near: boolean;
  markerGood: boolean;
  stopWarn: boolean;
};

const markerGood = (g: Game) => Math.abs((Math.sin(g.t * 1.6) + 1) / 2 - 0.5) < 0.23;

export function StardustCrusaders({ onExit }: { onExit: () => void }) {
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
  const [ui, setUi] = useState<UI>({
    hp: 3,
    maxHp: 3,
    enemyHp: 0,
    enemyMax: 0,
    seals: 0,
    progress: 0,
    heat: 0,
    charge: 0,
    near: false,
    markerGood: false,
    stopWarn: false,
  });

  useEffect(() => {
    try {
      const value = localStorage.getItem("jojo-part3-stage") as Stage | null;
      if (value && ["awakening", "ship", "mirrors", "sun", "dio"].includes(value)) setSaved(value);
    } catch {
      /* armazenamento opcional */
    }
  }, []);

  const openDialog = useCallback((lines: DialogLine[], after: "resume" | "cinema" = "resume") => {
    paused.current = true;
    setDialog({ lines, page: 0, after });
  }, []);

  const complete = useCallback((next: Stage, title: string, sub: string) => {
    paused.current = true;
    pendingStage.current = next;
    setCard({ title, sub, btn: "CONTINUAR JORNADA" });
    blip(1200, 0.25, "triangle");
  }, []);

  const goStage = useCallback((s: Stage) => {
    pendingStage.current = null;
    stageRef.current = s;
    G.current = fresh(s);
    setStageState(s);
    setDialog(null);
    setEndPage(0);
    if (["awakening", "ship", "mirrors", "sun", "dio"].includes(s)) {
      try {
        localStorage.setItem("jojo-part3-stage", s);
      } catch {
        /* opcional */
      }
    }
    const nextCard = CARDS[s];
    if (nextCard) {
      paused.current = true;
      setCard(nextCard);
    } else {
      setCard(null);
      paused.current = s === "prologue" || s === "ending" || s === "done";
    }
  }, []);

  const flash = (g: Game, text: string) => {
    g.msg = text;
    g.msgT = 1.6;
  };

  const damage = useCallback((g: Game, text: string, amount = 1) => {
    if (g.hurt > 0 || g.over) return;
    g.hp = Math.max(0, g.hp - amount);
    g.hurt = 0.9;
    g.shake = 0.35;
    flash(g, text);
    blip(130, 0.25, "sawtooth");
    if (g.hp <= 0) {
      g.over = true;
      paused.current = true;
      setDialog(null);
      setCard({
        title: "JOTARO CAIU!",
        sub: "Os Crusaders ainda dependem de você. Retome este capítulo e mude o rumo do combate.",
        btn: "TENTAR NOVAMENTE",
        retry: true,
      });
    }
  }, []);

  useEffect(() => {
    if (stage !== "prologue" || typed >= PROLOGUE.length) return;
    const id = window.setTimeout(() => setTyped((n) => n + 1), 28);
    return () => window.clearTimeout(id);
  }, [stage, typed]);

  const pressAction = () => {
    const g = G.current;
    const s = stageRef.current;
    if (paused.current || g.over) return;
    if (s === "awakening") {
      if (g.cool > 0) return;
      if (markerGood(g)) {
        g.seals += 1;
        g.punchT = 0.4;
        g.cool = 0.72;
        flash(g, `SELO QUEBRADO! ${g.seals}/3`);
        blip(980 + g.seals * 120, 0.16, "triangle");
        if (g.seals >= 3)
          complete(
            "ship",
            "STAR PLATINUM DESPERTOU",
            "Jotaro domina seu Stand. Avdol revela que DIO voltou — e que Holy tem apenas 50 dias. O grupo parte para o mar.",
          );
      } else {
        g.cool = 0.5;
        damage(g, "CONCENTRAÇÃO PERDIDA!");
      }
      return;
    }
    if (g.cool > 0) return;
    g.punchT = 0.32;
    g.cool = s === "dio" ? 0.38 : 0.52;
    if (s === "ship") {
      if (dist(g.px, g.py - 12, g.enemyX, 72) < 82) {
        g.enemyHp -= 1;
        g.shake = 0.2;
        blip(240, 0.1);
        flash(g, `ORA ORA! ${Math.max(0, g.enemyHp)}/6`);
        if (g.enemyHp <= 0)
          complete(
            "mirrors",
            "DARK BLUE MOON DERROTADO",
            "O navio está perdido, mas os Crusaders seguem por Singapura e Calcutá. Em um reflexo, dois punhos direitos observam Polnareff...",
          );
      } else flash(g, "APROCIME-SE PARA ATACAR!");
    } else if (s === "mirrors") {
      if (g.progress < 3) {
        const m = MIRRORS[g.progress]!;
        if (dist(g.px, g.py, m.x, m.y) < 25) {
          g.progress += 1;
          g.shake = 0.3;
          blip(1300, 0.2, "triangle");
          flash(g, g.progress >= 3 ? "HANGED MAN EXPOSTO!" : `REFLEXO DESTRUÍDO! ${g.progress}/3`);
        } else flash(g, "VÁ ATÉ O ESPELHO DOURADO!");
      } else if (dist(g.px, g.py - 10, 88, 72) < 72) {
        g.enemyHp -= 1;
        g.shake = 0.25;
        blip(260, 0.12);
        flash(g, `ORA ORA! ${Math.max(0, g.enemyHp)}/3`);
        if (g.enemyHp <= 0)
          complete(
            "sun",
            "HANGED MAN DERROTADO",
            "Polnareff vinga sua irmã. A jornada atravessa o deserto da Arábia, mas o Sol nasce duas vezes no mesmo dia...",
          );
      } else flash(g, "CHEQUE MAIS PERTO DO INIMIGO!");
    } else if (s === "sun") {
      const rock = ROCKS[g.progress];
      if (rock && dist(g.px, g.py, rock.x, rock.y) < 27) {
        g.progress += 1;
        g.enemyHp -= 1;
        g.heat = Math.max(0, g.heat - 24);
        g.cool = 0.8;
        g.shake = 0.25;
        blip(420, 0.16, "triangle");
        flash(g, `ROCHA CERTEIRA! ${g.progress}/3`);
        if (g.enemyHp <= 0)
          complete(
            "dio",
            "THE SUN DERROTADO",
            "O falso Sol se apaga. Egito, Cairo: após cruzar o mundo, Jotaro finalmente encontra a mansão de DIO.",
          );
      } else flash(g, "ALCANCE A ROCHA DOURADA!");
    } else if (s === "dio") {
      if (dist(g.px, g.py - 10, g.enemyX, 80) < 84) {
        g.enemyHp -= 1;
        g.charge = Math.min(3, g.charge + 0.5);
        g.shake = 0.22;
        blip(220 + Math.random() * 80, 0.08);
        flash(g, `ORA! DIO ${Math.max(0, g.enemyHp)}/12`);
        if (g.enemyHp === 6 && !g.midTalk) {
          g.midTalk = true;
          g.charge = 3;
          openDialog([
            {
              speaker: "DIO",
              text: "THE WORLD! Você ainda não entendeu? O tempo pertence apenas a mim.",
            },
            {
              speaker: "Jotaro",
              text: "Então é o mesmo tipo de Stand... Star Platinum: The World!",
            },
          ]);
        } else if (g.enemyHp <= 0) {
          openDialog(
            [
              { speaker: "DIO", text: "I-Impossível... Eu sou DIO! Eu deveria dominar o mundo!" },
              { speaker: "Jotaro", text: "Você perdeu por um único motivo, DIO. Você me irritou." },
            ],
            "cinema",
          );
        }
      } else flash(g, "DIO ESTÁ FORA DE ALCANCE!");
    }
  };

  const activateWorld = () => {
    const g = G.current;
    if (stageRef.current !== "dio" || paused.current || g.charge < 3) return;
    g.charge = 0;
    g.freeze = 2.8;
    g.stopWarn = 0;
    g.hazards = [];
    flash(g, "STAR PLATINUM: THE WORLD!");
    blip(90, 0.7, "sawtooth");
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.key] = true;
      if (e.key === " " && !e.repeat) {
        e.preventDefault();
        pressAction();
      }
      if ((e.key === "q" || e.key === "Q") && !e.repeat) activateWorld();
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.key] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  });

  /* loop principal */
  useEffect(() => {
    const c = canvasRef.current?.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    let raf = 0;
    let last = performance.now();
    let lastUi = "";
    const stars = Array.from({ length: 50 }, () => ({
      x: rnd(0, W),
      y: rnd(0, H),
      a: rnd(0.3, 1),
    }));

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = G.current;
      const s = stageRef.current;
      const run = !paused.current;
      let ix = input.current.x;
      let iy = input.current.y;
      const k = keys.current;
      if (k["ArrowLeft"] || k["a"]) ix = -1;
      if (k["ArrowRight"] || k["d"]) ix = 1;
      if (k["ArrowUp"] || k["w"]) iy = -1;
      if (k["ArrowDown"] || k["s"]) iy = 1;
      const mag = Math.hypot(ix, iy);
      const nx = mag > 0.15 ? ix / Math.max(1, mag) : 0;
      const ny = mag > 0.15 ? iy / Math.max(1, mag) : 0;
      if (run || s === "cinema") g.t += dt;
      if (run) {
        g.hurt = Math.max(0, g.hurt - dt);
        g.msgT = Math.max(0, g.msgT - dt);
        g.cool = Math.max(0, g.cool - dt);
        g.punchT = Math.max(0, g.punchT - dt);
      }
      g.shake = Math.max(0, g.shake - dt);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, W, H);
      if (g.shake > 0) c.translate(rnd(-2, 2), rnd(-2, 2));

      if (s === "awakening") {
        px(c, "#10101a", 0, 0, W, H);
        for (let y = 0; y < H; y += 24)
          for (let x = 0; x < W; x += 36) px(c, "#1a1926", x + (y % 48 ? 18 : 0), y, 34, 22);
        px(c, "#07070d", 0, 42, W, 8);
        for (let x = 12; x < W; x += 18) px(c, "#555563", x, 0, 4, 112);
        for (let i = 0; i < 3; i++) {
          const x = 48 + i * 40;
          px(c, i < g.seals ? "#28202e" : "#c29b42", x - 10, 64, 20, 24);
          px(c, i < g.seals ? "#0c0b10" : "#f1d071", x - 6, 68, 12, 16);
          if (i < g.seals) {
            px(c, "#09090d", x - 9, 65, 18, 3);
            px(c, "#09090d", x - 2, 70, 3, 18);
          }
        }
        drawStarPlatinum(c, 88, 224, g.t, g.punchT > 0);
        drawJotaro(c, 88, 232, g.t, g.hurt > 0);
        const marker = (Math.sin(g.t * 1.6) + 1) / 2;
        px(c, "#050508", 18, 14, 140, 15);
        px(c, "#2a1c38", 20, 17, 136, 8);
        px(c, "#d8b654", 20 + 136 * 0.27, 17, 136 * 0.46, 8);
        px(c, "#f5f1de", 20 + 136 * marker - 1, 12, 3, 17);
        c.fillStyle = "#e9d897";
        c.font = "7px monospace";
        c.fillText("SINCRONIA DO STAND", 48, 40);
        if (g.punchT > 0) {
          c.fillStyle = "#e8d26d";
          c.font = "bold 13px monospace";
          c.fillText("ORA!", 119, 190);
        }
      }

      if (s === "ship") {
        if (run) {
          g.px = clamp(g.px + nx * 84 * dt, 13, 163);
          g.py = clamp(g.py + ny * 84 * dt, 108, 252);
          g.enemyX = 88 + Math.sin(g.t * 0.9) * 49;
          g.attackT -= dt;
          if (g.attackT <= 0) {
            if (Math.random() < 0.58) {
              g.zones.push({
                x: clamp(g.px + rnd(-14, 14), 12, 154),
                y: 104,
                w: 14,
                h: 160,
                t: 0,
                warn: 0.9,
                hit: false,
                kind: "water",
              });
            } else {
              const a = Math.atan2(g.py - 12 - 70, g.px - g.enemyX);
              g.hazards.push({
                x: g.enemyX,
                y: 70,
                vx: Math.cos(a) * 82,
                vy: Math.sin(a) * 82,
                life: 4,
                kind: "water",
              });
            }
            g.attackT = rnd(0.85, 1.35);
          }
        }
        px(c, "#071c2b", 0, 0, W, H);
        for (let y = 0; y < H; y += 9)
          for (let x = -10; x < W; x += 26)
            px(c, y % 18 ? "#0d3447" : "#105066", x + Math.sin(g.t * 2 + y) * 7, y, 15, 2);
        px(c, "#352b27", 7, 102, 162, 164);
        for (let y = 108; y < 266; y += 12) {
          px(c, "#574339", 8, y, 160, 9);
          px(c, "#251d1b", 8, y + 9, 160, 2);
        }
        px(c, "#b59755", 6, 102, 4, 164);
        px(c, "#b59755", 166, 102, 4, 164);
        px(c, "#18151a", 84, 30, 5, 72);
        px(c, "#7f704e", 85, 32, 2, 70);
        drawDarkBlueMoon(c, g.enemyX, 92, g.t);
        if (g.punchT > 0) drawStarPlatinum(c, g.px, g.py - 2, g.t, true);
        drawJotaro(c, g.px, g.py, g.t, g.hurt > 0);
      }

      if (s === "mirrors") {
        if (run) {
          g.px = clamp(g.px + nx * 86 * dt, 13, 163);
          g.py = clamp(g.py + ny * 86 * dt, 96, 253);
          g.attackT -= dt;
          if (g.attackT <= 0) {
            const origin = g.progress < 3 ? MIRRORS[g.progress]! : { x: 88, y: 68 };
            const a = Math.atan2(g.py - 10 - origin.y, g.px - origin.x);
            for (let i = -1; i <= 1; i++) {
              g.hazards.push({
                x: origin.x,
                y: origin.y,
                vx: Math.cos(a + i * 0.18) * 92,
                vy: Math.sin(a + i * 0.18) * 92,
                life: 3.5,
                kind: "knife",
              });
            }
            g.attackT = g.progress < 3 ? 1.5 : 1.0;
          }
        }
        px(c, "#15101d", 0, 0, W, H);
        for (let y = 92; y < H; y += 16)
          for (let x = 0; x < W; x += 16) px(c, (x + y) % 32 ? "#241b2e" : "#2b2134", x, y, 15, 15);
        px(c, "#392c42", 0, 40, W, 52);
        for (let x = 8; x < W; x += 28) {
          px(c, "#17121e", x, 44, 20, 38);
          px(c, "#675474", x + 2, 46, 16, 2);
        }
        MIRRORS.forEach((m, i) => {
          const broken = i < g.progress;
          const active = i === g.progress;
          px(c, "#0b0910", m.x - 10, m.y - 15, 20, 27);
          px(
            c,
            broken ? "#29232d" : active && Math.floor(g.t * 7) % 2 ? "#f2ce68" : "#9b814a",
            m.x - 9,
            m.y - 14,
            18,
            25,
          );
          px(c, broken ? "#141119" : "#7888a0", m.x - 6, m.y - 11, 12, 18);
          if (broken) {
            px(c, "#050508", m.x - 6, m.y - 8, 12, 2);
            px(c, "#050508", m.x - 1, m.y - 11, 2, 18);
          }
          if (active) {
            c.strokeStyle = "#ffe594";
            c.strokeRect(m.x - 13, m.y - 18, 26, 33);
          }
        });
        drawHangedMan(c, 88, 87, g.t);
        if (g.progress >= 3) {
          c.fillStyle = "#f2d271";
          c.font = "bold 7px monospace";
          c.fillText("SEM REFLEXOS!", 59, 104);
        }
        if (g.punchT > 0) drawStarPlatinum(c, g.px, g.py - 2, g.t, true);
        drawJotaro(c, g.px, g.py, g.t, g.hurt > 0);
      }

      if (s === "sun") {
        if (run) {
          g.px = clamp(g.px + nx * 84 * dt, 12, 164);
          g.py = clamp(g.py + ny * 84 * dt, 104, 254);
          const shaded = ROCKS.some((r) => dist(g.px, g.py, r.x, r.y) < 24);
          g.heat = clamp(g.heat + (shaded ? -25 : 8.5) * dt, 0, 100);
          if (g.heat >= 100) {
            damage(g, "CALOR INSUPORTÁVEL!");
            g.heat = 55;
          }
          g.attackT -= dt;
          if (g.attackT <= 0) {
            g.zones.push({
              x: clamp(g.px + rnd(-24, 24), 14, 150),
              y: clamp(g.py + rnd(-20, 20), 116, 244),
              w: 26,
              h: 20,
              t: 0,
              warn: 1.05,
              hit: false,
              kind: "sun",
            });
            g.attackT = rnd(1.2, 1.7);
          }
        }
        const sky = c.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#c45a34");
        sky.addColorStop(0.45, "#e5a14f");
        sky.addColorStop(1, "#72502c");
        c.fillStyle = sky;
        c.fillRect(0, 0, W, H);
        c.fillStyle = "rgba(255,238,153,0.75)";
        c.beginPath();
        c.arc(88, 55, 28 + Math.sin(g.t * 4) * 2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#fff4bd";
        c.beginPath();
        c.arc(88, 55, 18, 0, Math.PI * 2);
        c.fill();
        for (let y = 90; y < H; y += 15) px(c, y % 30 ? "#aa7540" : "#976337", 0, y, W, 2);
        ROCKS.forEach((r, i) => {
          c.fillStyle = "rgba(28,20,34,0.38)";
          c.beginPath();
          c.ellipse(r.x + 6, r.y + 8, 25, 12, 0, 0, Math.PI * 2);
          c.fill();
          const active = i === g.progress;
          px(c, active ? "#d6ae52" : "#59483b", r.x - 11, r.y - 7, 22, 13);
          px(c, active ? "#f1d476" : "#79624a", r.x - 7, r.y - 12, 14, 7);
          if (active) {
            c.strokeStyle = "#fff0a0";
            c.strokeRect(r.x - 15, r.y - 16, 30, 27);
          }
        });
        if (g.punchT > 0) drawStarPlatinum(c, g.px, g.py - 2, g.t, true);
        drawJotaro(c, g.px, g.py, g.t, g.hurt > 0);
        px(c, "#1a1014", 24, 10, 128, 12);
        px(c, "#3b2530", 26, 13, 124, 6);
        px(c, g.heat > 75 ? "#ffddd0" : "#e4512e", 26, 13, (124 * g.heat) / 100, 6);
        c.fillStyle = "#281018";
        c.font = "bold 7px monospace";
        c.fillText(`CALOR ${Math.round(g.heat)}%`, 65, 31);
      }

      if (s === "dio") {
        if (run) {
          const canMove = g.stopWarn <= 0;
          if (canMove) {
            g.px = clamp(g.px + nx * 88 * dt, 14, 162);
            g.py = clamp(g.py + ny * 88 * dt, 104, 253);
          }
          if (g.freeze > 0) {
            g.freeze -= dt;
          } else {
            g.enemyX = 88 + Math.sin(g.t * (g.enemyHp <= 6 ? 1.4 : 0.9)) * 52;
            g.attackT -= dt;
            if (g.stopWarn > 0) {
              g.stopWarn -= dt;
              if (g.stopWarn <= 0) {
                damage(g, "THE WORLD! O TEMPO PAROU!", 2);
                g.attackT = 1.2;
              }
            } else if (g.attackT <= 0) {
              if (g.enemyHp <= 8 && Math.random() < 0.24) {
                g.stopWarn = 1.25;
                flash(g, "DIO: THE WORLD! USE SEU PODER!");
              } else if (Math.random() < 0.3) {
                g.zones.push({
                  x: clamp(g.px - 14, 8, 136),
                  y: clamp(g.py - 12, 110, 230),
                  w: 30,
                  h: 25,
                  t: 0,
                  warn: 1.0,
                  hit: false,
                  kind: "roller",
                });
              } else {
                const a = Math.atan2(g.py - 12 - 78, g.px - g.enemyX);
                for (let i = -1; i <= 1; i++)
                  g.hazards.push({
                    x: g.enemyX,
                    y: 78,
                    vx: Math.cos(a + i * 0.16) * 104,
                    vy: Math.sin(a + i * 0.16) * 104,
                    life: 3.2,
                    kind: "knife",
                  });
              }
              g.attackT = g.enemyHp <= 6 ? rnd(0.8, 1.15) : rnd(1.05, 1.5);
            }
          }
        }
        px(c, "#0b0812", 0, 0, W, H);
        px(c, "#24182e", 0, 30, W, 62);
        for (let x = 12; x < W; x += 38) {
          px(c, "#080811", x, 38, 24, 44);
          px(c, "#4b3860", x - 2, 36, 28, 3);
        }
        px(c, "#231a2a", 0, 92, W, H - 92);
        for (let y = 96; y < H; y += 16)
          for (let x = 0; x < W; x += 24) px(c, (x + y) % 48 ? "#2b2033" : "#211827", x, y, 22, 14);
        px(c, "#745a30", 72, 92, 32, 4);
        drawDio(c, g.enemyX, 94, g.t, g.stopWarn > 0 || g.freeze > 0);
        if (g.punchT > 0) drawStarPlatinum(c, g.px, g.py - 2, g.t, true);
        drawJotaro(c, g.px, g.py, g.t, g.hurt > 0);
        px(c, "#0b0710", 35, 10, 106, 10);
        px(c, "#4b1e27", 37, 13, 102, 5);
        px(c, "#d4aa42", 37, 13, (102 * Math.max(0, g.enemyHp)) / 12, 5);
        c.fillStyle = "#eddaa0";
        c.font = "7px monospace";
        c.fillText("DIO · THE WORLD", 55, 29);
        px(c, "#0b0710", 48, 242, 80, 8);
        for (let i = 0; i < 3; i++)
          px(c, i < Math.floor(g.charge + 0.01) ? "#f0cf68" : "#392942", 50 + i * 26, 244, 22, 4);
        if (g.freeze > 0) {
          c.fillStyle = "rgba(100,55,150,0.2)";
          c.fillRect(0, 0, W, H);
          c.fillStyle = "#f5df8a";
          c.font = "bold 13px monospace";
          c.fillText("時間停止", 58, 130);
          c.font = "bold 10px monospace";
          c.fillText(g.freeze.toFixed(1), 82, 145);
        } else if (g.stopWarn > 0) {
          c.fillStyle = `rgba(205,174,75,${0.12 + Math.sin(g.t * 25) * 0.08})`;
          c.fillRect(0, 0, W, H);
          c.fillStyle = "#fff0a0";
          c.font = "bold 13px monospace";
          c.fillText("THE WORLD!", 48, 135);
        }
      }

      /* atualização e desenho dos perigos compartilhados */
      if (["ship", "mirrors", "dio"].includes(s)) {
        if (run && g.freeze <= 0 && g.stopWarn <= 0) {
          for (const h of g.hazards) {
            h.x += h.vx * dt;
            h.y += h.vy * dt;
            h.life -= dt;
            if (dist(h.x, h.y, g.px, g.py - 11) < 8) {
              h.life = 0;
              damage(g, h.kind === "knife" ? "FACA DE DIO!" : "CORRENTEZA!");
            }
          }
          g.hazards = g.hazards.filter(
            (h) => h.life > 0 && h.x > -15 && h.x < W + 15 && h.y > -15 && h.y < H + 15,
          );
        }
        for (const h of g.hazards) {
          c.save();
          c.translate(h.x, h.y);
          c.rotate(Math.atan2(h.vy, h.vx));
          if (h.kind === "knife") {
            px(c, "#d9dce4", -5, -1, 9, 2);
            px(c, "#5b4938", -7, -2, 3, 4);
          } else {
            px(c, "#4fc3d8", -4, -3, 8, 6);
            px(c, "#c2f4ef", 0, -2, 3, 2);
          }
          c.restore();
        }
      }
      if (["ship", "sun", "dio"].includes(s)) {
        if (run && g.freeze <= 0 && g.stopWarn <= 0) {
          for (const z of g.zones) {
            z.t += dt;
            if (!z.hit && z.t >= z.warn) {
              z.hit = true;
              if (
                g.px > z.x - 4 &&
                g.px < z.x + z.w + 4 &&
                g.py - 8 > z.y - 4 &&
                g.py - 8 < z.y + z.h + 4
              ) {
                damage(
                  g,
                  z.kind === "roller"
                    ? "ROAD ROLLER!"
                    : z.kind === "sun"
                      ? "CHAMA SOLAR!"
                      : "JATO D'ÁGUA!",
                );
              }
            }
          }
          g.zones = g.zones.filter((z) => z.t < z.warn + 0.38);
        }
        for (const z of g.zones) {
          const active = z.t >= z.warn;
          c.fillStyle = active
            ? "rgba(255,245,210,0.9)"
            : `rgba(255,65,50,${0.22 + Math.sin(z.t * 25) * 0.15})`;
          c.fillRect(z.x, z.y, z.w, z.h);
          if (active && z.kind === "roller") {
            px(c, "#b8a24d", z.x, z.y, z.w, z.h);
            px(c, "#55451f", z.x + 4, z.y + 4, z.w - 8, z.h - 8);
          }
        }
      }

      if (s === "cinema") {
        const t = g.t;
        const dawn = clamp((t - 4) / 3, 0, 1);
        px(c, "#090711", 0, 0, W, H);
        const bg = c.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(
          0,
          dawn > 0
            ? `rgb(${Math.round(20 + dawn * 160)},${Math.round(15 + dawn * 90)},${Math.round(45 + dawn * 55)})`
            : "#100b22",
        );
        bg.addColorStop(1, "#3b202d");
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        for (const st of stars) {
          c.globalAlpha = (1 - dawn) * st.a;
          px(c, "#efe4bc", st.x, st.y, 1, 1);
        }
        c.globalAlpha = 1;
        px(c, "#17101d", 0, 210, W, 62);
        for (let x = 0; x < W; x += 24) {
          px(c, "#241827", x, 170 + (x % 48 ? 15 : 0), 20, 45);
          px(c, "#0b0810", x + 5, 182, 5, 8);
        }
        if (t < 4.4) {
          drawJotaro(c, 42, 224, t);
          drawStarPlatinum(c, 49, 217, t, t > 1);
          if (t < 3.8) drawDio(c, 132, 220, t, t < 1);
          if (t > 1 && t < 3.8) {
            c.fillStyle = "#f0d36c";
            c.font = "bold 12px monospace";
            c.fillText("ORA ORA ORA!", 45 + Math.sin(t * 20) * 3, 145);
            for (let i = 0; i < 5; i++)
              px(c, "#e7d7f0", 86 + i * 8 + Math.sin(t * 17 + i) * 4, 190 + (i % 2) * 10, 10, 3);
          }
          if (t >= 3.8) {
            c.fillStyle = "rgba(255,235,170,0.85)";
            c.fillRect(0, 0, W, H);
          }
        } else {
          c.fillStyle = `rgba(255,205,100,${dawn * 0.7})`;
          c.beginPath();
          c.arc(130, 190 - dawn * 95, 24, 0, Math.PI * 2);
          c.fill();
          drawJotaro(c, 45, 224, t);
          c.fillStyle = "#f5dfa0";
          c.font = "bold 11px monospace";
          c.fillText("O SOL NASCEU", 47, 50);
        }
        if (t > 8) {
          stageRef.current = "ending";
          setStageState("ending");
          paused.current = true;
        }
      }

      if (s === "prologue" || s === "ending" || s === "done") {
        px(c, "#090611", 0, 0, W, H);
        for (const st of stars) {
          c.fillStyle = `rgba(255,235,180,${st.a})`;
          c.fillRect(st.x, st.y, 1, 1);
        }
        c.fillStyle = "rgba(105,55,140,0.18)";
        c.beginPath();
        c.arc(88, 140, 70 + Math.sin(g.t) * 3, 0, Math.PI * 2);
        c.fill();
      }

      if (g.msgT > 0 && g.msg) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.font = "bold 7px monospace";
        const width = Math.min(W - 8, c.measureText(g.msg).width + 10);
        px(c, "rgba(0,0,0,0.82)", (W - width) / 2, 154, width, 14);
        c.fillStyle = "#f4db82";
        c.fillText(g.msg, (W - width) / 2 + 5, 164, width - 10);
      }

      const activeMirror = s === "mirrors" && g.progress < 3 ? MIRRORS[g.progress] : undefined;
      const activeRock = s === "sun" && g.progress < 3 ? ROCKS[g.progress] : undefined;
      const near = Boolean(
        (activeMirror && dist(g.px, g.py, activeMirror.x, activeMirror.y) < 25) ||
        (activeRock && dist(g.px, g.py, activeRock.x, activeRock.y) < 27),
      );
      const next: UI = {
        hp: g.hp,
        maxHp: g.maxHp,
        enemyHp: Math.max(0, g.enemyHp),
        enemyMax: g.enemyMax,
        seals: g.seals,
        progress: g.progress,
        heat: g.heat,
        charge: g.charge,
        near,
        markerGood: s === "awakening" && markerGood(g),
        stopWarn: g.stopWarn > 0,
      };
      const key = JSON.stringify(next);
      if (key !== lastUi) {
        lastUi = key;
        setUi(next);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [damage]);

  const onStick = (e: React.PointerEvent) => {
    const b = baseRef.current?.getBoundingClientRect();
    if (!b) return;
    const radius = b.width / 2;
    let dx = e.clientX - (b.left + radius);
    let dy = e.clientY - (b.top + radius);
    const d = Math.hypot(dx, dy);
    if (d > radius) {
      dx = (dx / d) * radius;
      dy = (dy / d) * radius;
    }
    input.current = { x: dx / radius, y: dy / radius };
    setKnob({ x: dx, y: dy });
  };
  const endStick = () => {
    input.current = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
  };

  const onCard = () => {
    const current = card;
    if (!current) return;
    blip(760, 0.08, "triangle");
    if (current.retry) {
      setCard(null);
      G.current = fresh(stageRef.current);
      paused.current = false;
      return;
    }
    if (pendingStage.current) {
      goStage(pendingStage.current);
      return;
    }
    setCard(null);
    if (stageRef.current === "dio") {
      openDialog([
        {
          speaker: "DIO",
          text: "Oh? Você está se aproximando de mim? Em vez de fugir, está vindo direto até mim?",
        },
        { speaker: "Jotaro", text: "Não posso te surrar sem chegar mais perto." },
        { speaker: "DIO", text: "Ho ho! Então chegue o quanto quiser." },
      ]);
    } else paused.current = false;
  };

  const advanceDialog = () => {
    if (!dialog) return;
    blip(820, 0.07, "triangle");
    if (dialog.page < dialog.lines.length - 1) {
      setDialog({ ...dialog, page: dialog.page + 1 });
      return;
    }
    const after = dialog.after;
    setDialog(null);
    if (after === "cinema") goStage("cinema");
    else paused.current = false;
  };

  const finishPart = () => {
    try {
      const current = Number(localStorage.getItem("jojo-unlocked") || "1");
      localStorage.setItem("jojo-unlocked", String(Math.max(current, 4)));
      localStorage.setItem("jojo-part3-done", "1");
      localStorage.setItem("jojo-part3-stage", "done");
    } catch {
      /* armazenamento opcional */
    }
    stageRef.current = "done";
    setStageState("done");
    blip(1400, 0.45, "triangle");
  };

  const playing = ["awakening", "ship", "mirrors", "sun", "dio"].includes(stage);
  const actionLabel =
    stage === "awakening" ? "STAR PLATINUM" : stage === "sun" ? "ARREMESSAR" : "ORA ORA";
  const objective =
    stage === "awakening"
      ? `Dominar o Star Platinum (${ui.seals}/3)`
      : stage === "ship"
        ? `Dark Blue Moon · ${ui.enemyHp}/6`
        : stage === "mirrors"
          ? ui.progress < 3
            ? `Destruir os reflexos (${ui.progress}/3)`
            : `Hanged Man · ${ui.enemyHp}/3`
          : stage === "sun"
            ? `Atacar o falso Sol (${ui.progress}/3)`
            : stage === "dio"
              ? `Derrotar DIO · ${ui.enemyHp}/12`
              : "Stardust Crusaders";
  const actionGlow =
    ui.near ||
    ui.markerGood ||
    stage === "ship" ||
    stage === "dio" ||
    (stage === "mirrors" && ui.progress >= 3);
  const chapterName =
    saved === "awakening"
      ? "Tóquio"
      : saved === "ship"
        ? "Dark Blue Moon"
        : saved === "mirrors"
          ? "Hanged Man"
          : saved === "sun"
            ? "Deserto da Arábia"
            : saved === "dio"
              ? "Cairo · DIO"
              : "";

  return (
    <section className="pb-game jojo-fade-in relative z-20 flex h-[100dvh] flex-col items-center">
      <header className="pb-hud">
        <button className="pb-icon" onClick={onExit} aria-label="Voltar às partes">
          ✕
        </button>
        <div className="pb-objective">
          <span className="pb-part">PARTE 3 · STARDUST CRUSADERS</span>
          <span>◆ {objective}</span>
          {playing && (
            <span className="bt-hp" aria-label={`Vida ${ui.hp} de ${ui.maxHp}`}>
              {Array.from({ length: ui.maxHp }, (_, i) => (i < ui.hp ? "♥" : "♡")).join(" ")}
            </span>
          )}
        </div>
        <span className="pb-icon bt-spacer" aria-hidden="true" />
      </header>

      <div className="pb-stage">
        <canvas ref={canvasRef} width={W} height={H} className="pb-canvas" />
        <img
          src={dioPortrait}
          alt="Retrato de DIO"
          width={768}
          height={1024}
          className={`pb-dio-portrait ${dialog?.lines[dialog.page]?.speaker === "DIO" ? "pb-dio-portrait-visible" : ""}`}
          aria-hidden={dialog?.lines[dialog.page]?.speaker !== "DIO"}
        />

        {stage === "prologue" && (
          <div className="pb-solved sc-prologue">
            <p className="pb-part">PARTE 3 · PRÓLOGO</p>
            <h2 className="pb-solved-title sc-title">STARDUST CRUSADERS</h2>
            <p className="sc-route">TÓQUIO → HONG KONG → SINGAPURA → CALCUTÁ → CAIRO</p>
            <p className="bt-prologue-text">
              {PROLOGUE.slice(0, typed)}
              <span className="bt-caret">▌</span>
            </p>
            <button
              className="jojo-btn jojo-btn-primary"
              onClick={() =>
                typed < PROLOGUE.length ? setTyped(PROLOGUE.length) : goStage("awakening")
              }
            >
              {typed < PROLOGUE.length ? "PULAR" : "COMEÇAR JORNADA"}
            </button>
            {saved && (
              <button className="sc-resume" onClick={() => goStage(saved)}>
                Continuar checkpoint: {chapterName}
              </button>
            )}
          </div>
        )}

        {card && (
          <div className="pb-solved jojo-fade-in">
            <p className="pb-solved-title bt-card-title">{card.title}</p>
            <p className="pb-solved-sub">{card.sub}</p>
            <button className="jojo-btn jojo-btn-primary" onClick={onCard}>
              {card.btn}
            </button>
          </div>
        )}

        {dialog && (
          <button
            className={`pb-dialog ${dialog.lines[dialog.page]?.speaker === "DIO" ? "pb-dialog-dio" : ""}`}
            onClick={advanceDialog}
          >
            <span className="pb-dialog-name">{dialog.lines[dialog.page]?.speaker}</span>
            <span className="pb-dialog-text">{dialog.lines[dialog.page]?.text}</span>
            <span className="pb-dialog-next">▼</span>
          </button>
        )}

        {stage === "ending" && (
          <button
            className="pb-dialog"
            onClick={() => (endPage === 0 ? setEndPage(1) : finishPart())}
          >
            <span className="pb-dialog-name">Narrador</span>
            <span className="pb-dialog-text">
              {endPage === 0
                ? "Com a primeira luz do amanhecer, o corpo de DIO se desfez em cinzas. A noite de cem anos da família Joestar finalmente terminou."
                : "Holy estava salva. Os Crusaders seguiram caminhos diferentes, levando consigo a memória dos companheiros e das estrelas que guiaram sua jornada."}
            </span>
            <span className="pb-dialog-next">▼</span>
          </button>
        )}

        {stage === "done" && (
          <div className="pb-solved jojo-fade-in">
            <p className="pb-solved-title">PARTE 3 CONCLUÍDA</p>
            <div className="bt-lock" aria-hidden="true">
              <span className="bt-lock-half bt-lock-l">🔒</span>
              <span className="bt-lock-half bt-lock-r">🔒</span>
              <span className="bt-lock-burst">スター!</span>
            </div>
            <p className="pb-solved-sub">
              Progresso salvo.
              <br />
              PARTE 4: Diamond is Unbreakable desbloqueada!
            </p>
            <p className="pb-tbc">TO BE CONTINUED ⟶</p>
            <button className="jojo-btn" onClick={onExit}>
              VOLTAR ÀS PARTES
            </button>
          </div>
        )}
      </div>

      <div
        className="pb-controls sc-controls"
        style={{ visibility: playing ? "visible" : "hidden" }}
      >
        <div
          ref={baseRef}
          className="pb-stick"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            onStick(e);
          }}
          onPointerMove={(e) => e.buttons && onStick(e)}
          onPointerUp={endStick}
          onPointerCancel={endStick}
        >
          <div className="pb-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
        </div>
        {stage === "dio" && (
          <button
            className={`sc-world ${ui.charge >= 3 ? "sc-world-ready" : ""}`}
            disabled={ui.charge < 3}
            onClick={activateWorld}
          >
            THE WORLD<small>{ui.charge >= 3 ? "PRONTO" : `${Math.floor(ui.charge)}/3`}</small>
          </button>
        )}
        <button
          className={`pb-interact ${actionGlow ? "pb-interact-on" : ""}`}
          onPointerDown={(e) => {
            e.preventDefault();
            pressAction();
          }}
        >
          {actionLabel}
          <small>
            {stage === "awakening"
              ? "no ritmo dourado"
              : stage === "sun"
                ? "perto da rocha"
                : "Star Platinum"}
          </small>
        </button>
      </div>
    </section>
  );
}
