const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

document.getElementById("year").textContent = new Date().getFullYear();

/* Scroll reveal */
const items = $$(".reveal");
if ("IntersectionObserver" in window && !reduce) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.08 });
  items.forEach((el) => io.observe(el));
} else items.forEach((el) => el.classList.add("in"));

/* Scroll progress + active nav link */
const bar = $("#progress");
const links = $$(".nav nav a");
const secs = links.map((a) => $(a.getAttribute("href")));
addEventListener("scroll", () => {
  const h = document.documentElement;
  bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100 + "%";
  const y = scrollY + 120;
  links.forEach((a, i) => a.classList.toggle("active", secs[i] && secs[i].offsetTop <= y && secs[i].offsetTop + secs[i].offsetHeight > y));
}, { passive: true });

/* Rotating headline word */
const rot = $("#rot");
const words = ["data pipelines", "AI agents", "ML models", "cloud platforms", "RAG systems"];
if (!reduce) {
  let w = 0, c = words[0].length, del = true;
  (function tick() {
    const word = words[w];
    c += del ? -1 : 1;
    rot.textContent = word.slice(0, c);
    let t = del ? 35 : 70;
    if (!del && c === word.length) { del = true; t = 1600; }
    else if (del && c === 0) { del = false; w = (w + 1) % words.length; t = 250; }
    setTimeout(tick, t);
  })();
}

/* Terminal typing */
const term = $("#term");
const lines = JSON.parse(term.dataset.lines);
const esc = (t) => t.replace(/&amp;/g, "&").replace(/</g, "&lt;");
(async function type() {
  let html = "";
  for (const raw of lines) {
    const line = esc(raw), cmd = line.startsWith("$"), cls = cmd ? "cmd" : "out";
    if (reduce) { html += `<span class="${cls}">${line}</span>\n`; term.innerHTML = html; continue; }
    for (let i = 1; i <= line.length; i++) {
      term.innerHTML = html + `<span class="${cls}">${line.slice(0, i)}</span><span class="caret"></span>`;
      await new Promise((r) => setTimeout(r, cmd ? 45 : 14));
    }
    html += `<span class="${cls}">${line}</span>\n`;
    await new Promise((r) => setTimeout(r, cmd ? 350 : 200));
  }
  term.innerHTML = html + `<span class="caret"></span>`;
})();

/* Count-up stats */
const fmt = (el, v) => {
  const d = +el.dataset.dec || 0;
  const n = d ? v.toFixed(d) : Math.round(v).toLocaleString("en-US");
  return (el.dataset.pre || "") + n + (el.dataset.suf || "");
};
if ("IntersectionObserver" in window && !reduce) {
  const co = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    co.unobserve(e.target);
    const el = e.target, from = +el.dataset.from, to = +el.dataset.to, t0 = performance.now();
    (function step(t) {
      const p = Math.min((t - t0) / 1400, 1), k = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(el, from + (to - from) * k);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }), { threshold: 0.6 });
  $$(".stats dt").forEach((el) => co.observe(el));
}

/* Card and stat spotlight, card tilt */
$$(".card, .stats div").forEach((el) => {
  el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    el.style.setProperty("--mx", x + "px");
    el.style.setProperty("--my", y + "px");
    if (!reduce && el.classList.contains("card"))
      el.style.transform = `perspective(900px) rotateX(${(y / r.height - 0.5) * -4}deg) rotateY(${(x / r.width - 0.5) * 4}deg) translateY(-3px)`;
  });
  el.addEventListener("pointerleave", () => (el.style.transform = ""));
});

/* Network background: drifting nodes, linked when close, pulled toward the cursor */
const cv = $("#bg"), ctx = cv.getContext("2d");
let W, H, nodes = [];
const mouse = { x: -999, y: -999 };
function size() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = Math.min(90, Math.floor((W * H) / 16000));
  nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35 }));
}
addEventListener("resize", size);
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
function draw() {
  ctx.clearRect(0, 0, W, H);
  for (const a of nodes) {
    const dx = mouse.x - a.x, dy = mouse.y - a.y, d = Math.hypot(dx, dy);
    if (d < 160 && d > 1) { a.x += (dx / d) * 0.35; a.y += (dy / d) * 0.35; }
    a.x += a.vx; a.y += a.vy;
    if (a.x < 0 || a.x > W) a.vx *= -1;
    if (a.y < 0 || a.y > H) a.vy *= -1;
    ctx.fillStyle = "rgba(94,234,212,0.55)";
    ctx.beginPath(); ctx.arc(a.x, a.y, 1.5, 0, 6.283); ctx.fill();
  }
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < 130) {
      ctx.strokeStyle = `rgba(94,234,212,${0.16 * (1 - d / 130)})`;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  if (!reduce) requestAnimationFrame(draw);
}
size(); draw();
