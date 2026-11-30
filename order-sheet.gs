/**
 * wimo ai: save orders to a Google Sheet, email the owner, and let customers track status. Free.
 * 1) Create a Google Sheet, then Extensions > Apps Script, and paste this file.
 * 2) Set TO to your email.
 * 3) Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone > Deploy.
 * 4) Put the Web app URL in index.html (WAI_CONFIG.orderEndpoint) and data-order-endpoint.
 * To update an order: change the Status column (New, Preparing, Shipped, Delivered). Customers see it instantly.
 */
const TO = "waledelassy58@gmail.com";   // 1) Gmail: always on, no setup needed

// 2) WhatsApp (pick ONE option, leave the other empty)
//  a) Free CallMeBot: send "I allow callmebot to send me messages" to +34 644 51 95 23 on WhatsApp, you get an apikey.
const CALLMEBOT_PHONE = "201274672579";  // your number, country code, no +
const CALLMEBOT_KEY   = "";              // apikey from CallMeBot
//  b) Official WhatsApp Cloud API (Meta). Needs an approved template named below, with 1 body variable.
const WA_TOKEN = "", WA_PHONE_ID = "", WA_TO = "201274672579", WA_TEMPLATE = "new_order", WA_LANG = "en";

// 3) Facebook Messenger: Page access token + your own PSID. Meta only lets a Page message
//    someone who messaged it in the last 24 hours, so it works while you keep chatting with your Page.
const FB_PAGE_TOKEN = "", FB_OWNER_PSID = "";

const HEAD = ["Order ID","Date","Name","Phone","Address","Items","Total","Notes","Status"];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName("Orders") || ss.insertSheet("Orders");
  if (!sh.getLastRow()) { sh.appendRow(HEAD); sh.setFrozenRows(1); }
  sh.getRange("I2:I1000").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["New","Preparing","Shipped","Delivered","Cancelled"]).build());
  return sh;
}
function doPost(e) {
  try {
    const o = JSON.parse(e.postData.contents);
    if (!/^[A-Z]{2,10}-\d{6}-[A-Z0-9]{4}$/.test(String(o.id))) return out_("ignored");
    const c = v => String(v || "").slice(0, 600).replace(/^[=+\-@]/, "'$&"); // block spreadsheet formula injection
    sheet_().appendRow([o.id, new Date(), c(o.name), c(o.phone), c(o.address), c(o.items), c(o.total), c(o.notes), "New"]);
    notify_(o.id, String(o.message || "").slice(0, 3000));
    return out_("ok");
  } catch (err) { return out_("error"); }
}
// Each channel is independent: one failing never blocks the others or the saved order.
function notify_(id, msg) {
  const run = (f) => { try { f(); } catch (err) { console.error(String(err)); } };
  run(() => MailApp.sendEmail({ to: TO, subject: "New order " + id, body: msg }));
  run(() => { if (CALLMEBOT_KEY) UrlFetchApp.fetch("https://api.callmebot.com/whatsapp.php?phone=" + CALLMEBOT_PHONE + "&apikey=" + CALLMEBOT_KEY + "&text=" + encodeURIComponent(msg)); });
  run(() => { if (WA_TOKEN && WA_PHONE_ID) UrlFetchApp.fetch("https://graph.facebook.com/v21.0/" + WA_PHONE_ID + "/messages", {
    method: "post", contentType: "application/json", headers: { Authorization: "Bearer " + WA_TOKEN },
    payload: JSON.stringify({ messaging_product: "whatsapp", to: WA_TO, type: "template",
      template: { name: WA_TEMPLATE, language: { code: WA_LANG }, components: [{ type: "body", parameters: [{ type: "text", text: msg.replace(/\s*\n\s*/g, " | ").slice(0, 900) }] }] } }) }); });
  run(() => { if (FB_PAGE_TOKEN && FB_OWNER_PSID) UrlFetchApp.fetch("https://graph.facebook.com/v21.0/me/messages?access_token=" + encodeURIComponent(FB_PAGE_TOKEN), {
    method: "post", contentType: "application/json",
    payload: JSON.stringify({ recipient: { id: FB_OWNER_PSID }, messaging_type: "RESPONSE", message: { text: msg.slice(0, 1900) } }) }); });
}
// Run this once from the editor to authorize permissions and test all channels.
function testSetup() { notify_("WIMO-000000-TEST", "Test order from wimo ai\nName: Test\nItems: 1 x sample"); }
function doGet(e) {
  const id = String((e.parameter || {}).id || "").trim().toUpperCase(), rows = sheet_().getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) if (String(rows[i][0]).toUpperCase() === id)
    return ContentService.createTextOutput(JSON.stringify({ found: true, status: rows[i][8] || "New" })).setMimeType(ContentService.MimeType.JSON);
  return ContentService.createTextOutput(JSON.stringify({ found: false })).setMimeType(ContentService.MimeType.JSON);
}
function out_(t) { return ContentService.createTextOutput(t); }
