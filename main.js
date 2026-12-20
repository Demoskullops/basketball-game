// 1)
const canvas = document.getElementById("oyun");
const ctx = canvas.getContext("2d");

// 2) Scale: game world is measured in meters, M = pixels per meter
let M, ZEMIN_Y;
function boyutla() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  M = Math.min(canvas.width / 11, canvas.height / 5);
  ZEMIN_Y = canvas.height - 0.5 * M;
}
boyutla();
window.addEventListener("resize", boyutla);
function ekranX(x) { return x * M; }
function ekranY(y) { return ZEMIN_Y - y * M; }

// 3) Scene
function zeminCiz() {
  ctx.beginPath();
  ctx.moveTo(0, ZEMIN_Y); ctx.lineTo(canvas.width, ZEMIN_Y);
  ctx.stroke();
}

// 4) Stick figure pose
let atisZamani = -9999;   // time of the last shot (milliseconds)

// Draws the arm in two segments: shoulder -> elbow -> hand
const KOL = 0.4;   // length of upper arm and forearm (meters)
function kolCiz(omuzX, omuzY, elX, elY) {
  const dx = elX - omuzX, dy = elY - omuzY;
  let d = Math.hypot(dx, dy);           // distance between shoulder and hand
  const ux = dx / d, uy = dy / d;       // unit direction from shoulder to hand
  if (d > 2 * KOL) d = 2 * KOL;         // if the arm can't reach, keep it straight
  const ileri = d / 2;                                // elbow is halfway along...
  const yana = Math.sqrt(KOL * KOL - ileri * ileri);  // ...and this far to the side (Pythagoras)
  const dirsekX = omuzX + ux * ileri + uy * yana;
  const dirsekY = omuzY + uy * ileri - ux * yana;
  const sonX = omuzX + ux * d, sonY = omuzY + uy * d;
  ctx.moveTo(ekranX(omuzX), ekranY(omuzY));
  ctx.lineTo(ekranX(dirsekX), ekranY(dirsekY));
  ctx.lineTo(ekranX(sonX), ekranY(sonY));
}

function adamCiz(x) {
  // --- a) Compute the pose ---
  let comelme = 0;                  // how many meters the body crouches
  let elX = x + 0.15, elY = 0.9;    // default: arm hanging down
  const gecen = (performance.now() - atisZamani) / 1000;  // seconds since the shot

  if (baslangic) {
    // while aiming: the harder you pull, the deeper the crouch (max 0.25 m)
    const h = atisHizi();
    comelme = Math.min(0.25, Math.hypot(h.vx, h.vy) / 40);
  }
  if (elde) {
    elX = topum.x; elY = topum.y - topum.r;   // hand under the ball
  } else if (gecen < 0.4) {
    elX = x + 0.45; elY = 2.2;                // follow-through: arm forward and up
  }

  // --- b) Jump: goes up and comes down within 0.5 s after the shot ---
  let zipla = 0;
  if (gecen < 0.5) zipla = Math.sin(Math.PI * gecen / 0.5) * 0.2;
  ctx.save();
  ctx.translate(0, -zipla * M);   // shift the whole figure up by the jump height

  // --- c) Draw ---
  const ayak = ekranY(0);
  const bel = ekranY(0.9 - comelme), omuz = ekranY(1.5 - comelme);
  const dizY = ekranY(0.45 - comelme / 2);
  ctx.beginPath();
  // legs: foot -> knee -> hip -> knee -> foot
  ctx.moveTo(ekranX(x - 0.2), ayak);
  ctx.lineTo(ekranX(x - 0.1 + comelme), dizY);
  ctx.lineTo(ekranX(x), bel);
  ctx.lineTo(ekranX(x + 0.1 + comelme), dizY);
  ctx.lineTo(ekranX(x + 0.2), ayak);
  // body and arm
  ctx.moveTo(ekranX(x), bel); ctx.lineTo(ekranX(x), omuz);
  kolCiz(x, 1.5 - comelme, elX, elY);
  ctx.stroke();
  // head
  ctx.beginPath();
  ctx.arc(ekranX(x), ekranY(1.7 - comelme), 0.18 * M, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();   // undo the jump shift
}

// 5) Hoop
function potaCiz() {
  // --- Base and pole (behind the backboard) ---
  const direkX = 10.1;
  ctx.fillStyle = "#333";
  ctx.fillRect(ekranX(direkX - 0.3), ekranY(0.12), 0.6 * M, 0.12 * M);   // base on the ground
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ekranX(direkX), ekranY(0.12)); ctx.lineTo(ekranX(direkX), ekranY(3.75));
  ctx.stroke();

  // --- Arms from the pole to the backboard ---
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ekranX(direkX), ekranY(3.75)); ctx.lineTo(ekranX(9.46), ekranY(3.75));  // top arm
  ctx.moveTo(ekranX(direkX), ekranY(3.2));  ctx.lineTo(ekranX(9.46), ekranY(3.55));  // diagonal brace
  ctx.stroke();

  // --- Backboard: thin filled rectangle ---
  ctx.lineWidth = 2;
  ctx.fillRect(ekranX(9.4), ekranY(3.95), 0.06 * M, 1.05 * M);

  // --- Bracket connecting the rim to the backboard ---
  ctx.beginPath();
  ctx.moveTo(ekranX(9.4), ekranY(3.12)); ctx.lineTo(ekranX(9.33), ekranY(3.05));
  ctx.lineTo(ekranX(9.4), ekranY(3.05));
  ctx.stroke();

  // --- Rim: a flat ellipse seen from the side ---
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(ekranX(9.125), ekranY(3.05), 0.225 * M, 0.045 * M, 0, 0, Math.PI * 2);
  ctx.stroke();

  // --- Net ---
  fileCiz();
  ctx.lineWidth = 2;
}

