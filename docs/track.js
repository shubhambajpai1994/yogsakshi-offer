/* Ad tracking for the offer page: Meta Pixel + ad-click details for the Conversions API.
 * Every event gets an event_id; the server sends the same event with the same id, so Meta
 * counts it once (browser and server together are more reliable than either alone). */
(function () {
  var cfg = window.YS_OFFER || {};
  var store = {};
  try {
    store = JSON.parse(sessionStorage.getItem('ys_offer_track') || '{}') || {};
  } catch (e) {
    store = {};
  }

  // Remember where the visitor came from (first values win for this visit).
  var q = new URLSearchParams(location.search);
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].forEach(function (k) {
    var v = q.get(k);
    if (v && !store[k]) store[k] = v.slice(0, 500);
  });
  if (!store.landing) store.landing = location.href.slice(0, 800);
  try {
    sessionStorage.setItem('ys_offer_track', JSON.stringify(store));
  } catch (e) {
    /* private mode */
  }

  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }

  // _fbc from the ad click id when the Pixel hasn't written it yet
  if (store.fbclid && !cookie('_fbc')) {
    var fbc = 'fb.1.' + Date.now() + '.' + store.fbclid;
    try {
      document.cookie = '_fbc=' + encodeURIComponent(fbc) + '; Max-Age=7776000; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    } catch (e) {
      /* ignore */
    }
    store.fbc = fbc;
  }

  var pixelOn = false;
  var queue = [];

  function loadPixel(id) {
    if (pixelOn || !/^\d{5,25}$/.test(String(id || ''))) return;
    pixelOn = true;
    /* Meta Pixel base code */
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', String(id));
    window.fbq('track', 'PageView');
    queue.splice(0).forEach(function (a) {
      track(a[0], a[1], a[2]);
    });
  }

  function newEventId(prefix) {
    var r = '';
    try {
      var a = new Uint8Array(10);
      crypto.getRandomValues(a);
      for (var i = 0; i < a.length; i++) r += ('0' + a[i].toString(16)).slice(-2);
    } catch (e) {
      r = Math.random().toString(16).slice(2) + Date.now().toString(16);
    }
    return prefix + '_' + r;
  }

  /** Browser event. Standard events use fbq('track'); our own (QualifiedLead etc.) use trackCustom. */
  function track(name, params, eventId) {
    if (!pixelOn) {
      queue.push([name, params, eventId]);
      return;
    }
    var std = ['PageView', 'ViewContent', 'Lead', 'Contact', 'InitiateCheckout', 'AddPaymentInfo', 'Purchase', 'Schedule'];
    var opts = eventId ? { eventID: eventId } : undefined;
    try {
      window.fbq(std.indexOf(name) >= 0 ? 'track' : 'trackCustom', name, params || {}, opts);
    } catch (e) {
      /* never break the page */
    }
  }

  /** Fields the server needs to match the visitor to the ad click (sent with every form). */
  function context() {
    return {
      utmSource: store.utm_source || '',
      utmMedium: store.utm_medium || '',
      utmCampaign: store.utm_campaign || '',
      utmContent: store.utm_content || '',
      utmTerm: store.utm_term || '',
      fbclid: store.fbclid || '',
      fbp: cookie('_fbp'),
      fbc: cookie('_fbc') || store.fbc || '',
      userAgent: navigator.userAgent.slice(0, 400),
      pageUrl: (store.landing || location.href).slice(0, 800),
    };
  }

  window.YSTrack = { loadPixel: loadPixel, track: track, newEventId: newEventId, context: context, enabled: function () { return pixelOn; } };
  loadPixel(cfg.pixelId);
})();
