(function () {
  const s = document.currentScript;
  const KEY = "__GEMINI_API_KEY__";                // يستبدلها GitHub Actions أثناء النشر
  const MODEL = s.dataset.model || "gemini-3.8-flash";
  const FALLBACK = s.dataset.fallback || "gemini-flash-latest"; // موديل بديل عند الضغط
  const PROMPT = s.dataset.prompt || "أنت مساعد ودود يجيب بإيجاز.";
  const TITLE = s.dataset.title || "المساعد الذكي";
  const COLOR = s.dataset.color || "#4285f4";
  const history = [];

  const css = `
  .gw-btn{position:fixed;bottom:20px;left:20px;width:56px;height:56px;border-radius:50%;border:0;background:${COLOR};color:#fff;font-size:26px;cursor:pointer;box-shadow:0 4px 14px #0004;z-index:99999}
  .gw-box{position:fixed;bottom:88px;left:20px;width:340px;max-width:calc(100vw - 40px);height:460px;background:#fff;color:#222;border-radius:14px;box-shadow:0 8px 30px #0003;display:none;flex-direction:column;overflow:hidden;z-index:99999;font-family:system-ui,sans-serif;direction:rtl}
  .gw-box.open{display:flex}
  .gw-head{background:${COLOR};color:#fff;padding:12px 14px;font-weight:600}
  .gw-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}
  .gw-m{padding:8px 12px;border-radius:12px;max-width:85%;white-space:pre-wrap;line-height:1.5;font-size:14px}
  .gw-u{background:${COLOR};color:#fff;align-self:flex-start}
  .gw-b{background:#f1f3f4;align-self:flex-end}
  .gw-form{display:flex;border-top:1px solid #ddd}
  .gw-form input{flex:1;border:0;padding:12px;font-size:14px;outline:none}
  .gw-form button{border:0;background:none;color:${COLOR};font-weight:700;padding:0 14px;cursor:pointer}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const btn = document.createElement("button"); btn.className = "gw-btn"; btn.textContent = "💬";
  const box = document.createElement("div"); box.className = "gw-box";
  box.innerHTML = `<div class="gw-head">${TITLE}</div><div class="gw-msgs"></div>
    <form class="gw-form"><input placeholder="اكتب رسالتك..." required><button>إرسال</button></form>`;
  document.body.append(btn, box);

  const msgs = box.querySelector(".gw-msgs"), form = box.querySelector("form"), input = box.querySelector("input");
  const add = (t, c) => { const d = document.createElement("div"); d.className = "gw-m " + c; d.textContent = t; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  // يطلب من Gemini، ويعيد المحاولة عند الضغط أو الأخطاء المؤقتة
  async function ask() {
    const models = [MODEL, MODEL, FALLBACK, FALLBACK];
    let lastErr = "";
    for (let i = 0; i < models.length; i++) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${models[i]}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: PROMPT }] }, contents: history.slice(-20) }),
        });
        const data = await r.json();
        const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("");
        if (reply) return reply;
        lastErr = data?.error?.message || JSON.stringify(data);
        const temporary = [429, 500, 503].includes(r.status) || /demand|overloaded|unavailable/i.test(lastErr);
        if (!temporary) break;           // خطأ دائم: لا فائدة من الإعادة
      } catch (err) { lastErr = err.message; }
      await sleep(1500 * (i + 1));
    }
    throw new Error(lastErr);
  }

  btn.onclick = () => { box.classList.toggle("open"); if (!msgs.children.length) add("مرحباً! كيف أقدر أساعدك؟", "gw-b"); };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = input.value.trim(); if (!text) return;
    input.value = ""; add(text, "gw-u"); history.push({ role: "user", parts: [{ text }] });
    const wait = add("...", "gw-b");
    try {
      const reply = await ask();
      wait.textContent = reply;
      history.push({ role: "model", parts: [{ text: reply }] });
    } catch (err) {
      history.pop(); // لا نحتفظ بالرسالة الفاشلة في السجل
      wait.textContent = "الخدمة مشغولة حالياً، حاولي بعد قليل.\n(" + err.message + ")";
    }
  };
})();