function fileCiz() {
  const ustSol = 8.9, ustSag = 9.35;   // the two ends of the rim
  const altSol = 9.0 + filem.x, altSag = 9.25 + filem.x;   // bottom edge shifts by filem.x
  const ustY = 3.05, altY = 2.6 + filem.y;                  // and stretches by filem.y
  const N = 6;                          // number of net segments
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const ustX = ustSol + (ustSag - ustSol) * t;
    // each string goes to the point one left and one right below it, forming the crosses
    for (const k of [i - 1, i + 1]) {
      if (k < 0 || k > N) continue;
      const altX = altSol + (altSag - altSol) * (k / N);
      ctx.moveTo(ekranX(ustX), ekranY(ustY));
      ctx.lineTo(ekranX(altX), ekranY(altY));
    }
  }
  // bottom edge
  ctx.moveTo(ekranX(altSol), ekranY(altY)); ctx.lineTo(ekranX(altSag), ekranY(altY));
  ctx.stroke();
}

// 6) Ball
const topum = { x: 0, y: 0, vx: 0, vy: 0, r: 0.12, aci: 0 };
const YERCEKIMI = 9.8;
const SEKME = 0.7;

// Selectable balls: body color, seam color and seam pattern
const TOPLAR = [
  { ad: "KLASİK", renk: "#e8772e", dikis: "#222",    desen: "ss" },
  { ad: "GECE",   renk: "#2b2b2b", dikis: "#f2c81b", desen: "cizgili" },
  { ad: "PEMBE",  renk: "#d9707f", dikis: "#2b2b2b", desen: "cizgili" }
];
let secilenTop = 0;   // index in the TOPLAR list

// Draws a ball at screen point (x, y) with radius r, rotated by aci.
// Used both in the game and on the ball selection screen.
function topResmi(x, y, r, aci, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aci);
  // body
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = t.renk;
  ctx.fill();
  ctx.strokeStyle = "#333";
  ctx.stroke();
  // seams
  ctx.strokeStyle = t.dikis;
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.beginPath();
  if (t.desen === "ss") {
    // two eye-shaped curves in the middle, two curves along the edge at top and bottom
    ctx.moveTo(-0.98 * r, -0.15 * r);
    ctx.quadraticCurveTo(0, -0.75 * r, 0.98 * r, -0.15 * r);
    ctx.moveTo(-0.98 * r, 0.15 * r);
    ctx.quadraticCurveTo(0, 0.75 * r, 0.98 * r, 0.15 * r);
    ctx.moveTo(-0.75 * r, -0.66 * r);
    ctx.quadraticCurveTo(0, -1.1 * r, 0.75 * r, -0.66 * r);
    ctx.moveTo(-0.75 * r, 0.66 * r);
    ctx.quadraticCurveTo(0, 1.1 * r, 0.75 * r, 0.66 * r);
  } else {
    // classic pattern: horizontal line, vertical curve on the left, S-curves at top and bottom
    ctx.moveTo(-r, 0); ctx.lineTo(r, 0);
    ctx.moveTo(-0.1 * r, -0.99 * r);
    ctx.quadraticCurveTo(-1.15 * r, 0, -0.21 * r, 0.98 * r);
    ctx.moveTo(-0.85 * r, -0.53 * r);
    ctx.bezierCurveTo(-0.6 * r, -0.1 * r, 0.2 * r, -0.3 * r, 0.72 * r, -0.69 * r);
    ctx.moveTo(-0.85 * r, 0.53 * r);
    ctx.bezierCurveTo(-0.6 * r, 0.1 * r, 0.2 * r, 0.3 * r, 0.72 * r, 0.69 * r);
  }
  ctx.stroke();
  if (t.desen === "ss") {
    ctx.fillStyle = "#111";
    ctx.font = "bold " + (0.7 * r) + "px Georgia, 'Times New Roman', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SS", 0, 0);
  }
  ctx.restore();
}

