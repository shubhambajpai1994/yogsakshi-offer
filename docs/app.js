/* Offer page behaviour: class picker, reviews carousel, call-back form, checkout (Razorpay). */
(function () {
  'use strict';
  var cfg = window.YS_OFFER || {};
  var T = window.YSTrack;
  var WA = String(cfg.whatsapp || '917893751525');
  var $ = function (id) { return document.getElementById(id); };

  /* ---------------------------------------------------------------- data ---- */
  var SLOTS = {
    morning: [
      { id: '6:00 AM', period: 'Morning', time: '6:00 – 7:00 AM', trainer: 'Certified instructor', exp: '10+ years of teaching' },
      { id: '7:00 AM', period: 'Morning', time: '7:00 – 8:00 AM', trainer: 'Certified instructor', exp: '10+ years of teaching' },
      { id: '8:30 AM', period: 'Morning', time: '8:30 – 9:30 AM', trainer: 'Sakshi', exp: '14+ years of experience' },
    ],
    evening: [{ id: '6:30 PM', period: 'Evening', time: '6:30 – 7:30 PM', trainer: 'Sakshi', exp: '14+ years of experience' }],
  };
  var ALL = SLOTS.morning.concat(SLOTS.evening);
  // Shown prices; the server has the same list and always decides the amount charged.
  var PLANS = {
    '1-month': { title: '1 Month', paise: 149900, per: '', perk: '' },
    '3-month': { title: '3 Months', paise: 399900, per: 'Just ₹1,333 a month', perk: 'Includes a complimentary diet plan, flexible slots and a FREE Boldfit Premium Yoga Mat.' },
    '6-month': { title: '6 Months', paise: 599900, per: 'Just ₹1,000 a month', perk: 'Includes a complimentary diet plan, flexible slots and a FREE Boldfit Premium Yoga Mat.' },
    demo: { title: 'Demo class', paise: 29900, per: 'One live class', perk: 'The full ₹299 is adjusted when you join a 3 or 6 month plan.' },
  };
  var serverCfg = null;
  var state = { tab: 'morning', pick: null };

  var inr = function (paise) { return '₹' + Math.floor(paise / 100).toLocaleString('en-IN'); };
  var phone10 = function (v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
    else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    return /^[6-9]\d{9}$/.test(d) ? d : '';
  };
  var waLink = function (text) { return 'https://wa.me/' + WA + (text ? '?text=' + encodeURIComponent(text) : ''); };
  var slotLabel = function (s) { return s.time + ' with ' + (s.trainer === 'Sakshi' ? 'Sakshi' : 'a certified instructor'); };

  /* ----------------------------------------------------------------- API ---- */
  function api(method, path, body) {
    if (!cfg.apiUrl) return Promise.reject(new Error('NO_API'));
    var payload = JSON.stringify({ method: method, path: path, body: body });
    var go = function () {
      return fetch(cfg.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: payload, redirect: 'follow' }).then(function (r) { return r.json(); });
    };
    return go()
      .catch(function () { return new Promise(function (res) { setTimeout(res, 900); }).then(go); })
      .then(function (env) {
        if (env && env.ok) return env.data;
        var e = new Error((env && env.error) || 'Something went wrong. Please try again.');
        e.code = env && env.code;
        e.status = env && env.status;
        throw e;
      });
  }

  function getConfig() {
    if (!cfg.apiUrl) return Promise.resolve(null);
    return fetch(cfg.apiUrl + '?path=' + encodeURIComponent('/offer/config'))
      .then(function (r) { return r.json(); })
      .then(function (env) {
        if (env && env.ok) {
          serverCfg = env.data;
          if (serverCfg.pixelId) T.loadPixel(serverCfg.pixelId);
        }
        return serverCfg;
      })
      .catch(function () { return null; });
  }
  var cfgReady = getConfig();

  /* ---------------------------------------------------------- class picker -- */
  var tpl = $('slotTpl').innerHTML;
  function renderSlots() {
    var html = SLOTS[state.tab].map(function (s) {
      var on = s.id === state.pick;
      var v = {
        id: s.id, period: s.period, time: s.time, trainer: s.trainer, exp: s.exp, selected: on ? 'true' : 'false',
        tag: on ? 'Selected' : 'Tap to choose', tagBg: on ? '#5B1E3F' : '#F1E6D8', tagFg: on ? '#FFFBF6' : '#8A5A3B', bg: '#FFFBF6',
        border: on ? '2px solid #5B1E3F' : '1px solid #E7D6C3', shadow: on ? '0 18px 40px rgba(62, 21, 48, 0.14)' : 'none',
      };
      return tpl.replace(/\{\{s\.(\w+)\}\}/g, function (_, k) { return v[k] === undefined ? '' : v[k]; });
    }).join('');
    $('slots').innerHTML = html;
    [['tabMorning', 'morning'], ['tabEvening', 'evening']].forEach(function (t) {
      var b = $(t[0]);
      var on = state.tab === t[1];
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.style.background = on ? '#5B1E3F' : 'transparent';
      b.style.color = on ? '#F8F1E8' : '#5B1E3F';
    });
    var picked = ALL.filter(function (s) { return s.id === state.pick; })[0];
    $('pickBar').hidden = !picked;
    $('pickChip').hidden = !picked;
    document.querySelectorAll('[data-pick-label]').forEach(function (el) { el.textContent = picked ? slotLabel(picked) : ''; });
  }
  $('tabMorning').addEventListener('click', function () { state.tab = 'morning'; renderSlots(); });
  $('tabEvening').addEventListener('click', function () { state.tab = 'evening'; renderSlots(); });
  $('slots').addEventListener('click', function (e) {
    var b = e.target.closest('[data-slot]');
    if (!b) return;
    state.pick = b.getAttribute('data-slot');
    renderSlots();
  });
  renderSlots();

  /* --------------------------------------------------------------- reviews -- */
  var track = $('revTrack');
  $('revPrev').addEventListener('click', function () { track.scrollBy({ left: -340, behavior: 'smooth' }); });
  $('revNext').addEventListener('click', function () { track.scrollBy({ left: 340, behavior: 'smooth' }); });

  /* ------------------------------------------------------ WhatsApp = Contact */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-contact]');
    if (a) T.track('Contact', { content_category: 'WhatsApp' });
  });

  /* -------------------------------------------------------- call-back form -- */
  $('cbForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('cbName').value.trim();
    var phone = phone10($('cbPhone').value);
    var err = $('cbError');
    if (!name || !phone) {
      err.textContent = 'Please enter your name and a 10-digit phone number.';
      err.hidden = false;
      return;
    }
    err.hidden = true;
    var btn = $('cbSubmit');
    btn.disabled = true;
    var eventId = T.newEventId('lead');
    var ctx = T.context();
    var body = Object.assign({ name: name, phone: phone, source: 'callback', eventId: eventId, website: e.target.website.value }, ctx);
    if (state.pick) body.batch = state.pick;
    api('POST', '/leads', body)
      .then(function (d) {
        if (d && d.counted !== false) T.track('Lead', { content_name: 'Call back request', content_category: 'Year-End Reset offer' }, eventId);
        done();
      })
      .catch(function (x) {
        if (x && x.message === 'NO_API') return done();
        btn.disabled = false;
        err.textContent = x && x.status === 400 ? 'Please enter your name and a 10-digit phone number.' : (x && x.message) || 'Could not send. Please try again or WhatsApp us.';
        err.hidden = false;
      });
    function done() {
      $('cbDoneName').textContent = name.split(/\s+/)[0];
      $('cbForm').hidden = true;
      $('cbDone').hidden = false;
    }
  });

  /* -------------------------------------------------------------- checkout -- */
  var co = $('co');
  var current = null;
  var lastFocus = null;

  function openCheckout(planId) {
    var p = PLANS[planId];
    if (!p) return;
    current = planId;
    lastFocus = document.activeElement;
    $('coPlan').textContent = planId === 'demo' ? 'Demo class' : p.title + ' plan';
    $('coPrice').textContent = inr(p.paise);
    $('coPer').textContent = p.per;
    $('coPerk').textContent = p.perk;
    $('coPay').textContent = 'Pay ' + inr(p.paise) + ' securely';
    $('coBatch').value = state.pick || $('coBatch').value || '';
    if (!$('coName').value && $('cbName').value) $('coName').value = $('cbName').value;
    if (!$('coPhone').value && $('cbPhone').value) $('coPhone').value = $('cbPhone').value;
    $('coError').hidden = true;
    $('coStepForm').hidden = false;
    $('coStepDone').hidden = true;
    $('coStepOff').hidden = true;
    co.hidden = false;
    document.body.classList.add('co-open');
    setTimeout(function () { ($('coBatch').value ? $('coName').value ? $('coEmail') : $('coName') : $('coBatch')).focus(); }, 30);
    T.track('ViewContent', { content_ids: [planId], content_name: p.title, content_type: 'product', value: p.paise / 100, currency: 'INR' });
  }
  function closeCheckout() {
    if (busy) return;
    co.hidden = true;
    document.body.classList.remove('co-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-plan]');
    if (a) {
      e.preventDefault();
      openCheckout(a.getAttribute('data-plan'));
    } else if (e.target.closest('[data-close]')) closeCheckout();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !co.hidden) closeCheckout();
    if (e.key === 'Tab' && !co.hidden) {
      var f = co.querySelectorAll('button:not([disabled]),a[href],input,select');
      var vis = Array.prototype.filter.call(f, function (x) { return x.offsetParent !== null; });
      if (!vis.length) return;
      if (e.shiftKey && document.activeElement === vis[0]) { e.preventDefault(); vis[vis.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === vis[vis.length - 1]) { e.preventDefault(); vis[0].focus(); }
    }
  });

  var busy = false;
  function setBusy(on, text) {
    busy = on;
    var b = $('coPay');
    b.disabled = on;
    b.innerHTML = on ? '<span class="co-spin" aria-hidden="true"></span>' + (text || 'Please wait') : 'Pay ' + inr(PLANS[current].paise) + ' securely';
  }
  function showError(msg, field) {
    var el = $('coError');
    el.textContent = msg;
    el.hidden = false;
    ['coBatch', 'coName', 'coPhone', 'coEmail'].forEach(function (id) { $(id).removeAttribute('aria-invalid'); });
    if (field) {
      $(field).setAttribute('aria-invalid', 'true');
      $(field).focus();
    }
  }
  function offStep(reason) {
    var p = PLANS[current];
    var msg = 'Hi! I would like the ' + (current === 'demo' ? '₹299 demo class' : p.title + ' plan (' + inr(p.paise) + ')') + ' from the Year-End Reset offer.' + ($('coBatch').value ? ' Class time: ' + $('coBatch').value + '.' : '');
    $('coOffWa').href = waLink(msg);
    if (reason) $('coOffText').textContent = reason;
    $('coStepForm').hidden = true;
    $('coStepOff').hidden = false;
  }

  var rzpLoading = null;
  function loadRazorpay() {
    if (window.Razorpay) return Promise.resolve();
    if (rzpLoading) return rzpLoading;
    rzpLoading = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = function () { res(); };
      s.onerror = function () { rzpLoading = null; rej(new Error('RZP_LOAD')); };
      document.head.appendChild(s);
    });
    return rzpLoading;
  }

  $('coForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var p = PLANS[current];
    var batch = $('coBatch').value;
    var name = $('coName').value.trim();
    var phone = phone10($('coPhone').value);
    var email = $('coEmail').value.trim();
    if (!batch) return showError('Please choose your class time.', 'coBatch');
    if (!name) return showError('Please enter your name.', 'coName');
    if (!phone) return showError('Please enter a 10-digit WhatsApp number.', 'coPhone');
    if (!/^[^\s@<>"(),;:]+@[^\s@<>"(),;:]+\.[^\s@<>"(),;:]+$/.test(email)) return showError('Please enter a valid email address.', 'coEmail');
    $('coError').hidden = true;
    setBusy(true, 'Opening payment');
    var eventId = T.newEventId('ic');
    var body = Object.assign({ plan: current, expectedAmountPaise: p.paise, name: name, phone: phone, email: email, batch: batch, eventId: eventId }, T.context());
    var planId = current;

    cfgReady
      .then(function (sc) {
        if (sc && sc.paymentMode === 'disabled') {
          // still record the lead so the studio can call back
          api('POST', '/leads', Object.assign({ name: name, phone: phone, source: planId === 'demo' ? 'demo' : 'plan', plan: planId, batch: batch, eventId: T.newEventId('lead') }, T.context())).catch(function () {});
          throw Object.assign(new Error('off'), { code: 'PAYMENTS_DISABLED' });
        }
        loadRazorpay().catch(function () {}); // start loading while the order is created
        return api('POST', '/offer/create-order', body);
      })
      .then(function (order) {
        T.track('InitiateCheckout', { content_ids: [planId], content_name: p.title, content_type: 'product', value: order.amount / 100, currency: 'INR', num_items: 1 }, eventId);
        if (order.mock) return verify(order, { razorpay_order_id: order.id, razorpay_payment_id: order.mockPaymentId, razorpay_signature: order.mockSignature });
        return loadRazorpay().then(function () { openRzp(order); });
      })
      .catch(function (x) {
        setBusy(false);
        if (x && (x.code === 'PAYMENTS_DISABLED' || x.message === 'NO_API')) return offStep();
        if (x && x.message === 'RZP_LOAD') return offStep('The payment window could not load on this network. Message us on WhatsApp and we will send you a secure payment link at this offer price.');
        if (x && x.code === 'PRICE_CHANGED') return showError('This offer has changed. Please refresh the page to see the latest price.');
        if (x && x.code === 'VALIDATION') return showError(x.message);
        showError((x && x.message) || 'Something went wrong. Please try again, or message us on WhatsApp.');
      });

    function openRzp(order) {
        var rzp = new window.Razorpay({
          key: order.keyId,
          order_id: order.id,
          amount: order.amount,
          currency: 'INR',
          name: 'Yog Sakshi Studio',
          description: 'Year-End Reset · ' + p.title,
          prefill: order.prefill,
          notes: { plan: planId, batch: batch },
          theme: { color: '#5B1E3F' },
          modal: { ondismiss: function () { setBusy(false); } },
          handler: function (resp) { verify(order, resp); },
        });
        rzp.on('payment.failed', function (resp) {
          setBusy(false);
          showError((resp && resp.error && resp.error.description) || 'The payment did not go through. Please try again.');
        });
        setBusy(true, 'Waiting for payment');
        rzp.open();
    }

    function verify(order, resp) {
      setBusy(true, 'Confirming payment');
      var attempt = 0;
      (function tryVerify() {
        api('POST', '/offer/verify', resp)
          .then(function (d) {
            if (!order.mock) T.track('Purchase', { content_ids: [planId], content_name: p.title, content_type: 'product', value: d.amountPaise / 100, currency: 'INR', num_items: 1 }, d.purchaseEventId);
            busy = false;
            $('coDoneName').textContent = name.split(/\s+/)[0];
            $('coDoneAmount').textContent = inr(d.amountPaise);
            $('coDonePlan').textContent = planId === 'demo' ? 'your demo class' : 'the ' + p.title + ' plan';
            $('coDoneReceipt').textContent = d.receipt;
            document.querySelector('[data-wa-done]').href = waLink('Hi! I just paid for the ' + (planId === 'demo' ? 'demo class' : p.title + ' plan') + ' (receipt ' + d.receipt + '). My class time: ' + batch + '.');
            $('coStepForm').hidden = true;
            $('coStepDone').hidden = false;
          })
          .catch(function (x) {
            if (attempt++ < 2 && (!x.status || x.status >= 500)) return setTimeout(tryVerify, 1500 * attempt);
            setBusy(false);
            showError('Your payment was received, but we could not confirm it on this page (' + ((x && x.message) || 'network error') + '). Don\'t worry: it is safe, and we will confirm it on WhatsApp. Payment ID: ' + resp.razorpay_payment_id);
          });
      })();
    }
  });

  // Deep link: offer.yogsakshi.com/#plan-3-month opens that checkout (handy for ad buttons).
  var m = location.hash.match(/^#plan-(1-month|3-month|6-month|demo)$/);
  if (m) setTimeout(function () { openCheckout(m[1]); }, 300);
})();
