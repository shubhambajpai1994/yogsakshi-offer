# Yog Sakshi Studio · Year-End Reset offer page

The landing page for Meta (Facebook / Instagram) ads, published at **offer.yogsakshi.com**.
It is separate from the main website on purpose. The website never links here, and the page is hidden
from Google (`noindex` + `robots.txt`).

* `docs/` is the live page that GitHub Pages publishes: `index.html`, `app.js`, `track.js`, `config.js` and `assets/`.
* `design-source.html` is the approved design. `tools/build.py` turns it into `docs/index.html` and keeps
  the copy and styles exactly as designed. Run `python3 tools/build.py` after changing the design.
* The backend is the website's Google Apps Script (the same Google Sheet). Leads go to the **Leads** tab and
  appear in the studio portal under **Website → Leads**.

## Settings (`docs/config.js`)

| Setting | What it is |
|---|---|
| `apiUrl` | The website backend (Apps Script `/exec` URL). This is the same address as in the website's `config.js`. |
| `pixelId` | Your Meta Pixel ID. If you leave it empty, the page uses `META_PIXEL_ID` from the backend's Script Properties. |
| `whatsapp` | The number used by the WhatsApp buttons. |

## One-time setup

1. **GitHub Pages:** in the repo, go to Settings → Pages → Source and choose *Deploy from a branch*. Pick branch `main` and folder `/docs`.
2. **Your own address:**
   1. At your domain provider, add a DNS record: `CNAME`, name `offer`, value `shubhambajpai1994.github.io`.
   2. In Settings → Pages → Custom domain, enter `offer.yogsakshi.com` and save.
   3. When the certificate is ready, tick **Enforce HTTPS**.
3. **Meta:** in Apps Script → Project Settings → Script Properties, add `META_PIXEL_ID` and `META_CAPI_TOKEN`
   (see `backend-gas/SETUP.md` in the website repo). Then use Events Manager → Test events to check that the events arrive.
4. **Ads:** point your ads to `https://offer.yogsakshi.com/` and tag each ad with UTM parameters, for example
   `?utm_source=facebook&utm_medium=paid&utm_campaign=year-end-reset&utm_content={{ad.name}}`.
   To open a plan's checkout straight away, add `#plan-3-month` (or `#plan-1-month`, `#plan-6-month`, `#plan-demo`) to the link.

## Events sent to Meta

The browser Pixel and the server's Conversions API send each event with the same event ID, so Meta counts it once.

| Event | When |
|---|---|
| PageView | Page opened (Pixel only) |
| ViewContent | A plan's checkout is opened (Pixel only) |
| Contact | A WhatsApp button is tapped (Pixel only) |
| Lead | The call-back form is sent |
| InitiateCheckout | The visitor starts paying |
| Purchase | A payment is confirmed on the page, or you mark the lead **Joined** in the portal |
| QualifiedLead | You mark the lead **Good lead** in the portal |