function topCiz() {
  topResmi(ekranX(topum.x), ekranY(topum.y), topum.r * M, topum.aci, TOPLAR[secilenTop]);
}


// 7) Modes, timer, high score
const BASLANGIC_SURE = 30;
const BONUS = 5;
let mod = null;              // null = menu, "zaman" (time attack) or "serbest" (free play)
let baslamaZamani = 0;
let ekSure = 0;
let bitti = false;
let skor = 0;
let sayildi = false;
let mesajZamani = -9999;
let rekor = Number(localStorage.getItem("rekor")) || 0;

// Buttons: x, y, width, height (pixels), recalculated every frame for the screen size
function butonlar() {
  const g = 3 * M, y = 0.6 * M, h = 0.6 * M;
  return [
    { mod: "zaman",   yazi: "ZAMANA KARŞI", x: canvas.width / 2 - g - 0.2 * M, y, g, h },
    { mod: "serbest", yazi: "SERBEST ATIŞ", x: canvas.width / 2 + 0.2 * M,     y, g, h }
  ];
}

function menuCiz() {
  ctx.fillStyle = "#333";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const b of butonlar()) {
    ctx.strokeRect(b.x, b.y, b.g, b.h);
    ctx.font = (0.25 * M) + "px monospace";
    ctx.fillText(b.yazi, b.x + b.g / 2, b.y + b.h / 2);
  }
  ctx.font = (0.18 * M) + "px monospace";
  const b = butonlar();
  ctx.fillText("Her basket +5 sn", b[0].x + b[0].g / 2, b[0].y + b[0].h + 0.25 * M);
  ctx.fillText("Rekor: " + rekor, b[0].x + b[0].g / 2, b[0].y + b[0].h + 0.5 * M);
  ctx.fillText("Süre yok", b[1].x + b[1].g / 2, b[1].y + b[1].h + 0.25 * M);
  ctx.textBaseline = "alphabetic";
}

// Ball selection screen: opens after a mode is chosen
let bekleyenMod = null;   // the chosen mode waits here; the game starts when a ball is picked

function topButonlari() {
  const g = 2 * M, h = 1.5 * M, ara = 0.3 * M, y = 0.6 * M;
  const solX = canvas.width / 2 - (3 * g + 2 * ara) / 2;
  return TOPLAR.map((t, i) => ({ sira: i, x: solX + i * (g + ara), y, g, h }));
}

function topMenuCiz() {
  ctx.fillStyle = "#333";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = (0.22 * M) + "px monospace";
  ctx.fillText("TOPUNU SEÇ", canvas.width / 2, 0.35 * M);
  for (const b of topButonlari()) {
    ctx.strokeStyle = "#333";
    ctx.strokeRect(b.x, b.y, b.g, b.h);
    topResmi(b.x + b.g / 2, b.y + 0.62 * M, 0.42 * M, 0, TOPLAR[b.sira]);
    ctx.fillStyle = "#333";
    ctx.font = (0.2 * M) + "px monospace";
    ctx.fillText(TOPLAR[b.sira].ad, b.x + b.g / 2, b.y + 1.27 * M);
  }
  ctx.textBaseline = "alphabetic";
  ctx.lineWidth = 2;
}

