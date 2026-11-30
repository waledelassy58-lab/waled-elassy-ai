/**
 * wimo ai: save orders to a Google Sheet, email the owner, and let customers track status. Free.
 * 1) Create a Google Sheet, then Extensions > Apps Script, and paste this file.
 * 2) Set TO to your email.
 * 3) Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone > Deploy.
 * 4) Put the Web app URL in index.html (WAI_CONFIG.orderEndpoint) and data-order-endpoint.
 * To update an order: change the Status column (New, Preparing, Shipped, Delivered). Customers see it instantly.
 */
const TO = "you@gmail.com";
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
    MailApp.sendEmail({ to: TO, subject: "New order " + o.id, body: String(o.message || "").slice(0, 3000) });
    return out_("ok");
  } catch (err) { return out_("error"); }
}
function doGet(e) {
  const id = String((e.parameter || {}).id || "").trim().toUpperCase(), rows = sheet_().getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) if (String(rows[i][0]).toUpperCase() === id)
    return ContentService.createTextOutput(JSON.stringify({ found: true, status: rows[i][8] || "New" })).setMimeType(ContentService.MimeType.JSON);
  return ContentService.createTextOutput(JSON.stringify({ found: false })).setMimeType(ContentService.MimeType.JSON);
}
function out_(t) { return ContentService.createTextOutput(t); }
