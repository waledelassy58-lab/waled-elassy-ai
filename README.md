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

## استلام الطلبات (واتساب / فيسبوك / جيميل)
بعد أن يؤكد العميل طلبه داخل المحادثة، يولّد الويدجت **رقم طلب** (مثل `WAI-261129-CHJK`) ويعرض بطاقة بأزرار إرسال تفتح الرسالة جاهزة. تظهر فقط القنوات التي تضبطها:

| الخاصية | القيمة | مثال |
|---|---|---|
| `data-whatsapp` (أو `WAI_CONFIG.whatsapp` في index.html) | رقم واتساب بصيغة دولية | `201012345678` |
| `data-facebook` | اسم صفحة فيسبوك أو رابطها | `my.page` |
| `data-email` | بريد جيميل | `you@gmail.com` |
| `data-order-endpoint` | (اختياري) رابط Apps Script للإرسال التلقائي للبريد | انظر `order-email.gs` |
| `data-order-msg` | (اختياري) قالب الرسالة، المتغيرات: `{id} {name} {phone} {address} {items} {total} {notes}` و`\n` لسطر جديد | |
| `data-order-prefix` | (اختياري) بادئة رقم الطلب | `WAI` |

ملاحظات مهمة:
- **واتساب وجيميل**: تُفتح الرسالة جاهزة ويضغط العميل «إرسال» بنفسه.
- **ماسنجر**: لا يقبل نصاً جاهزاً في الرابط، فتُنسخ الرسالة تلقائياً ويلصقها العميل في المحادثة.
- **الإرسال التلقائي** بلا ضغط من العميل ممكن للبريد فقط عبر `order-email.gs` (مجاني). واتساب وماسنجر يتطلبان خادماً وواجهات Meta الرسمية.
- التعليمات (البرومبت) في `data-prompt` داخل `index.html`؛ عدّل المنتجات والأسعار فيها. قواعد أخذ الطلب تُضاف تلقائياً.

> **أسهل طريقة:** املأ `window.WAI_CONFIG` في `index.html` (واتساب، فيسبوك، جيميل). تظهر البيانات في قسم «تواصل معنا» بالصفحة وتُستخدم تلقائياً لإرسال الطلبات من المحادثة، دون لمس وسم الـ script.
