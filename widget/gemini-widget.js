(function () {
  const s = document.currentScript;
  const KEY = "__GEMINI_API_KEY__";                // يستبدلها GitHub Actions أثناء النشر
  const MODEL = s.dataset.model || "gemini-3.5-flash-lite";
  const FALLBACKS = (s.dataset.fallback || "gemini-3.8-flash,gemini-3.5-flash,gemini-3.1-flash-lite").split(",");
  const PROMPT = s.dataset.prompt || "أنت مساعد ودود يجيب بإيجاز وبنفس لغة المستخدم.";
  const TITLE = s.dataset.title || "المساعد الذكي";
  const COLOR = s.dataset.color || "#00857C";
  const HINTS = (s.dataset.hints || "ماذا تقدمون؟|كيف أتواصل معكم؟|ساعدني في سؤال").split("|");
  const history = [];

  const css = `
  .gw *{box-sizing:border-box}
  .gw{--c:${COLOR};font-family:"IBM Plex Sans Arabic",system-ui,sans-serif;direction:rtl}
  .gw-btn{position:fixed;bottom:22px;left:22px;width:60px;height:60px;border-radius:50%;border:0;background:var(--c);color:#fff;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.25);z-index:99999;display:grid;place-items:center;transition:transform .2s}
  .gw-btn:hover{transform:scale(1.07)} .gw-btn:focus-visible,.gw-send:focus-visible,.gw-x:focus-visible,.gw-chip:focus-visible{outline:3px solid #FFB547;outline-offset:2px}
  .gw-btn svg{width:28px;height:28px}
  .gw-box{position:fixed;bottom:96px;left:22px;width:380px;max-width:calc(100vw - 32px);height:560px;max-height:calc(100vh - 120px);background:#fff;color:#12233F;border-radius:20px;box-shadow:0 20px 60px rgba(18,35,63,.3);display:none;flex-direction:column;overflow:hidden;z-index:99999}
  .gw-box.open{display:flex;animation:gwin .25s ease}
  @keyframes gwin{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
  .gw-head{background:var(--c);color:#fff;padding:16px 18px;display:flex;align-items:center;gap:12px}
  .gw-av{width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.2);display:grid;place-items:center;font-size:18px}
  .gw-t{flex:1;line-height:1.3} .gw-t b{display:block;font-size:15px} .gw-t small{font-size:12px;opacity:.85}
  .gw-t small::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#7CFFB2;margin-inline-end:5px}
  .gw-x{background:none;border:0;color:#fff;font-size:24px;cursor:pointer;line-height:1;padding:4px 8px;border-radius:8px}
  .gw-msgs{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:#F3F6FA}
  .gw-m{padding:10px 14px;border-radius:16px;max-width:86%;white-space:pre-wrap;line-height:1.65;font-size:14.5px;word-break:break-word}
  .gw-u{background:var(--c);color:#fff;align-self:flex-start;border-end-start-radius:4px}
  .gw-b{background:#fff;align-self:flex-end;border-end-end-radius:4px;box-shadow:0 1px 3px rgba(18,35,63,.08)}
  .gw-dots span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#9AA8BC;animation:gwb 1.1s infinite}
  .gw-dots span:nth-child(2){animation-delay:.15s}.gw-dots span:nth-child(3){animation-delay:.3s}
  @keyframes gwb{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}
  .gw-chips{display:flex;flex-wrap:wrap;gap:8px;align-self:flex-end}
  .gw-chip{border:1px solid var(--c);color:var(--c);background:#fff;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}
  .gw-chip:hover{background:var(--c);color:#fff}
  .gw-form{display:flex;gap:8px;padding:12px;border-top:1px solid #E3E9F1;background:#fff}
  .gw-form input{flex:1;border:1px solid #D5DEEA;border-radius:999px;padding:11px 16px;font:inherit;font-size:14.5px;outline:none}
  .gw-form input:focus{border-color:var(--c)}
  .gw-send{width:44px;height:44px;border-radius:50%;border:0;background:var(--c);color:#fff;cursor:pointer;display:grid;place-items:center}
  .gw-send svg{width:20px;height:20px;transform:scaleX(-1)}
  @media(prefers-reduced-motion:reduce){.gw-box.open,.gw-dots span{animation:none}}
  @media(max-width:480px){.gw-box{left:16px;bottom:90px;height:calc(100vh - 110px)}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  if (!document.querySelector('link[href*="IBM+Plex+Sans+Arabic"]')) {
    const l = document.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600&display=swap"; document.head.appendChild(l);
  }

  const root = document.createElement("div"); root.className = "gw";
  root.innerHTML = `
    <button class="gw-btn" aria-label="فتح المحادثة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.3A8 8 0 1 1 21 12z"/></svg></button>
    <div class="gw-box" role="dialog" aria-label="${TITLE}">
      <div class="gw-head"><div class="gw-av">✦</div><div class="gw-t"><b>${TITLE}</b><small>متصل الآن</small></div><button class="gw-x" aria-label="إغلاق">×</button></div>
      <div class="gw-msgs" aria-live="polite"></div>
      <form class="gw-form"><input placeholder="اكتب رسالتك..." aria-label="رسالتك" required><button class="gw-send" aria-label="إرسال"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg></button></form>
    </div>`;
  document.body.appendChild(root);

  const btn = root.querySelector(".gw-btn"), box = root.querySelector(".gw-box"), msgs = root.querySelector(".gw-msgs"),
        form = root.querySelector("form"), input = root.querySelector("input");
  const add = (t, c) => { const d = document.createElement("div"); d.className = "gw-m " + c; d.textContent = t; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  async function ask() {
    const models = [MODEL, ...FALLBACKS]; let lastErr = "";
    for (let i = 0; i < models.length; i++) {
      const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 15000);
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
    if (busy) return; busy = true; input.disabled = true;
    root.querySelectorAll(".gw-chips").forEach(c => c.remove());
    add(text, "gw-u"); history.push({ role: "user", parts: [{ text }] });
    const wait = add("", "gw-b"); wait.innerHTML = '<span class="gw-dots"><span></span><span></span><span></span></span>';
    try {
      const reply = await ask(); wait.textContent = reply;
      history.push({ role: "model", parts: [{ text: reply }] });
    } catch (err) { history.pop(); wait.textContent = "الخدمة مشغولة حالياً. أعد المحاولة بعد قليل.\n(" + err.message + ")"; }
    busy = false; input.disabled = false; input.focus();
    msgs.scrollTop = msgs.scrollHeight;
  }

  function toggle(open) {
    box.classList.toggle("open", open);
    if (open && !msgs.children.length) {
      add("مرحباً بك 👋 كيف أستطيع مساعدتك اليوم؟", "gw-b");
      const c = document.createElement("div"); c.className = "gw-chips";
      HINTS.forEach(h => { const b = document.createElement("button"); b.className = "gw-chip"; b.type = "button"; b.textContent = h; b.onclick = () => send(h); c.appendChild(b); });
      msgs.appendChild(c);
    }
    if (open) setTimeout(() => input.focus(), 50);
  }
  btn.onclick = () => toggle(!box.classList.contains("open"));
  root.querySelector(".gw-x").onclick = () => toggle(false);
  form.onsubmit = (e) => { e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = ""; send(t); };
})();