function kalanSure() {
  const gecen = (performance.now() - baslamaZamani) / 1000;
  return Math.max(0, BASLANGIC_SURE + ekSure - gecen);
}

function sureKontrol() {
  if (mod !== "zaman" || bitti) return;
  if (kalanSure() === 0) {
    bitti = true;
    if (skor > rekor) { rekor = skor; localStorage.setItem("rekor", rekor); }
  }
}

function oyunuBaslat(secilen) {
  mod = secilen;
  skor = 0; adamX = 4; ekSure = 0; bitti = false; sayildi = false;
  baslamaZamani = performance.now();
  topuEleVer();
}

// 8) Collisions and scoring
const DIREK_X = 9.5;
const PANYA_X = DIREK_X - 0.1;
const CEMBER_Y = 3.05;
const CEMBER_ON = DIREK_X - 0.6;
const CEMBER_ARKA = DIREK_X - 0.15;

function carpismalar(oncekiY) {
  // backboard
  if (topum.x + topum.r > PANYA_X && topum.y > 2.9 && topum.y < 3.95 && topum.vx > 0) {
    panyaSesi(topum.vx);
    topum.x = PANYA_X - topum.r;
    topum.vx = -topum.vx * 0.6;
  }
  // front and back of the rim
  for (const ux of [CEMBER_ON, CEMBER_ARKA]) {
    const dx = topum.x - ux, dy = topum.y - CEMBER_Y;
    const d = Math.hypot(dx, dy);
    if (d < topum.r && d > 0) {
      const nx = dx / d, ny = dy / d;
      const hiz = topum.vx * nx + topum.vy * ny;
      if (hiz < 0) { cemberSesi(-hiz); topum.vx -= 1.6 * hiz * nx; topum.vy -= 1.6 * hiz * ny; }
      topum.x = ux + nx * topum.r;
      topum.y = CEMBER_Y + ny * topum.r;
    }
  }
  // basket: the ball passed down through the rim
  if (!sayildi && oncekiY >= CEMBER_Y && topum.y < CEMBER_Y &&
      topum.x > CEMBER_ON && topum.x < CEMBER_ARKA) {
    skor++;
    if (mod === "zaman" && !bitti) ekSure += BONUS;  // time bonus
    mesajZamani = performance.now();
    sayildi = true;
  }
}

function skorCiz() {
  ctx.fillStyle = "#333";
  ctx.font = (0.3 * M) + "px monospace";
  ctx.textAlign = "right";
  ctx.fillText(String(skor).padStart(5, "0"), canvas.width - 20, 0.5 * M);
  ctx.textAlign = "left";
  const mesafe = (CEMBER_ON + CEMBER_ARKA) / 2 - adamX;
  ctx.fillText(mesafe.toFixed(1) + " m", 20, 0.5 * M);
  ctx.textAlign = "center";
  if (mod === "zaman") ctx.fillText(Math.ceil(kalanSure()) + " sn", canvas.width / 2, 0.5 * M);
  if (performance.now() - mesajZamani < 1000) {
    ctx.fillText(mod === "zaman" ? "BASKET! +5 sn" : "BASKET!", canvas.width / 2, 1.2 * M);
  }
  if (bitti) {
    ctx.fillText("OYUN BİTTİ  -  REKOR " + rekor, canvas.width / 2, 1.8 * M);
    ctx.font = (0.2 * M) + "px monospace";
    ctx.fillText("Menü için tıkla", canvas.width / 2, 2.2 * M);
  }
}

// 9) Physics
let elde = true;   // is the ball in the player's hand?
function topGuncelle(dt) {
  if (elde) return;
  const ADIM = 8;                         // split each frame into small steps for accuracy
  const h = Math.min(dt, 0.05) / ADIM;
  for (let i = 0; i < ADIM; i++) {
    const oncekiY = topum.y;
    topum.vy -= YERCEKIMI * h;
    topum.x += topum.vx * h;
    topum.y += topum.vy * h;
    topum.aci += topum.vx * h / topum.r;  // rolling rotation
    if (topum.y - topum.r < 0) {          // bounce off the floor
      topum.y = topum.r;
      yerSesi(-topum.vy);
      topum.vy = -topum.vy * SEKME;
      topum.vx *= 0.95;
    }
    carpismalar(oncekiY);
  }
}

