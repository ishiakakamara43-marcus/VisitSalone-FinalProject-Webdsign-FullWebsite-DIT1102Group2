/* Visit Salone — authentication (Stage 7). Uses Supabase Auth.
   Pages: login, register, forgot-password, reset-password, dashboard.
   If Supabase is not configured the pages say so and never pretend. */
(function () {
  'use strict';
  var CFG = window.VS_CONFIG || {};
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function qs(s, c) { return (c || document).querySelector(s); }
  function qsa(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  var configured = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  var sb = window.VS_SB || null;      // created once by js/account.js so the whole site shares one session
  // Read the address before Supabase tidies it. "oauth=1" marks a return from Google.
  var query = new URLSearchParams(location.search);
  var hashParams = new URLSearchParams(location.hash.slice(1));
  var fromOAuth = query.has('oauth');
  var hasRecoveryParam = query.get('type') === 'recovery' || hashParams.get('type') === 'recovery';
  var hasAuthError = !!(query.get('error') || query.get('error_description') || hashParams.get('error') || hashParams.get('error_description'));
  var oauthError = fromOAuth ? (query.get('error_description') || query.get('error') ||
    hashParams.get('error_description') || '') : '';
  if (!sb && configured && window.supabase && window.supabase.createClient) {
    sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
      // PKCE only for social sign-in, so the emailed confirmation and reset links work as before
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: fromOAuth ? 'pkce' : 'implicit' }
    });
    window.VS_SB = sb;
  }
  var sawRecovery = false;
  if (sb) {
    sb.auth.onAuthStateChange(function (ev) { if (ev === 'PASSWORD_RECOVERY') sawRecovery = true; });
  }

  /* ---------- helpers ---------- */
  function setError(input, msg) {
    var err = qs('#' + input.id + '-error');
    input.classList.toggle('invalid', !!msg);
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    if (err) err.textContent = msg || '';
    return !msg;
  }
  function passwordProblem(v) {
    if (v.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Password must contain at least one letter and one number.';
    return '';
  }
  var RULES = {
    name: function (v) { return v.trim().length < 2 ? 'Please enter your full name.' : ''; },
    email: function (v) { v = v.trim(); return !v ? 'Please enter your email address.' : (EMAIL_RE.test(v) ? '' : 'Please enter a valid email address, e.g. name@example.com.'); },
    password: passwordProblem,
    loginPassword: function (v) { return v ? '' : 'Please enter your password.'; }
  };
  function status(form, type, text) {
    var s = qs('.form-status', form);
    s.className = 'form-status ' + type; s.textContent = text; s.hidden = false;
  }
  function busy(form, on, label) {
    var b = qs('button[type="submit"]', form);
    if (!b.getAttribute('data-label')) b.setAttribute('data-label', b.textContent);
    b.disabled = on;
    b.classList.toggle('loading', on);
    b.setAttribute('aria-busy', String(on));
    // Keep the original label in place so the button never grows or shifts while waiting.
    form.setAttribute('aria-busy', String(on));
  }
  function notConfiguredNotice() {
    var n = qs('#auth-config-notice');
    if (n) n.hidden = configured && !!sb ? true : false;
    if (!(configured && sb)) qsa('form button[type="submit"]').forEach(function (b) { b.disabled = true; });
  }
  function friendly(err) {
    var m = (err && err.message || '').toLowerCase();
    /* Email delivery failures: say plainly that nothing was sent. */
    if (m.indexOf('email address not authorized') !== -1 || m.indexOf('error sending') !== -1) return 'We could not send the confirmation email, so your registration was not completed. Please try again later or contact us.';
    if (m.indexOf('email rate limit') !== -1 || m.indexOf('security purposes') !== -1) return 'No email was sent because too many were requested. Please wait a while and try again.';
    if (m.indexOf('invalid login') !== -1) return 'Incorrect email or password.';
    if (m.indexOf('email not confirmed') !== -1) return 'Please verify your email first. Check your inbox for the confirmation link.';
    if (m.indexOf('rate limit') !== -1 || m.indexOf('too many') !== -1) return 'Too many attempts. Please wait a few minutes and try again.';
    if (m.indexOf('failed to fetch') !== -1 || m.indexOf('network') !== -1) return 'Could not reach the server. Check your connection and try again.';
    if (m.indexOf('same password') !== -1) return 'Your new password must be different from the old one.';
    if (m.indexOf('weak') !== -1) return 'That password is too weak. Use at least 8 characters with letters and numbers.';
    return 'Something went wrong. Please try again.';
  }
  function safeNext() {
    var n = new URLSearchParams(location.search).get('next');
    return n === 'dashboard.html' ? n : 'dashboard.html';   // whitelist: no open redirects
  }
  function wire(form, keys) {
    var inputs = {};
    keys.forEach(function (k) { inputs[k.id] = qs('#' + k.id, form); });
    keys.forEach(function (k) {
      var el = inputs[k.id];
      el.addEventListener('blur', function () { setError(el, k.rule(el.value, inputs)); });
      el.addEventListener('input', function () { if (el.classList.contains('invalid')) setError(el, k.rule(el.value, inputs)); });
    });
    return function validateAll() {
      var first = null;
      keys.forEach(function (k) { var el = inputs[k.id]; if (!setError(el, k.rule(el.value, inputs)) && !first) first = el; });
      if (first) first.focus();
      return !first;
    };
  }
  function initPasswordToggles() {
    qsa('.pw-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var input = qs('#' + btn.getAttribute('data-target'));
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
        btn.setAttribute('aria-pressed', String(show));
        btn.setAttribute('aria-label', (show ? 'Hide' : 'Show') + ' password');
      });
    });
  }

  /* ---------- Google (official OAuth through Supabase) ----------
     The visitor signs in on the provider's own site, so this website never sees their password.
     Client secrets live in the Supabase dashboard, never in this code.
     Supabase links a matching verified email to the existing account, so no duplicate is made. */
  var PROVIDERS = { google: 'Google' };
  function socialStatus(text) {
    var s = qs('.social-status');
    s.className = 'form-status social-status error'; s.textContent = text; s.hidden = !text;
  }
  function initSocial() {
    var buttons = qsa('[data-oauth]'); if (!buttons.length) return;
    function lock(on) { buttons.forEach(function (b) { b.disabled = on; }); }
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var provider = btn.getAttribute('data-oauth'), name = PROVIDERS[provider];
        socialStatus('');
        // Buttons stay clickable; without a connection, say so instead of pretending to sign in
        if (!sb) { socialStatus(name + ' sign-in is not connected yet.'); return; }
        if (!/^https?:$/.test(location.protocol)) { socialStatus('Social sign-in only works on a web address (http or https), not a file opened from your computer.'); return; }
        lock(true);
        // Ask Supabase whether this provider is switched on before leaving the page
        fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/auth/v1/settings', { headers: { apikey: CFG.SUPABASE_ANON_KEY } })
          .then(function (res) { if (!res.ok) throw new Error('settings'); return res.json(); })
          .then(function (cfg) {
            if (!cfg.external || !cfg.external[provider]) { lock(false); socialStatus(name + ' sign-in is not set up yet. Please use your email for now.'); return; }
            var client = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { flowType: 'pkce', detectSessionInUrl: false } });
            return client.auth.signInWithOAuth({
              provider: provider,
              options: { redirectTo: location.origin + location.pathname.replace(/[^/]*$/, '') + 'login.html?oauth=1' }
            }).then(function (r) { if (r.error) throw r.error; });
          })
          .catch(function () { lock(false); socialStatus('Could not start ' + name + ' sign-in. Please try again.'); });
      });
    });
    window.addEventListener('pageshow', function () { lock(false); });   // back button from the provider

    if (!sb || !fromOAuth || !qs('#login-form')) return;
    var failed = 'Sign-in was not completed. Please try again, or use your email.';
    if (oauthError) {
      socialStatus(/email/i.test(oauthError) ? 'No email address was shared. Allow access to your email, or register with the form.' : failed);
    } else {
      sb.auth.getSession().then(function (r) { if (!(r.data && r.data.session)) socialStatus(failed); });
    }
  }

  /* ---------- login ---------- */
  function initLogin() {
    var form = qs('#login-form'); if (!form) return;
    if (sb) sb.auth.getSession().then(function (r) { if (r.data && r.data.session) location.replace(safeNext()); });
    var validate = wire(form, [
      { id: 'l-email', rule: RULES.email }, { id: 'l-password', rule: RULES.loginPassword }]);
    // An emailed confirmation link that is expired or already used comes back here with an error
    if (hasAuthError && !fromOAuth) status(form, 'error', 'That confirmation link is invalid or has expired. Try signing in; if your email is still not verified, register again to get a new link.');
    if (new URLSearchParams(location.search).get('registered')) status(form, 'success', 'Account created. Sign in below.');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.getAttribute('aria-busy') === 'true' || !sb) return;
      qs('.form-status', form).hidden = true;
      if (!validate()) return;
      busy(form, true, 'Signing in…');
      sb.auth.signInWithPassword({ email: qs('#l-email').value.trim(), password: qs('#l-password').value })
        .then(function (r) {
          if (r.error) { status(form, 'error', friendly(r.error)); busy(form, false); return; }
          location.replace(safeNext());
        }).catch(function (err) { status(form, 'error', friendly(err)); busy(form, false); });
    });
  }

  /* ---------- register ---------- */
  function initRegister() {
    var form = qs('#register-form'); if (!form) return;
    var validate = wire(form, [
      { id: 'r-name', rule: RULES.name }, { id: 'r-email', rule: RULES.email },
      { id: 'r-password', rule: RULES.password },
      { id: 'r-confirm', rule: function (v, i) { return !v ? 'Please confirm your password.' : (v === i['r-password'].value ? '' : 'Passwords do not match.'); } },
      { id: 'r-terms', rule: function (v, i) { return i['r-terms'].checked ? '' : 'Please accept the privacy terms to continue.'; } }
    ]);
    qs('#r-password').addEventListener('input', function () { var c = qs('#r-confirm'); if (c.value) setError(c, qs('#r-password').value === c.value ? '' : 'Passwords do not match.'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.getAttribute('aria-busy') === 'true' || !sb) return;
      qs('.form-status', form).hidden = true;
      if (!validate()) return;
      busy(form, true, 'Creating account…');
      var signUpOpts = { data: { full_name: qs('#r-name').value.trim() } };
      if (/^https?:$/.test(location.protocol)) {
        signUpOpts.emailRedirectTo = location.origin + location.pathname.replace(/[^/]*$/, '') + 'login.html';
      }
      sb.auth.signUp({
        email: qs('#r-email').value.trim(), password: qs('#r-password').value,
        options: signUpOpts
      }).then(function (r) {
        if (r.error) { status(form, 'error', friendly(r.error)); busy(form, false); return; }
        if (r.data && r.data.session) { location.replace('dashboard.html'); return; }
        // Supabase answers an already-confirmed address with a user that has no identities, and sends nothing
        var ids = r.data && r.data.user && r.data.user.identities;
        if (ids && !ids.length) { status(form, 'error', 'No email was sent. This address may already have an account: please sign in or reset your password.'); busy(form, false); return; }
        form.reset();
        status(form, 'success', 'We have sent a confirmation link to your email. Please check your inbox and confirm your registration.');
        busy(form, false);
      }).catch(function (err) { status(form, 'error', friendly(err)); busy(form, false); });
    });
  }

  /* ---------- forgot password ---------- */
  function initForgot() {
    var form = qs('#forgot-form'); if (!form) return;
    var validate = wire(form, [{ id: 'f-email', rule: RULES.email }]);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.getAttribute('aria-busy') === 'true' || !sb) return;
      qs('.form-status', form).hidden = true;
      if (!validate()) return;
      busy(form, true, 'Sending…');
      var resetOpts = /^https?:$/.test(location.protocol)
        ? { redirectTo: location.origin + location.pathname.replace(/[^/]*$/, '') + 'reset-password.html' }
        : undefined;
      sb.auth.resetPasswordForEmail(qs('#f-email').value.trim(), resetOpts)
        .then(function (r) {
          if (r.error && /rate|fetch|network/i.test(r.error.message || '')) { status(form, 'error', friendly(r.error)); }
          else { status(form, 'success', 'If an account exists for that email, a password reset link is on its way.'); form.reset(); }
          busy(form, false);
        }).catch(function (err) { status(form, 'error', friendly(err)); busy(form, false); });
    });
  }

  /* ---------- reset password (opened from the emailed link) ---------- */
  function initReset() {
    var form = qs('#reset-form'); if (!form || !sb) return;
    var validate = wire(form, [
      { id: 'n-password', rule: RULES.password },
      { id: 'n-confirm', rule: function (v, i) { return !v ? 'Please confirm your password.' : (v === i['n-password'].value ? '' : 'Passwords do not match.'); } }]);
    var ready = false, box = qs('#reset-wrap'), bad = qs('#reset-invalid');
    function show() { ready = true; box.hidden = false; bad.hidden = true; }
    function fail() { if (!ready) { box.hidden = true; bad.hidden = false; } }
    if (hasAuthError) { fail(); }
    else if (sawRecovery) { show(); }
    else {
      sb.auth.onAuthStateChange(function (ev) { if (ev === 'PASSWORD_RECOVERY') show(); });
      if (hasRecoveryParam) {
        sb.auth.getSession().then(function (r) { if (r.data && r.data.session) show(); }).catch(function () {});
      }
      setTimeout(fail, 2500);
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.getAttribute('aria-busy') === 'true') return;
      qs('.form-status', form).hidden = true;
      if (!validate()) return;
      busy(form, true, 'Saving…');
      sb.auth.updateUser({ password: qs('#n-password').value }).then(function (r) {
        if (r.error) { status(form, 'error', friendly(r.error)); busy(form, false); return; }
        status(form, 'success', 'Password updated. Redirecting to your account…');
        setTimeout(function () { location.replace('dashboard.html'); }, 1200);
      }).catch(function (err) { status(form, 'error', friendly(err)); busy(form, false); });
    });
  }

  /* ---------- dashboard ---------- */
  function fmtDate(s) { try { return new Date(s).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return s || ''; } }
  var STATUS = { pending: 'Pending', confirmed: 'Confirmed', cancelled: 'Cancelled', completed: 'Completed', 'new': 'Received', replied: 'Replied', closed: 'Closed' };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function renderList(box, rows, empty, build) {
    box.textContent = '';
    if (!rows.length) { box.appendChild(el('p', 'empty-state', empty)); return; }
    var ul = el('ul', 'record-list');
    rows.forEach(function (r) { ul.appendChild(build(r)); });
    box.appendChild(ul);
  }
  function badge(s) { return el('span', 'status-badge s-' + String(s).replace(/[^a-z]/g, ''), STATUS[s] || s); }

  function initDashboard() {
    var root = qs('#dashboard'); if (!root) return;
    if (!sb) { qs('#dash-loading').hidden = true; return; }
    sb.auth.getSession().then(function (r) {
      var session = r.data && r.data.session;
      if (!session) { location.replace('login.html?next=dashboard.html'); return; }   // UX guard; real protection is RLS
      load(session.user);
    }).catch(function () { location.replace('login.html'); });
    sb.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_OUT' && !window.VS_LEAVING_TO) location.replace('login.html'); });   // account deletion sets VS_LEAVING_TO and navigates itself

    function load(user) {
      qs('#dash-loading').hidden = true; root.hidden = false;
      // Name, photo, email, password and settings are handled by js/account.js
      var bBox = qs('#bookings-box'), eBox = qs('#enquiries-box');
      function fail(box, err) {
        box.textContent = '';
        var m = String((err && err.message) || '').toLowerCase();
        var msg = (m.indexOf('permission denied') !== -1 || String((err && err.code) || '') === '42501')
          ? 'Database permissions need to be updated by the site owner (run supabase/grants-and-rls-fix.sql).'
          : 'We could not load this right now. The database may not be set up yet.';
        box.appendChild(el('p', 'empty-state', msg));
      }
      sb.from('bookings').select('id,destination,travel_date,visitors,status,created_at').eq('user_id', user.id).order('created_at', { ascending: false })
        .then(function (r) {
          if (r.error) return fail(bBox, r.error);
          renderList(bBox, r.data || [], 'You have not requested a tour yet.', function (b) {
            var li = el('li', 'record');
            var top = el('div', 'record-top'); top.appendChild(el('strong', null, b.destination)); top.appendChild(badge(b.status)); li.appendChild(top);
            li.appendChild(el('p', 'record-meta', 'Travel date ' + fmtDate(b.travel_date) + ' · ' + b.visitors + (b.visitors === 1 ? ' visitor' : ' visitors') + ' · requested ' + fmtDate(b.created_at)));
            return li;
          });
        }, function (err) { fail(bBox, err); });
      sb.from('contact_enquiries').select('id,subject,message,status,created_at').eq('user_id', user.id).order('created_at', { ascending: false })
        .then(function (r) {
          if (r.error) return fail(eBox, r.error);
          renderList(eBox, r.data || [], 'You have not sent any enquiries while signed in.', function (q) {
            var li = el('li', 'record');
            var top = el('div', 'record-top'); top.appendChild(el('strong', null, q.subject)); top.appendChild(badge(q.status)); li.appendChild(top);
            li.appendChild(el('p', 'record-meta', 'Sent ' + fmtDate(q.created_at)));
            return li;
          });
        }, function () { fail(eBox); });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initPasswordToggles();
    if (qs('#auth-config-notice')) notConfiguredNotice();
    initLogin(); initSocial(); initRegister(); initForgot(); initReset(); initDashboard();
  });
})();
