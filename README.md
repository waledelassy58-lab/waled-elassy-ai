# Gemini Chat Widget 💬
ويدجت شات بـ Gemini يعمل بالكامل على GitHub (Pages + Actions) ويتركّب في أي موقع بسطر واحد.

## التشغيل
1. أنشئي مفتاحاً من https://aistudio.google.com/apikey
2. ارفعي المشروع إلى مستودع GitHub جديد (فرع `main`).
3. Settings → Secrets and variables → Actions → New repository secret
   الاسم: `GEMINI_API_KEY` والقيمة: المفتاح.
4. Settings → Pages → Source: **GitHub Actions**.
5. Actions → Deploy to GitHub Pages → Run workflow (أو أي push).
6. حمّي المفتاح (مهم): Google Cloud Console → APIs & Services → Credentials → المفتاح →
   Application restrictions: **Websites** وأضيفي دومين موقعك و `https://USERNAME.github.io/*`
   وحدّدي الحصة (Quota) إن أمكن.

## التركيب في أي موقع
```html
<script src="https://USERNAME.github.io/REPO/widget/gemini-widget.js"
  data-title="مساعدي الذكي" data-color="#4285f4"
  data-prompt="أنت مساعد متجر X" data-model="gemini-2.5-flash"></script>
```