// 10) Net movement
// The bottom edge of the net behaves as if attached to a spring.
const filem = { x: 0, y: 0, vx: 0, vy: 0 };   // bottom edge offset (meters) and velocity
const YAY = 150;     // spring stiffness: higher = net snaps back faster
const SONUM = 6;     // damping: higher = swinging stops sooner
let fileIcinde = false;   // was the ball inside the net in the previous frame?

function fileGuncelle(dt) {
  dt = Math.min(dt, 0.05);
  // a) If the ball is inside the net, it drags the net with its velocity
  const icinde = topum.x > 8.9 && topum.x < 9.35 && topum.y < 3.05 && topum.y > 2.55;
  if (icinde && !fileIcinde) fileSesi(Math.hypot(topum.vx, topum.vy));  // ball just entered the net
  fileIcinde = icinde;
  if (icinde) {
    filem.vx += (topum.vx - filem.vx) * 8 * dt;
    filem.vy += (topum.vy - filem.vy) * 8 * dt;
    topum.vx *= 1 - 4 * dt;   // the net slows the ball sideways
  }
  // b) The spring pulls the net back, damping slowly stops the swinging
  filem.vx += (-YAY * filem.x - SONUM * filem.vx) * dt;
  filem.vy += (-YAY * filem.y - SONUM * filem.vy) * dt;
  filem.x += filem.vx * dt;
  filem.y += filem.vy * dt;
}

// 11) Sound
// No audio files: all sounds are generated on the fly with the Web Audio API.
let sesler = null;   // audio engine (AudioContext)

// Browsers only allow audio after the user has clicked something
function sesBaslat() {
  if (!sesler) sesler = new AudioContext();
  if (sesler.state === "suspended") sesler.resume();
}

// Tone: a note that slides from frekans1 to frekans2 and fades out
function ton(frekans1, frekans2, sure, ses, tur) {
  if (!sesler) return;
  const t = sesler.currentTime;
  const osc = sesler.createOscillator();     // wave generator
  const kazanc = sesler.createGain();        // volume knob
  osc.type = tur;                            // "sine", "triangle", "square"
  osc.frequency.setValueAtTime(frekans1, t);
  osc.frequency.exponentialRampToValueAtTime(frekans2, t + sure);
  kazanc.gain.setValueAtTime(ses, t);
  kazanc.gain.exponentialRampToValueAtTime(0.001, t + sure);
  osc.connect(kazanc).connect(sesler.destination);
  osc.start(t);
  osc.stop(t + sure);
}

// Noise: random noise passed through a filter makes a short "shhh"
function hisirti(frekans, sure, ses) {
  if (!sesler) return;
  const t = sesler.currentTime;
  const n = Math.floor(sesler.sampleRate * sure);
  const tampon = sesler.createBuffer(1, n, sesler.sampleRate);
  const veri = tampon.getChannelData(0);
  for (let i = 0; i < n; i++) veri[i] = Math.random() * 2 - 1;
  const kaynak = sesler.createBufferSource();
  kaynak.buffer = tampon;
  const filtre = sesler.createBiquadFilter();
  filtre.type = "bandpass";                  // only let frequencies near this one through
  filtre.frequency.value = frekans;
  const kazanc = sesler.createGain();
  kazanc.gain.setValueAtTime(ses, t);
  kazanc.gain.exponentialRampToValueAtTime(0.001, t + sure);
  kaynak.connect(filtre).connect(kazanc).connect(sesler.destination);
  kaynak.start(t);
}

// hiz: impact speed (m/s). Harder impact = louder sound (max 1).
function guc(hiz) { return Math.min(1, hiz / 8); }

function yerSesi(hiz) {
  if (hiz < 1) return;                                 // too slow, no sound
  ton(140, 50, 0.15, guc(hiz) * 0.8, "sine");          // dull "thud"
  hisirti(800, 0.05, guc(hiz) * 0.3);
}
function cemberSesi(hiz) {
  if (hiz < 0.5) return;
  ton(900, 880, 0.4, guc(hiz) * 0.3, "triangle");      // metal "clang"
  ton(2300, 2250, 0.25, guc(hiz) * 0.15, "sine");
}
function panyaSesi(hiz) {
  if (hiz < 0.5) return;
  ton(220, 120, 0.12, guc(hiz) * 0.6, "triangle");     // wooden "knock"
  hisirti(1500, 0.06, guc(hiz) * 0.4);
}
function fileSesi(hiz) {
  hisirti(3500, 0.1 + 0.03 * hiz, 0.1 + guc(hiz) * 0.4);  // "swish"
}
function ziplamaSesi() {
  ton(180, 320, 0.12, 0.2, "sine");                    // soft "hop"
}

