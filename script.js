// ---------- Archeology Explorer (Chernobyl) ----------

// Canvas + context
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Elements
const btnChern = document.getElementById("btn-chernobyl");
const sceneWorld = document.getElementById("scene-world");
const sceneChern = document.getElementById("scene-chernobyl");
const backBtn = document.getElementById("back-to-world");
const dialogEl = document.getElementById("dialog");
const qmarks = document.querySelectorAll(".qmark");

// Asset files (use your images folder)
const assets = {
  bg: { src: "images/cherynobl-bg.png" },   // your provided file
  player: { src: "images/player.png" },
  reactor: { src: "images/reactor.png" },
  hazmat: { src: "images/hazmat-one.png" },
  pigeon: { src: "images/deadpigeon.png" }
};

// load images
const loadPromises = Object.keys(assets).map(k => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { assets[k].img = img; resolve(); };
    img.onerror = () => {
      console.warn("Failed to load:", assets[k].src);
      // still resolve so game can run with fallback
      assets[k].img = null;
      resolve();
    };
    img.src = assets[k].src;
  });
});

// --- scene switching ---
function showScene(fromEl, toEl) {
  fromEl.classList.remove("active");
  setTimeout(() => toEl.classList.add("active"), 160);
}
btnChern.addEventListener("click", () => showScene(sceneWorld, sceneChern));
backBtn.addEventListener("click", () => showScene(sceneChern, sceneWorld));

// --- dialog helpers ---
function showDialog(text) {
  dialogEl.textContent = text;
  dialogEl.classList.add("visible");
}
function hideDialog() {
  dialogEl.classList.remove("visible");
}
qmarks.forEach(btn => {
  btn.addEventListener("click", (e) => {
    showDialog(btn.getAttribute("data-dialog"));
    e.stopPropagation();
  });
});
dialogEl.addEventListener("click", hideDialog);

// --- player movement (W/A/S/D) ---
let pos = { x: 260, y: 430 }; // start close to the two hazmats
const speed = 160;
const keys = { w:false, a:false, s:false, d:false };

window.addEventListener("keydown", e => {
  if (["KeyW","KeyA","KeyS","KeyD"].includes(e.code)) e.preventDefault();
  if (e.code === "KeyW") keys.w = true;
  if (e.code === "KeyA") keys.a = true;
  if (e.code === "KeyS") keys.s = true;
  if (e.code === "KeyD") keys.d = true;
});
window.addEventListener("keyup", e => {
  if (e.code === "KeyW") keys.w = false;
  if (e.code === "KeyA") keys.a = false;
  if (e.code === "KeyS") keys.s = false;
  if (e.code === "KeyD") keys.d = false;
});

// --- world drawing positions (these MUST match the qmark positions above) ---
// hazmat coordinates (x,y) are the top-left at which we draw the hazmat on the canvas.
const HAZ_POS = [{ x: 220, y: 420 }, { x: 320, y: 430 }];
const REACTOR_POS = { x: 460, y: 180 };
const PIGEON_POS = { x: 620, y: 450 };

// interaction helpers (spacebar)
const interactRadius = 60;
function distance(a,b){ const dx = a.x-b.x, dy = a.y-b.y; return Math.sqrt(dx*dx+dy*dy); }
function getQmarkCenter(el){
  const r = el.getBoundingClientRect();
  const bgRect = canvas.getBoundingClientRect();
  return { x: r.left + r.width/2 - bgRect.left, y: r.top + r.height/2 - bgRect.top };
}

// Spacebar: close dialog or check proximity to qmarks
window.addEventListener("keydown", e => {
  if (e.code === "Space") {
    if (dialogEl.classList.contains("visible")) { hideDialog(); e.preventDefault(); return; }
    if (sceneChern.classList.contains("active")) {
      const pCenter = { x: pos.x + 25, y: pos.y + 25 };
      for (const q of qmarks) {
        const qC = getQmarkCenter(q);
        if (distance(pCenter, qC) <= interactRadius) {
          showDialog(q.getAttribute("data-dialog"));
          break;
        }
      }
      e.preventDefault();
    }
  }
});

// --- draw environment (uses assets.img if available) ---
function drawEnvironment() {
  // background
  if (assets.bg.img) {
    ctx.drawImage(assets.bg.img, 0, 0, canvas.width, canvas.height);
  } else {
    // fallback background
    ctx.fillStyle = "#6e6256";
    ctx.fillRect(0,0,canvas.width,canvas.height);
  }

  // draw reactor
  if (assets.reactor.img) {
    ctx.drawImage(assets.reactor.img, REACTOR_POS.x, REACTOR_POS.y, 120, 140);
  } else {
    ctx.fillStyle = "#ddd";
    ctx.fillRect(REACTOR_POS.x, REACTOR_POS.y, 100, 120);
  }

  // draw two hazmats (same image twice)
  const hazW = 64, hazH = 64;
  for (let i=0;i<HAZ_POS.length;i++){
    const p = HAZ_POS[i];
    if (assets.hazmat.img) ctx.drawImage(assets.hazmat.img, p.x, p.y, hazW, hazH);
    else {
      ctx.fillStyle = "#ffd400";
      ctx.fillRect(p.x, p.y, hazW, hazH);
    }
  }

  // draw pigeon
  if (assets.pigeon.img) ctx.drawImage(assets.pigeon.img, PIGEON_POS.x, PIGEON_POS.y, 48, 48);
  else {
    ctx.fillStyle = "#fff";
    ctx.fillRect(PIGEON_POS.x, PIGEON_POS.y, 48, 48);
  }

  // subtle fog overlay for atmosphere
  ctx.fillStyle = "rgba(200,255,200,0.03)";
  ctx.fillRect(0,0,canvas.width,canvas.height);
}

// --- main loop ---
let lastTs = performance.now();
function loop(ts){
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;

  if (sceneChern.classList.contains("active")) {
    // movement
    let vx=0, vy=0;
    if (keys.w) vy -= 1;
    if (keys.s) vy += 1;
    if (keys.a) vx -= 1;
    if (keys.d) vx += 1;
    if (vx !== 0 && vy !== 0) { const inv = 1/Math.sqrt(2); vx *= inv; vy *= inv; }

    pos.x += vx * speed * dt;
    pos.y += vy * speed * dt;

    // clamp inside canvas (player drawn 50x50)
    pos.x = Math.max(0, Math.min(canvas.width - 50, pos.x));
    pos.y = Math.max(0, Math.min(canvas.height - 50, pos.y));

    // draw everything
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drawEnvironment();

    // draw player on top. If player image not loaded, draw yellow placeholder.
    if (assets.player.img) {
      ctx.drawImage(assets.player.img, pos.x, pos.y, 150, 150);
    } else {
      ctx.fillStyle = "#ffd400";
      ctx.fillRect(pos.x, pos.y, 150, 150);
      ctx.strokeStyle = "#000";
      ctx.strokeRect(pos.x, pos.y, 150, 150);
    }
  }

  requestAnimationFrame(loop);
}

// start after assets load
Promise.all(loadPromises).then(() => {
  // Ensure qmarks are positioned relative to the same canvas scale:
  // (We set them manually in index.html to match the HAZ_POS and PIGEON_POS used above.)
  lastTs = performance.now();
  requestAnimationFrame(loop);
});
