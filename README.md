# wimo ai

AI chat assistant for any website: answers customers, takes orders, and lets customers track order status. Runs on GitHub Pages + Google Apps Script, no server needed.

## Setup
1. Get a key at https://aistudio.google.com/apikey and add it as the repository secret `GEMINI_API_KEY`.
2. Settings > Pages > Source: GitHub Actions, then push to `main`.
3. Restrict the key to your website domain in Google Cloud Console.

## Orders and tracking (free)
1. Create a Google Sheet > Extensions > Apps Script, paste `order-sheet.gs`, set `TO`, then Deploy as a Web app (Execute as: Me, Access: Anyone).
2. Put the Web app URL in `wai/contact.txt` (`orders_url=`).
3. Every confirmed order is saved in the "Orders" sheet with status New and emailed to you. The order number is created by the Sheet script itself (checked against all existing orders, so it never repeats) and the same order sent twice is saved once. Search works by order number or customer phone, in the Orders tab and any old-orders tab whose first header is "Order ID".
4. Change the Status column (New, Preparing, Shipped, Delivered, Cancelled). Customers see it in the tracker section or by asking the chat.

## Contact settings (set once)
All contact info lives in ONE text file: `wai/contact.txt` (phone, WhatsApp, Facebook, Gmail, Apps Script orders link). Edit it on GitHub and commit; the widget, chat page, inner pages and the bot's own instructions all read it automatically. Nothing is hard-coded elsewhere.

## Customize replies
Edit `wai/instructions.md` (your products, prices, policies, tone). Contact details there use the placeholders `{{PHONE}}`, `{{WHATSAPP}}`, `{{EMAIL}}`, `{{FACEBOOK}}`, filled from `wai/contact.txt`.

## Install on any site
```html
<script src="https://USERNAME.github.io/REPO/widget/gemini-widget.js" data-title="wimo ai"></script>
```

## Chat experience
The chat opens as a dark dashboard (sidebar with New Chat, services and past chats, a welcome screen, quick-action cards, Tools menu and voice input). Use `widget/gemini-widget-ar.js` for Arabic/RTL or `widget/gemini-widget.js` for English.
The customer-service style (greeting, complaints, upselling, escalation) lives in `wai/instructions.md`.

## Accounts and chat page
Visitors sign up with a phone number + password (stored on their own device) and go straight to `app.html`, a full-screen desktop chat (history sidebar, Settings for linking WhatsApp/Facebook/Gmail/Apps Script, custom instructions, and a how-it-works tab). The floating orb button opens sign-up or the chat page. For real SMS verification, replace the local sign-up in `index.html` with Firebase Phone Auth.

## Image upload and analysis
Customers can attach up to 4 images per message (📎 button in `app.html`, image button in the widget; paste with Ctrl+V or drag and drop also work). Images are resized in the browser (max 1600px, JPEG) and sent to Gemini as `inlineData`, so the assistant can describe them, read text in them (receipts, labels) and help with products or problems. After each reply only a small thumbnail is kept in the history/localStorage to keep requests light. The image rules for the assistant live in `IMG_RULES` (`app.html`) and `IMG_RULE` (widgets). Use a Gemini model that supports image input (the default flash models do).

## Model display name
The name shown under the chat title defaults to `wimo 1.2` on every site that installs the widget. Override it with `data-model-label="your name"` on the script tag. It only changes the label, not the real Gemini model (`data-model`).