// 12) Shooting
let adamX = 4;
const GUC = 3;
let baslangic = null;   // where the mouse was pressed
let fare = null;        // current mouse position
let donusZamanlayici = null;

function topuEleVer() {
  if (sayildi) adamX = 1 + Math.random() * 5.5;   // after a basket, move to a new spot
  sayildi = false;
  elde = true;
  topum.x = adamX + 0.4; topum.y = 2.1;
  topum.vx = 0; topum.vy = 0; topum.aci = 0;
}

// Pull back and release: the drag distance becomes the launch velocity
function atisHizi() {
  return {
    vx: (baslangic.x - fare.x) / M * GUC,
    vy: (fare.y - baslangic.y) / M * GUC
  };
}

// Touch and mouse position inside the canvas
function konum(e) {
  const kutu = canvas.getBoundingClientRect();
  return { offsetX: e.clientX - kutu.left, offsetY: e.clientY - kutu.top };
}

canvas.addEventListener("pointerdown", ev => {
  ev.preventDefault();
  const e = konum(ev);
  sesBaslat();
  if (mod === null && bekleyenMod !== null) {   // ball selection screen
    for (const b of topButonlari()) {
      if (e.offsetX > b.x && e.offsetX < b.x + b.g && e.offsetY > b.y && e.offsetY < b.y + b.h) {
        secilenTop = b.sira;
        oyunuBaslat(bekleyenMod);
        bekleyenMod = null;
      }
    }
    return;
  }
  if (mod === null) {                           // mode selection screen
    for (const b of butonlar()) {
      if (e.offsetX > b.x && e.offsetX < b.x + b.g && e.offsetY > b.y && e.offsetY < b.y + b.h) {
        bekleyenMod = b.mod;                    // don't start yet, pick a ball first
      }
    }
    return;
  }
  if (bitti) { mod = null; return; }
  if (!elde) return;
  canvas.setPointerCapture(ev.pointerId);
  baslangic = { x: e.offsetX, y: e.offsetY };
  fare = baslangic;
});
canvas.addEventListener("pointermove", ev => {
  const e = konum(ev);
  if (baslangic) fare = { x: e.offsetX, y: e.offsetY };
});
canvas.addEventListener("pointercancel", () => { baslangic = null; });
canvas.addEventListener("pointerup", ev => {
  if (!baslangic) return;
  const e = konum(ev);
  fare = { x: e.offsetX, y: e.offsetY };
  const h = atisHizi();
  topum.vx = h.vx; topum.vy = h.vy;
  elde = false; sayildi = false; baslangic = null;
  atisZamani = performance.now();        // for the arm follow-through
  ziplamaSesi();
  clearTimeout(donusZamanlayici);
  donusZamanlayici = setTimeout(topuEleVer, 3000);
});

// Dashed preview of the shot's path
function yorungeCiz() {
  if (!baslangic) return;
  const h = atisHizi();
  let x = topum.x, y = topum.y, vx = h.vx, vy = h.vy;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(ekranX(x), ekranY(y));
  for (let i = 0; i < 60; i++) {
    vy -= YERCEKIMI * 0.02;
    x += vx * 0.02; y += vy * 0.02;
    if (y < 0) break;
    ctx.lineTo(ekranX(x), ekranY(y));
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

// 13) Game loop
let oncekiZaman = performance.now();
function dongu() {
  const simdi = performance.now();
  const dt = (simdi - oncekiZaman) / 1000;
  oncekiZaman = simdi;
  if (mod !== null && !bitti) topGuncelle(dt);
  fileGuncelle(dt);
  sureKontrol();

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 2;
  zeminCiz();
  adamCiz(adamX);
  potaCiz();
  topCiz();
  yorungeCiz();
  if (mod === null && bekleyenMod !== null) topMenuCiz();
  else if (mod === null) menuCiz();
  else skorCiz();
  requestAnimationFrame(dongu);
}
topuEleVer();
dongu();