(function () {
  const s = document.currentScript || { dataset: {} };
  const KEY = "__GEMINI_API_KEY__";                // يستبدلها GitHub Actions أثناء النشر
  const MODEL = s.dataset.model || "gemini-3.5-flash-lite";
  const FALLBACKS = (s.dataset.fallback || "gemini-3.8-flash,gemini-3.5-flash,gemini-3.1-flash-lite").split(",");
  const PROMPT = s.dataset.prompt || "أنت مساعد ودود يجيب بإيجاز وبنفس لغة المستخدم.";
  const TITLE = s.dataset.title || "المساعد الذكي";
  const HINTS = (s.dataset.hints || "ماذا تقدمون؟|كيف أتواصل معكم؟|ساعدني في سؤال").split("|");
  const history = [];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const css = `
  .gw,.gw *{box-sizing:border-box;font-family:"Cairo",system-ui,sans-serif}
  .gw{direction:rtl}
  /* ===== الكرة ذات العيون ===== */
  .gw-orb{position:relative;display:block;width:1em;height:1em;font-size:72px;border-radius:50%}
  .gw-orb .r{position:absolute;inset:0;border-radius:50%;filter:blur(.045em)}
  .gw-orb .r1{background:conic-gradient(#3D7BFF,#9A5CFF,#FF5E7A,#FF8A3D,#3D7BFF);animation:gwspin 7s linear infinite}
  .gw-orb .r2{inset:.02em .05em .05em .02em;opacity:.85;background:conic-gradient(from 180deg,#2FD6FF,#6D5CFF,#FF4F7B,#2FD6FF);filter:blur(.07em);animation:gwspin 11s linear infinite reverse}
  .gw-orb .core{position:absolute;inset:.13em;border-radius:50%;display:grid;place-items:center;overflow:hidden;
    background:radial-gradient(circle at 38% 30%,#2b8f70 0%,#0f4d47 45%,#041513 100%);
    box-shadow:inset 0 0 .12em rgba(0,0,0,.65),inset 0 .02em .07em rgba(130,255,205,.28)}
  .gw-eyes{display:flex;gap:.17em;transform:translate(calc(var(--x,0)*.1em),calc(var(--y,0)*.075em));transition:transform .34s cubic-bezier(.3,1.5,.55,1)}
  .gw-eyes span{width:.075em;height:.2em;border-radius:.05em;background:#fff;box-shadow:0 0 .09em rgba(255,255,255,.95);transition:transform .09s,height .2s}
  .gw.blink .gw-eyes span{transform:scaleY(.1)}
  @keyframes gwspin{to{transform:rotate(360deg)}}
  @keyframes gwfloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
  .gw-btn{position:fixed;bottom:20px;left:20px;width:72px;height:72px;padding:0;border:0;background:none;cursor:pointer;z-index:99999;
    filter:drop-shadow(0 6px 16px rgba(110,80,255,.45));animation:gwfloat 4.5s ease-in-out infinite;transition:scale .25s cubic-bezier(.3,1.6,.5,1)}
  .gw-btn:hover{scale:1.09} .gw-btn:hover .gw-eyes span{height:.23em}
  .gw-btn:focus-visible,.gw-send:focus-visible,.gw-x:focus-visible,.gw-chip:focus-visible{outline:3px solid #FF8A3D;outline-offset:3px}
  /* ===== نافذة المحادثة ===== */
  .gw-box{position:fixed;bottom:104px;left:20px;width:380px;max-width:calc(100vw - 32px);height:560px;max-height:calc(100vh - 130px);background:#fff;color:#1A2240;border-radius:22px;box-shadow:0 24px 70px rgba(20,16,70,.35);display:none;flex-direction:column;overflow:hidden;z-index:99999}
  .gw-box.open{display:flex;animation:gwin .26s ease}
  @keyframes gwin{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
  .gw-head{background:linear-gradient(135deg,#0B0F1E,#1E1658);color:#fff;padding:14px 18px;display:flex;align-items:center;gap:12px}
  .gw-head .gw-orb{font-size:42px;flex:none}
  .gw-t{flex:1;line-height:1.35} .gw-t b{display:block;font-size:17px;font-weight:700;letter-spacing:.2px}
  .gw-t small{font-size:12.5px;color:#AAB8FF;font-weight:600}
  .gw-t small::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#4ADE80;box-shadow:0 0 8px #4ADE80;margin-inline-end:6px}
  .gw-x{background:none;border:0;color:#fff;font-size:28px;line-height:1;cursor:pointer;padding:2px 8px;border-radius:8px}
  .gw-msgs{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:#F3F4FB}
  .gw-m{padding:10px 15px;border-radius:18px;max-width:87%;white-space:pre-wrap;line-height:1.85;font-size:15px;font-weight:400;word-break:break-word}
  .gw-m b{font-weight:700;color:#10163A}
  .gw-u{background:linear-gradient(135deg,#3D7BFF,#7B4DFF);color:#fff;align-self:flex-start;border-end-start-radius:5px;font-weight:600}
  .gw-b{background:#fff;color:#1A2240;align-self:flex-end;border-end-end-radius:5px;box-shadow:0 1px 4px rgba(30,22,88,.1)}
  .gw-dots span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#8A7BFF;animation:gwb 1.1s infinite}
  .gw-dots span:nth-child(2){animation-delay:.15s}.gw-dots span:nth-child(3){animation-delay:.3s}
  @keyframes gwb{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}
  .gw-chips{display:flex;flex-wrap:wrap;gap:8px;align-self:flex-end}
  .gw-chip{border:1.5px solid #7B4DFF;color:#5B3BD6;background:#fff;border-radius:999px;padding:5px 14px;font-size:13.5px;font-weight:600;cursor:pointer}
  .gw-chip:hover{background:linear-gradient(135deg,#3D7BFF,#7B4DFF);border-color:transparent;color:#fff}
  .gw-form{display:flex;gap:8px;padding:12px;border-top:1px solid #E4E6F4;background:#fff}
  .gw-form input{flex:1;min-width:0;border:1.5px solid #D8DBEE;border-radius:999px;padding:10px 16px;font-size:15px;color:#1A2240;outline:none}
  .gw-form input:focus{border-color:#7B4DFF;box-shadow:0 0 0 3px rgba(123,77,255,.15)}
  .gw-send{width:44px;height:44px;flex:none;border-radius:50%;border:0;background:linear-gradient(135deg,#3D7BFF,#7B4DFF);color:#fff;cursor:pointer;display:grid;place-items:center}
  .gw-send svg{width:20px;height:20px;transform:scaleX(-1)}
  @media(prefers-reduced-motion:reduce){.gw-btn,.gw-orb .r,.gw-box.open,.gw-dots span{animation:none}.gw-eyes{transition:none}}
  @media(max-width:480px){.gw-box{left:12px;bottom:98px;height:calc(100vh - 118px)}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  if (!document.querySelector('link[href*="family=Cairo"]')) {
    const l = document.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap"; document.head.appendChild(l);
  }

  const ORB = '<span class="gw-orb"><i class="r r1"></i><i class="r r2"></i><i class="core"><b class="gw-eyes"><span></span><span></span></b></i></span>';
  const root = document.createElement("div"); root.className = "gw";
  root.innerHTML = `
    <button class="gw-btn" aria-label="فتح المحادثة">${ORB}</button>
    <div class="gw-box" role="dialog" aria-label="${TITLE}">
      <div class="gw-head">${ORB}<div class="gw-t"><b>${TITLE}</b><small>متصل الآن</small></div><button class="gw-x" aria-label="إغلاق">×</button></div>
      <div class="gw-msgs" aria-live="polite"></div>
      <form class="gw-form"><input placeholder="اكتب رسالتك..." aria-label="رسالتك" maxlength="1000" required><button class="gw-send" aria-label="إرسال"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></button></form>
    </div>`;
  document.body.appendChild(root);

  const btn = root.querySelector(".gw-btn"), box = root.querySelector(".gw-box"), msgs = root.querySelector(".gw-msgs"),
        form = root.querySelector("form"), input = root.querySelector("input"), eyes = [...root.querySelectorAll(".gw-eyes")];

  /* ===== حركة العيون: تتبّع المؤشر، نظرات عشوائية، رمش، وتمسح يميناً ويساراً عند التفكير ===== */
  let mode = "idle", lastMove = 0;
  const look = (x, y) => eyes.forEach(e => { e.style.setProperty("--x", x); e.style.setProperty("--y", y); });
  const blink = () => { root.classList.add("blink"); setTimeout(() => root.classList.remove("blink"), 150); };
  if (!reduce) {
    document.addEventListener("pointermove", e => {
      if (mode === "think") return;
      lastMove = Date.now();
      const r = btn.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220);
      look((dx / d) * k, (dy / d) * k);
    }, { passive: true });
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1], [-.9, -.7], [.9, -.7], [-.9, .7], [.9, .7]];
    (function wander() {
      if (!document.hidden && mode === "idle" && Date.now() - lastMove > 2500) {
        if (Math.random() < .8) { const d = dirs[Math.random() * dirs.length | 0]; look(d[0], d[1]); setTimeout(() => mode === "idle" && look(0, 0), 800 + Math.random() * 900); }
        else look(0, 0);
      }
      setTimeout(wander, 1400 + Math.random() * 2200);
    })();
    (function blinker() {
      if (!document.hidden) { blink(); if (Math.random() < .25) setTimeout(blink, 280); }
      setTimeout(blinker, 2200 + Math.random() * 3400);
    })();
    (function scan() {
      if (mode === "think") look(Math.random() < .5 ? -1 : 1, -.2);
      setTimeout(scan, 600);
    })();
  }
  const setMode = m => { mode = m; if (m === "idle") { look(0, 0); blink(); } };

  /* ===== عرض الردود: يحوّل **غامق** و * قوائم إلى تنسيق نظيف ===== */
  const fmt = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/^\s*[*\-•]\s+/gm, "• ").replace(/\*\*(.+?)\*\*/gs, "<b>$1</b>").replace(/(^|\s)\*(?=\S)([^*\n]+?)\*/g, "$1<i>$2</i>").replace(/\*/g, "");
  const add = (t, c, html) => { const d = document.createElement("div"); d.className = "gw-m " + c; if (html) d.innerHTML = t; else d.textContent = t; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  async function ask() {
    const models = [MODEL, ...FALLBACKS]; let lastErr = "";
    for (let i = 0; i < models.length; i++) {
      const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${models[i]}:generateContent`, {
          method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: PROMPT }] }, contents: history.slice(-20) }),
        });
        const data = await r.json();
        const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("");
        if (reply) return reply;
        lastErr = data?.error?.message || JSON.stringify(data);
        if (!([429, 500, 503].includes(r.status) || /demand|overloaded|unavailable/i.test(lastErr))) break;
      } catch (err) { lastErr = err.name === "AbortError" ? "انتهت المهلة" : err.message; }
      finally { clearTimeout(timer); }
      await sleep(700);
    }
    throw new Error(lastErr);
  }

  let busy = false;
  async function send(text) {
    if (busy) return; busy = true; input.disabled = true; setMode("think");
    root.querySelectorAll(".gw-chips").forEach(c => c.remove());
    add(text, "gw-u"); history.push({ role: "user", parts: [{ text }] });
    const wait = add('<span class="gw-dots"><span></span><span></span><span></span></span>', "gw-b", true);
    try {
      const reply = await ask(); wait.innerHTML = fmt(reply);
      history.push({ role: "model", parts: [{ text: reply }] });
    } catch (err) { history.pop(); wait.textContent = "الخدمة مشغولة حالياً. أعد المحاولة بعد قليل.\n(" + err.message + ")"; }
    busy = false; input.disabled = false; input.focus(); setMode("idle"); msgs.scrollTop = msgs.scrollHeight;
  }

  function toggle(open) {
    box.classList.toggle("open", open);
    if (open && !msgs.children.length) {
      add("مرحباً بك 👋 كيف أستطيع مساعدتك اليوم؟", "gw-b");
      const c = document.createElement("div"); c.className = "gw-chips";
      HINTS.forEach(h => { const b = document.createElement("button"); b.className = "gw-chip"; b.type = "button"; b.textContent = h; b.onclick = () => send(h); c.appendChild(b); });
      msgs.appendChild(c);
    }
    if (open) { blink(); setTimeout(() => input.focus(), 50); }
  }
  btn.onclick = () => toggle(!box.classList.contains("open"));
  root.querySelector(".gw-x").onclick = () => toggle(false);
  form.onsubmit = e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = ""; send(t); };
})();
