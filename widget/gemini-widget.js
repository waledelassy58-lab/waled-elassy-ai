(function () {
  const s = document.currentScript || { dataset: {} };
  const KEY = "__GEMINI_API_KEY__";                // يستبدلها GitHub Actions أثناء النشر
  const MODEL = s.dataset.model || "gemini-3.5-flash-lite";
  const FALLBACKS = (s.dataset.fallback || "gemini-3.8-flash,gemini-3.5-flash,gemini-3.1-flash-lite").split(",");
  /* ===== قنوات استلام الطلبات (كلها اختيارية؛ يظهر منها فقط ما تم ضبطه) ===== */
  const C = window.WAI_CONFIG || {};                                              // بديل عن data-*: إعدادات مركزية في الصفحة
  const WA = (s.dataset.whatsapp || C.whatsapp || "").replace(/\D/g, "");                       // رقم واتساب بصيغة دولية بدون + مثل 201012345678
  const FB = (s.dataset.facebook || C.facebook || "").trim().replace(/^https?:\/\/(www\.|m\.)?(m\.me|facebook\.com)\//i, "").replace(/\/+$/, ""); // اسم صفحة فيسبوك
  const MAIL = (s.dataset.email || C.email || "").trim();                                    // بريد جيميل
  const HOOK = (s.dataset.orderEndpoint || C.orderEndpoint || "").trim();                            // رابط Google Apps Script للإرسال التلقائي بالبريد
  const PREFIX = (s.dataset.orderPrefix || "WAI").toUpperCase();
  const ORDER_ON = !!(WA || FB || MAIL || HOOK) && s.dataset.orders !== "off";
  const ORDER_MSG = (s.dataset.orderMsg ||
    "طلب جديد رقم {id} 🧾\\n\\nالاسم: {name}\\nالهاتف: {phone}\\nالعنوان: {address}\\nالطلب: {items}\\nالإجمالي: {total}\\nملاحظات: {notes}").replace(/\\n/g, "\n");
  const ORDER_RULES = `

قواعد استلام الطلبات:
- إذا أراد العميل أن يطلب، اجمع بياناته تدريجياً بسؤال واحد في كل رد: الاسم، رقم الهاتف، العنوان إن لزم، تفاصيل الطلب والكميات، وأي ملاحظات.
- لا تخترع أسعاراً أو منتجات أو مواعيد. إن لم تعرف فقل إن الفريق سيؤكدها.
- عند اكتمال البيانات لخّص الطلب كاملاً ثم اسأل: «هل تؤكد الطلب؟».
- فقط بعد أن يؤكد العميل صراحة (نعم، أؤكد، تمام...) اكتب جملة شكر قصيرة تخبره أن رقم الطلب وأزرار الإرسال ستظهر له أسفل الرسالة، ثم اختم ردّك بسطر واحد بهذا الشكل حرفياً دون أي شرح حوله:
<<ORDER>>{"name":"","phone":"","address":"","items":"","total":"","notes":""}<</ORDER>>
- املأ الحقول من كلام العميل، واترك الحقل "" إن لم يُذكر. لا تذكر رقماً للطلب من عندك.
- لا تكتب هذا السطر قبل التأكيد الصريح، ولا تكرره إلا لطلب جديد منفصل.`;
  const PROMPT = (s.dataset.prompt || "أنت مساعد ودود يجيب بإيجاز وبنفس لغة المستخدم.") + (ORDER_ON ? ORDER_RULES : "");
  const TITLE = s.dataset.title || "المساعد الذكي";
  const HINTS = (s.dataset.hints || "ماذا تقدمون؟|كيف أتواصل معكم؟|ساعدني في سؤال").split("|");
  const history = [];

  const css = `
  .gw,.gw *{box-sizing:border-box;font-family:"Cairo",system-ui,sans-serif}
  .gw{direction:rtl}
  /* ===== الكرة ذات العيون ===== */
  .gw-orb{position:relative;display:block;width:1em;height:1em;font-size:72px;border-radius:50%}
  .gw-orb .r{position:absolute;inset:0;border-radius:50%;
    -webkit-mask:radial-gradient(farthest-side,transparent calc(100% - .1em),#000 calc(100% - .085em));
            mask:radial-gradient(farthest-side,transparent calc(100% - .1em),#000 calc(100% - .085em))}
  /* الحلقة الرئيسية: رفيعة، ألوانها دافئة من الأعلى وباردة من الأسفل، وتدور وتتموّج */
  .gw-orb .r1{background:conic-gradient(#FF9A3D,#FF4F5E 16%,#C23BD6 30%,#4D6BFF 46%,#2FD6FF 62%,#3FE0A0 74%,#FFD23D 88%,#FF9A3D);
    filter:blur(.012em);animation:gwspin 6s linear infinite,gwmorph 5s ease-in-out infinite}
  /* حلقة ثانية أعرض وأنعم تتحرك عكسياً فتعطي ذلك الضباب الملوّن */
  .gw-orb .r2{inset:-.02em .02em .03em -.02em;opacity:.75;
    background:conic-gradient(from 160deg,#2FD6FF,#7A5CFF 25%,#FF4F7B 50%,#FF9A3D 70%,#2FD6FF);
    -webkit-mask:radial-gradient(farthest-side,transparent calc(100% - .16em),#000 calc(100% - .08em));
            mask:radial-gradient(farthest-side,transparent calc(100% - .16em),#000 calc(100% - .08em));
    filter:blur(.03em);animation:gwspin 9s linear infinite reverse,gwmorph 7s ease-in-out -2s infinite}
  /* توهّج خفيف خلف الكرة */
  .gw-orb .r3{inset:-.04em;opacity:.35;-webkit-mask:none;mask:none;filter:blur(.09em);
    background:conic-gradient(#FF9A3D,#C23BD6,#2FD6FF,#3FE0A0,#FF9A3D);animation:gwspin 12s linear infinite}
  .gw-orb .core{position:absolute;inset:.075em;border-radius:50%;display:grid;place-items:center;overflow:hidden;
    background:radial-gradient(circle at 50% 66%,#23996a 0%,#0f6159 38%,#073a38 66%,#021210 100%);
    box-shadow:inset 0 0 .1em rgba(0,0,0,.75),inset 0 -.015em .06em rgba(80,255,200,.22)}
  /* خطوط لمعان زجاجية تدور ببطء داخل الكرة */
  .gw-orb .core::before{content:"";position:absolute;inset:-25%;border-radius:50%;pointer-events:none;
    background:linear-gradient(118deg,transparent 38%,rgba(130,255,225,.2) 47%,transparent 55%),
               linear-gradient(62deg,transparent 52%,rgba(90,200,255,.14) 60%,transparent 68%);
    animation:gwspin 14s linear infinite}
  .gw-eyes{position:relative;display:flex;gap:.15em;margin-top:.03em;
    transform:translate(calc(var(--x,0)*.11em),calc(var(--y,0)*.08em)) rotate(calc(var(--x,0)*-11deg)) scale(var(--s,1));
    transition:transform .38s cubic-bezier(.3,1.5,.55,1)}
  .gw-eyes span{width:.052em;height:.16em;border-radius:.06em;background:#fff;box-shadow:0 0 .07em rgba(255,255,255,.9);
    transition:transform .09s,height .22s,width .22s}
  /* نظرة "النقطتين": العينان تتقلّصان إلى نقطتين صغيرتين */
  .gw.dot .gw-eyes span{height:.05em;width:.05em}
  .gw.blink .gw-eyes span{transform:scaleY(.1)}
  @keyframes gwspin{to{transform:rotate(360deg)}}
  @keyframes gwmorph{0%,100%{border-radius:50%}
    33%{border-radius:46% 54% 51% 49%/53% 47% 53% 47%}
    66%{border-radius:54% 46% 47% 53%/47% 54% 46% 53%}}
  @keyframes gwfloat{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-4px) rotate(-2deg)}}
  .gw.think .gw-orb .r1{animation-duration:2.4s,3s}
  .gw-btn{position:fixed;bottom:20px;left:20px;width:72px;height:72px;padding:0;border:0;background:none;cursor:pointer;z-index:99999;
    filter:drop-shadow(0 5px 14px rgba(255,120,70,.28)) drop-shadow(0 5px 14px rgba(60,120,255,.32));
    animation:gwfloat 4.5s ease-in-out infinite;transition:scale .25s cubic-bezier(.3,1.6,.5,1)}
  .gw-btn:hover{scale:1.09} .gw-btn:hover .gw-eyes span{height:.19em}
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
  /* ===== بطاقة تأكيد الطلب ===== */
  .gw-order{display:flex;flex-direction:column;gap:8px;white-space:normal;width:100%;max-width:92%;border:1.5px solid #4ADE80}
  .gw-order>b{font-size:15.5px}
  .gw-oid{direction:ltr;text-align:center;font-weight:700;font-size:19px;letter-spacing:1.5px;background:#F3F4FB;border-radius:10px;padding:6px;user-select:all}
  .gw-ost{font-size:13px;color:#51627C;line-height:1.6}
  .gw-chs{display:flex;flex-wrap:wrap;gap:8px}
  .gw-ch{flex:1 1 90px;text-align:center;text-decoration:none;border-radius:10px;padding:9px 10px;font-size:14px;font-weight:700;color:#fff}
  .gw-ch.wa{background:#25D366;color:#06361A}.gw-ch.fb{background:#0866FF}.gw-ch.ml{background:#D93025}
  .gw-ch:focus-visible{outline:3px solid #FF8A3D;outline-offset:2px}
  @media(prefers-reduced-motion:reduce){.gw-box.open{animation:none}}
  @media(max-width:480px){.gw-box{left:12px;bottom:98px;height:calc(100vh - 118px)}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  if (!document.querySelector('link[href*="family=Cairo"]')) {
    const l = document.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap"; document.head.appendChild(l);
  }

  const ORB = '<span class="gw-orb"><i class="r r3"></i><i class="r r1"></i><i class="r r2"></i><i class="core"><b class="gw-eyes"><span></span><span></span></b></i></span>';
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
  const look = (x, y) => eyes.forEach(e => {
    e.style.setProperty("--x", x); e.style.setProperty("--y", y);
    e.style.setProperty("--s", (1 - .22 * Math.min(1, Math.hypot(x, y))).toFixed(2)); // العين تصغر قليلاً عند النظر للأطراف
  });
  const dotLook = () => { root.classList.add("dot"); setTimeout(() => root.classList.remove("dot"), 900 + Math.random() * 600); };
  const blink = () => { root.classList.add("blink"); setTimeout(() => root.classList.remove("blink"), 150); };
  {
    document.addEventListener("pointermove", e => {
      if (mode === "think") return;
      lastMove = Date.now();
      const r = btn.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220);
      look((dx / d) * k, (dy / d) * k);
    }, { passive: true });
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1], [-.9, -.7], [.9, -.7], [-.9, .7], [.9, .7]];
    (function wander() {
      if (!document.hidden && mode === "idle" && Date.now() - lastMove > 1200) {
        if (Math.random() < .12) dotLook();
        if (Math.random() < .8) { const d = dirs[Math.random() * dirs.length | 0]; look(d[0], d[1]); setTimeout(() => mode === "idle" && look(0, 0), 800 + Math.random() * 900); }
        else look(0, 0);
      }
      setTimeout(wander, 900 + Math.random() * 1300);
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
  const setMode = m => { mode = m; root.classList.toggle("think", m === "think"); if (m === "idle") { look(0, 0); blink(); } };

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

  /* ===== الطلبات: يلتقط سطر <<ORDER>> بعد تأكيد العميل، ويولّد رقماً، ويجهّز رسالة لكل قناة ===== */
  const ORDER_RE = /<<ORDER>>([\s\S]*?)<<\/ORDER>>/;
  const clean = v => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B-\u001F]/g, " ").trim().slice(0, 600);
  function takeOrder(reply) {
    const m = reply.match(ORDER_RE);
    if (!m) return { text: reply, order: null, bad: false };
    const text = reply.replace(ORDER_RE, "").replace(/`{3}\w*\s*`{3}/g, "").trim();
    try {
      const o = JSON.parse(m[1].replace(/^\s*`{3}(?:json)?|`{3}\s*$/g, "").trim());
      const order = {}; ["name", "phone", "address", "items", "total", "notes"].forEach(k => order[k] = clean(o[k]));
      if (order.name && order.phone && order.items) return { text, order, bad: false };
    } catch (_) {}
    return { text, order: null, bad: true };
  }
  const orderId = () => {
    const d = new Date(), p = n => String(n).padStart(2, "0");
    return `${PREFIX}-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  };
  const fill = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => o[k] || "—");
  let lastOrder = "";
  function orderCard(o) {
    const sig = JSON.stringify(o); if (sig === lastOrder) return; lastOrder = sig;
    o.id = orderId(); const msg = fill(ORDER_MSG, o), enc = encodeURIComponent;
    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
    const card = add("", "gw-b gw-order");
    const note = el("div", "gw-ost");
    card.append(el("b", "", "✅ تم تسجيل طلبك — رقم الطلب:"), el("div", "gw-oid", o.id));
    const links = el("div", "gw-chs");
    const link = (cls, label, href) => { const a = el("a", "gw-ch " + cls, label); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; links.appendChild(a); return a; };
    if (WA) link("wa", "واتساب", `https://wa.me/${WA}?text=${enc(msg)}`);
    if (FB) link("fb", "فيسبوك ماسنجر", `https://m.me/${enc(FB)}`).addEventListener("click", () => {
      // ماسنجر لا يقبل نصاً جاهزاً في الرابط، لذلك ننسخ الرسالة ليلصقها العميل
      navigator.clipboard?.writeText(msg).then(() => { note.textContent = "تم نسخ رسالة الطلب — الصقها في محادثة ماسنجر وأرسلها."; }).catch(() => {});
    });
    if (MAIL) link("ml", "جيميل", `https://mail.google.com/mail/?view=cm&fs=1&to=${enc(MAIL)}&su=${enc("طلب جديد " + o.id)}&body=${enc(msg)}`);
    card.append(links, note);
    if (links.children.length) note.textContent = "اضغط على قناة لإرسال الطلب برقمه، وستفتح الرسالة جاهزة.";
    if (HOOK) {
      note.textContent = "جارٍ إرسال الطلب للمتجر...";
      fetch(HOOK, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...o, message: msg }) })
        .then(() => { note.textContent = "أُرسل الطلب للمتجر ✔" + (links.children.length ? " — ويمكنك أيضاً إرساله بنفسك عبر الأزرار." : ""); })
        .catch(() => { note.textContent = "تعذّر الإرسال التلقائي، استخدم الأزرار لإرسال الطلب."; });
    }
    msgs.scrollTop = msgs.scrollHeight;
  }

  let busy = false;
  async function send(text) {
    if (busy) return; busy = true; input.disabled = true; setMode("think");
    root.querySelectorAll(".gw-chips").forEach(c => c.remove());
    add(text, "gw-u"); history.push({ role: "user", parts: [{ text }] });
    const wait = add('<span class="gw-dots"><span></span><span></span><span></span></span>', "gw-b", true);
    try {
      const reply = await ask();
      const { text: shown, order, bad } = ORDER_ON ? takeOrder(reply) : { text: reply, order: null, bad: false };
      wait.innerHTML = fmt((shown || "تم ✅") + (bad ? "\n\nتعذّر تجهيز الطلب، اكتب «أؤكد الطلب» لإعادة المحاولة." : ""));
      history.push({ role: "model", parts: [{ text: reply }] });
      if (order) orderCard(order);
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
