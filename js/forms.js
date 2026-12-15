/* Visit Salone — contact + tour booking forms (Stage 8: Supabase + email notifications).
   Validation, accessible errors, duplicate-submit protection without changing button size/style,
   honest error feedback, and redirect to dedicated confirmation pages upon actual save & delivery. */
(function () {
  'use strict';

  var CFG = window.VS_CONFIG || {};
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var SERVICE_LABELS = {
    'tour-packages': 'Tour Packages', 'guided-tours': 'Guided Tours', 'transportation': 'Transportation',
    'accommodation': 'Accommodation Assistance', 'travel-tips': 'Travel Tips', 'support': 'Support & Assistance'
  };

  function qs(s, c) { return (c || document).querySelector(s); }
  function qsa(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hasSupabase() { return !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY); }
  function getSupabaseClient() {
    if (!hasSupabase()) return Promise.resolve(null);
    if (window.VS_SB) return Promise.resolve(window.VS_SB);
    if (window.VS_ACCOUNT && window.VS_ACCOUNT.getClient) return window.VS_ACCOUNT.getClient();
    if (window.supabase && window.supabase.createClient) {
      window.VS_SB = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
      return Promise.resolve(window.VS_SB);
    }
    return Promise.resolve(null);
  }
  function withTimeout(promise, ms) {
    var timer;
    return Promise.race([
      promise,
      new Promise(function (_, reject) {
        timer = setTimeout(function () {
          var err = new Error('Request timed out');
          err.name = 'AbortError';
          reject(err);
        }, ms || 15000);
      })
    ]).then(function (res) { clearTimeout(timer); return res; }, function (err) { clearTimeout(timer); throw err; });
  }

  /* ----- per-form validation rules: return an error string or '' ----- */
  var RULES = {
    name: function (v) {
      if (v.length < 2) return 'Please enter your full name.';
      return v.length > 120 ? 'Please keep your name under 120 characters.' : '';
    },
    email: function (v) {
      if (!v) return 'Please enter your email address.';
      if (v.length > 254) return 'Email address must be 254 characters or fewer.';
      return EMAIL_RE.test(v) ? '' : 'Please enter a valid email address, e.g. name@example.com.';
    },
    subject: function (v) {
      if (v.length < 3) return 'Please enter a subject (at least 3 characters).';
      return v.length > 200 ? 'Subject must be 200 characters or fewer.' : '';
    },
    message: function (v) {
      return v ? '' : 'Please enter a message.';
    },
    destination: function (v) {
      if (!v) return 'Please enter your preferred destination.';
      if (v.length < 2) return 'Please enter at least 2 characters for the destination.';
      return v.length > 120 ? 'Destination name must be 120 characters or fewer.' : '';
    },
    date: function (v) {
      if (!v) return 'Please choose your preferred travel date.';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'Please enter a valid date.';
      return v < todayISO() ? 'Travel date cannot be in the past.' : '';
    },
    visitors: function (v) {
      var n = Number(v);
      if (v === '' || isNaN(n) || n % 1 !== 0) return 'Please enter the number of visitors as a whole number.';
      return (n < 1 || n > 50) ? 'Number of visitors must be between 1 and 50.' : '';
    },
    notes: function (v) { return v.length > 2000 ? 'Please keep your message under 2000 characters.' : ''; }
  };

  function setupForm(form, endpointKey, kind) {
    var button = qs('button[type="submit"]', form);
    var status = qs('.form-status', form);
    var fields = {};
    qsa('[data-field]', form).forEach(function (el) { fields[el.getAttribute('data-field')] = el; });
    var busy = false, lastSent = { sig: '', at: 0 };

    function setError(key, msg) {
      var input = fields[key], err = qs('#' + input.id + '-error');
      input.classList.toggle('invalid', !!msg);
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      if (err) err.textContent = msg;
      return !msg;
    }
    function validate(key) { return setError(key, RULES[key](fields[key].value.trim())); }

    function showStatus(type, text) {
      status.className = 'form-status ' + type;
      status.textContent = text;
      status.hidden = false;
    }
    function setBusy(on) {
      busy = on;
      form.setAttribute('aria-busy', String(on));
      if (button) button.setAttribute('aria-disabled', String(on));
    }

    Object.keys(fields).forEach(function (key) {
      var ev = fields[key].tagName === 'SELECT' ? 'change' : 'blur';
      fields[key].addEventListener(ev, function () { validate(key); });
      fields[key].addEventListener('input', function () { if (fields[key].classList.contains('invalid')) validate(key); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;                                   // double-click guard without altering button styling
      status.hidden = true;
      var firstBad = null;
      Object.keys(fields).forEach(function (key) { if (!validate(key) && !firstBad) firstBad = fields[key]; });
      if (firstBad) { firstBad.focus(); showStatus('error', 'Please fix the highlighted fields and try again.'); return; }

      var trap = qs('[name="_gotcha"]', form);
      if (trap && trap.value) { form.reset(); return; }   // bot filled the hidden honeypot: silently drop

      var payload = { form: kind };
      Object.keys(fields).forEach(function (key) { payload[key] = fields[key].value.trim(); });
      var sig = JSON.stringify(payload);
      if (sig === lastSent.sig && Date.now() - lastSent.at < 60000) {
        showStatus('error', 'This exact submission was already sent a moment ago. Please change it before sending again.');
        return;
      }

      var endpoint = (CFG[endpointKey] || '').trim();
      var useSupabase = hasSupabase();
      if (!useSupabase && !endpoint) {
        showStatus('error', 'This form is temporarily unavailable. Please try again later or email us directly.');
        return;
      }

      setBusy(true);
      var timeoutMs = CFG.REQUEST_TIMEOUT_MS || 15000;

      function saveToSupabase() {
        if (!useSupabase) return Promise.resolve();
        return withTimeout(getSupabaseClient().then(function (sb) {
          if (!sb) throw new Error('Submission service unavailable.');
          return sb.auth.getSession().catch(function () { return { data: { session: null } }; }).then(function (sres) {
            var uid = sres && sres.data && sres.data.session && sres.data.session.user ? sres.data.session.user.id : null;
            var table = kind === 'booking' ? 'bookings' : 'contact_enquiries';
            var row = kind === 'booking'
              ? {
                  user_id: uid,
                  name: payload.name,
                  email: payload.email,
                  destination: payload.destination,
                  travel_date: payload.date,
                  visitors: Number(payload.visitors),
                  notes: payload.notes ? payload.notes : null,
                  status: 'pending'
                }
              : {
                  user_id: uid,
                  name: payload.name,
                  email: payload.email,
                  subject: payload.subject,
                  message: payload.message,
                  status: 'new'
                };
            return sb.from(table).insert(row);
          });
        }), timeoutMs).then(function (r) {
          if (r && r.error) throw r.error;
        });
      }

      function sendEmailEndpoint() {
        if (!endpoint) return Promise.resolve();
        var ctrl = ('AbortController' in window) ? new AbortController() : null;
        var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, timeoutMs);
        var emailBody = Object.assign({}, payload, {
          _subject: kind === 'booking'
            ? 'Visit Salone tour booking: ' + payload.destination
            : 'Visit Salone enquiry: ' + payload.subject,
          _replyto: payload.email
        });
        return fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(emailBody),
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (res) {
          clearTimeout(timer);
          if (!res.ok) throw new Error('HTTP ' + res.status);
        }, function (err) {
          clearTimeout(timer);
          throw err;
        });
      }

      /*
       * IMPORTANT: Email delivery and database storage are independent services.
       * Do not chain Formspree after Supabase: a database/RLS error must never
       * prevent the visitor's email notification from being attempted.
       */
      var dbAttempt = saveToSupabase().then(function () {
        return { ok: true };
      }, function (err) {
        console.error('[Visit Salone] Supabase save failed (' + kind + '):', err);
        return { ok: false, error: err };
      });

      var emailAttempt = sendEmailEndpoint().then(function () {
        return { ok: true };
      }, function (err) {
        console.error('[Visit Salone] Formspree email failed (' + kind + '):', err);
        return { ok: false, error: err };
      });

      Promise.all([dbAttempt, emailAttempt]).then(function (results) {
        var dbResult = results[0];
        var emailResult = results[1];

        /*
         * If Formspree is configured, successful email delivery is required
         * before showing the confirmation page. Supabase is still attempted
         * independently, even when it fails.
         */
        var emailConfigured = !!endpoint;
        var emailSucceeded = emailResult.ok;
        var databaseSucceeded = dbResult.ok;

        if (emailConfigured && !emailSucceeded) {
          setBusy(false);
          var emailErr = emailResult.error;
          showStatus('error', emailErr && emailErr.name === 'AbortError'
            ? 'The email service took too long to respond. Your details are still in the form; please try again.'
            : (kind === 'booking'
              ? 'Sorry, we could not send your booking request by email right now. Your details are still in the form; please try again.'
              : 'Sorry, we could not send your message by email right now. Your details are still in the form; please try again.'));
          return;
        }

        if (!emailConfigured && !databaseSucceeded) {
          setBusy(false);
          showStatus('error', kind === 'booking'
            ? 'Sorry, we could not complete your booking request right now. Your details are still in the form; please try again.'
            : 'Sorry, we could not save your message right now. Your details are still in the form; please try again.');
          return;
        }

        if (!databaseSucceeded) {
          console.warn('[Visit Salone] Email was sent, but the Supabase record was not saved. Check the Supabase logs and RLS/table permissions.');
        }

        lastSent = { sig: sig, at: Date.now() };
        form.reset();
        Object.keys(fields).forEach(function (k) { setError(k, ''); });
        if (fields.date) fields.date.min = todayISO();
        window.location.href = kind === 'booking' ? 'booking-confirmation.html' : 'contact-thank-you.html';
      });
    });

    return { fields: fields };
  }

  /* ----- tabs: Send a Message / Book a Tour ----- */
  function initTabs() {
    var tabs = qsa('[role="tab"]');
    if (!tabs.length) return;
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        qs('#' + t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') n = tabs[0];
        if (e.key === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    return select;
  }

  function init() {
    var contact = qs('#contact-form'), booking = qs('#booking-form');
    if (!contact || !booking) return;
    var select = initTabs();

    qs('#b-date').min = todayISO();

    var c = setupForm(contact, 'FORM_ENDPOINT_CONTACT', 'contact');
    var b = setupForm(booking, 'FORM_ENDPOINT_BOOKING', 'booking');

    /* links from other pages: ?destination=<id>#booking, ?service=<id>#enquiry */
    var params = new URLSearchParams(location.search);
    var dest = params.get('destination'), svc = params.get('service');
    if (dest) {
      var matched = (window.VS_DESTINATIONS || []).filter(function (d) { return d.id === dest; })[0];
      b.fields.destination.value = matched ? matched.name : dest;
    }
    if (svc && SERVICE_LABELS[svc]) c.fields.subject.value = 'Enquiry about ' + SERVICE_LABELS[svc];
    function fromHash() {
      if (!select) return;
      var h = location.hash;
      if (h === '#booking') select(qs('#tab-booking'));
      else if (h === '#enquiry') select(qs('#tab-contact'));
      else if (dest) select(qs('#tab-booking'));
    }
    fromHash();
    window.addEventListener('hashchange', fromHash);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
