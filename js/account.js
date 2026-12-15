/* Visit Salone — header account menu and account management.
   Loaded on every page. Visitors who are not signed in see the site exactly as before
   (the original "Login" link) and nothing extra is downloaded for them.
   When a valid session exists, the Login link is replaced by the member's photo and name,
   with a menu for their account. Data lives in Supabase: the signed-in user's own row in
   public.profiles and their own folder in the "avatars" storage bucket, both protected by
   Row Level Security (see supabase/account-update.sql). */
(function () {
  'use strict';

  var CFG = window.VS_CONFIG || {};
  var LIB_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
  var CACHE_KEY = 'vs-account-cache';
  var BUCKET = 'avatars';
  var AVATAR_SIZE = 384;                       // saved photos are squared to this many pixels
  var MAX_UPLOAD_BYTES = 8 * 1024 * 1024;      // largest original we will open
  var TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var configured = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);

  function qs(s, c) { return (c || document).querySelector(s); }
  function qsa(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function svg(path) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', path); s.appendChild(p);
    return s;
  }
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage blocked: header still works for this page */ } }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  function hasStoredSession() {
    try { return Object.keys(window.localStorage).some(function (k) { return /^sb-.*-auth-token$/.test(k); }); } catch (e) { return false; }
  }

  /* ---------- state ---------- */
  var sb = null;
  var state = { user: null, profile: null, loaded: false };
  var listeners = [];
  function onState(fn) { listeners.push(fn); }
  function emit() { listeners.forEach(function (fn) { try { fn(state); } catch (e) { /* one listener must not break the others */ } }); }

  function firstOf() {
    for (var i = 0; i < arguments.length; i++) { var v = arguments[i]; if (typeof v === 'string' && v.trim()) return v.trim(); }
    return '';
  }
  function displayName(user, profile) {
    var meta = (user && user.user_metadata) || {};
    var emailName = user && user.email ? user.email.split('@')[0] : '';
    return firstOf(profile && profile.full_name, meta.full_name, meta.name, emailName, 'Member');
  }
  function providerAvatarSrc(user) {
    var meta = (user && user.user_metadata) || {};
    var ext = firstOf(meta.avatar_url, meta.picture);        // photo supplied by the sign-in provider
    return /^https:\/\//i.test(ext) ? ext : '';
  }
  function avatarSrc(user, profile) {
    if (profile && profile.avatar_path && sb) {
      var r = sb.storage.from(BUCKET).getPublicUrl(profile.avatar_path);
      if (r && r.data && r.data.publicUrl) return r.data.publicUrl;
    }
    return providerAvatarSrc(user);
  }
  function initials(name) {
    var parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    var a = parts[0].charAt(0), b = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
    return (a + b).toUpperCase();
  }
  /* A round photo, or the member's initials when there is no photo (or it cannot load). */
  function paintAvatar(box, name, src, profile, providerSrc) {
    box.textContent = '';
    var fallback = function () { box.textContent = ''; box.appendChild(el('span', 'avatar-initials', initials(name))); };
    if (!src) src = providerSrc || '';
    if (!src) { fallback(); return; }
    var img = new Image(), triedSignedUrl = false, triedProvider = false;
    img.alt = ''; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', function () {
      /* Try the signed storage URL first; if the saved avatar path is stale or
         inaccessible, use the same provider photo shown in the account menu. */
      if (!triedSignedUrl && profile && profile.avatar_path && sb) {
        triedSignedUrl = true;
        sb.storage.from(BUCKET).createSignedUrl(profile.avatar_path, 3600).then(function (r) {
          if (r && !r.error && r.data && r.data.signedUrl) img.src = r.data.signedUrl;
          else if (providerSrc && !triedProvider) { triedProvider = true; img.src = providerSrc; }
          else fallback();
        }).catch(function () {
          if (providerSrc && !triedProvider) { triedProvider = true; img.src = providerSrc; }
          else fallback();
        });
        return;
      }
      if (providerSrc && !triedProvider && src !== providerSrc) { triedProvider = true; img.src = providerSrc; return; }
      fallback();
    });
    img.src = src;
    box.appendChild(img);
  }

  /* ---------- the Supabase client (shared with auth.js) ---------- */
  function makeClient() {
    if (sb || !window.supabase || !window.supabase.createClient) return sb;
    var fromOAuth = new URLSearchParams(location.search).has('oauth');
    sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
      // PKCE only for social sign-in, so emailed confirmation and reset links keep working
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: fromOAuth ? 'pkce' : 'implicit' }
    });
    window.VS_SB = sb;
    return sb;
  }
  var libPromise = null;
  function ensureLib() {
    if (window.supabase) return Promise.resolve();
    if (libPromise) return libPromise;
    libPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = LIB_URL; s.async = true;
      s.onload = resolve; s.onerror = function () { libPromise = null; reject(new Error('lib')); };
      document.head.appendChild(s);
    });
    return libPromise;
  }

  /* ---------- profile data ---------- */
  function loadProfile(user) {
    return sb.from('profiles').select('full_name,avatar_path,notify_emails').eq('id', user.id).maybeSingle()
      .then(function (r) { return r.error ? null : r.data; }, function () { return null; });
  }
  function setSession(user) {
    var changedUser = !state.user || state.user.id !== user.id;
    state.user = user;
    if (changedUser) state.profile = null;
    render();                                   // show what we know straight away (name from the account itself)
    return loadProfile(user).then(function (p) {
      if (!state.user || state.user.id !== user.id) return;       // signed out or switched while loading
      state.profile = p; state.loaded = true; saveCache(); render(); emit();
    });
  }
  function clearSession() {
    state.user = null; state.profile = null; state.loaded = false;
    lsDel(CACHE_KEY);
    render(); emit();
  }
  function saveCache() {
    if (!state.user) return;
    lsSet(CACHE_KEY, JSON.stringify({
      uid: state.user.id, name: displayName(state.user, state.profile),
      email: state.user.email || '', src: avatarSrc(state.user, state.profile)
    }));
  }
  function readCache() {
    try { var c = JSON.parse(lsGet(CACHE_KEY) || 'null'); return c && c.uid && c.name ? c : null; } catch (e) { return null; }
  }

  /* ---------- header ---------- */
  var slot = null;          // the <li> that holds the account menu
  var loginItem = null;     // the original <li> holding the Login link
  var menuOpen = false;

  function findLoginItem() {
    var a = qs('.nav-list a[data-auth-link]');
    return a ? a.closest('li') : null;
  }
  /* what to show: the live user, or (for an instant first paint on return visits) the cached name */
  function current() {
    if (state.user) return { name: displayName(state.user, state.profile), email: state.user.email || '', src: avatarSrc(state.user, state.profile) };
    if (hasStoredSession()) { var c = readCache(); if (c) return { name: c.name, email: c.email, src: c.src }; }
    return null;
  }
  function render() {
    loginItem = loginItem || findLoginItem();
    if (!loginItem) return;
    var who = current();
    if (!who) { if (slot) { slot.remove(); slot = null; menuOpen = false; } loginItem.hidden = false; return; }
    loginItem.hidden = true;
    if (!slot) { slot = buildMenu(); loginItem.parentNode.insertBefore(slot, loginItem.nextSibling); }
    fillMenu(who);
  }

  function buildMenu() {
    var li = el('li', 'nav-account');
    var btn = el('button', 'account-btn'); btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'account-menu');
    btn.appendChild(el('span', 'avatar avatar-sm'));
    btn.appendChild(el('span', 'account-name'));
    var chev = svg('m6 9 6 6 6-6'); chev.setAttribute('class', 'account-chevron'); btn.appendChild(chev);

    var menu = el('div', 'account-menu'); menu.id = 'account-menu'; menu.hidden = true;
    var head = el('div', 'account-menu-head');
    head.appendChild(el('span', 'avatar avatar-md'));
    var who = el('div', 'account-menu-who');
    who.appendChild(el('strong', 'account-menu-name')); who.appendChild(el('span', 'account-menu-email'));
    head.appendChild(who); menu.appendChild(head);

    var list = el('ul', 'account-menu-list');
    [['My account', 'dashboard.html'], ['Edit profile', 'dashboard.html#profile'], ['Email and password', 'dashboard.html#email'], ['Account settings', 'dashboard.html#settings']]
      .forEach(function (x) { var i = el('li'); var a = el('a', null, x[0]); a.href = x[1]; i.appendChild(a); list.appendChild(i); });
    menu.appendChild(list);
    var out = el('button', 'account-logout', 'Log out'); out.type = 'button'; out.setAttribute('data-logout', '');
    menu.appendChild(out);
    li.appendChild(btn); li.appendChild(menu);

    btn.addEventListener('click', function () { toggleMenu(!menuOpen); });
    li.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) { toggleMenu(false); btn.focus(); } });
    li.addEventListener('focusout', function (e) { if (menuOpen && e.relatedTarget && !li.contains(e.relatedTarget)) toggleMenu(false); });
    return li;
  }
  function toggleMenu(open) {
    if (!slot) return;
    menuOpen = open;
    qs('.account-btn', slot).setAttribute('aria-expanded', String(open));
    qs('.account-menu', slot).hidden = !open;
    slot.classList.toggle('open', open);
  }
  function fillMenu(who) {
    var btn = qs('.account-btn', slot);
    if (qs('.account-name', slot).textContent !== who.name) qs('.account-name', slot).textContent = who.name;
    btn.setAttribute('aria-label', 'Account menu for ' + who.name);
    qs('.account-menu-name', slot).textContent = who.name;
    qs('.account-menu-email', slot).textContent = who.email;
    var key = who.name + '|' + who.src;
    if (slot.getAttribute('data-paint') !== key) {
      slot.setAttribute('data-paint', key);
      qsa('.avatar', slot).forEach(function (b) { paintAvatar(b, who.name, who.src, state.profile, state.user ? providerAvatarSrc(state.user) : who.src); });
    }
    var onAccountPage = /(^|\/)dashboard\.html$/.test(location.pathname);
    if (onAccountPage) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
  }
  document.addEventListener('click', function (e) { if (menuOpen && slot && !slot.contains(e.target)) toggleMenu(false); });

  /* ---------- log out ---------- */
  function logOut(btn) {
    if (!sb) return;
    if (btn) btn.disabled = true;
    sb.auth.signOut().then(function (r) {
      if (r && r.error) return sb.auth.signOut({ scope: 'local' });      // could not reach the server: still end this browser's session
    }).catch(function () { return sb.auth.signOut({ scope: 'local' }); })
      .then(function () { toggleMenu(false); clearSession(); if (btn) btn.disabled = false; });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-logout]');
    if (b) { e.preventDefault(); logOut(b); }
  });

  /* ---------- start up ---------- */
  // Auth pages load the Supabase library themselves; create the shared client now so auth.js can reuse it.
  if (configured && window.supabase) makeClient();
  var started = false;
  function start() {
    if (!sb || started) return;
    started = true;
    sb.auth.onAuthStateChange(function (event, session) {
      // Never call Supabase from inside this callback directly; hand off to the next tick.
      setTimeout(function () {
        if (event === 'SIGNED_OUT') { clearSession(); return; }
        if (!session || !session.user) return;
        if (event === 'USER_UPDATED') { setSession(session.user); return; }
        if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
          if (!state.loaded || !state.user || state.user.id !== session.user.id) setSession(session.user);
        }
      }, 0);
    });
    sb.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session;
      if (s && s.user) { if (!state.loaded) setSession(s.user); } else if (!state.user) { clearSession(); }
    }).catch(function () { /* offline: keep what is shown; the next successful call corrects it */ });
  }
  function boot() {
    render();                                    // instant paint from the cache on return visits
    if (!configured) { return; }
    if (sb) { start(); return; }
    if (hasStoredSession()) {
      ensureLib().then(function () { makeClient(); start(); }, function () { /* library blocked or offline: keep Login/cached view */ });
    } else {
      lsDel(CACHE_KEY);
    }
  }
  // Another tab signed in or out: follow it here without a refresh.
  function syncFromStorage() {
    sb.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session;
      if (s && s.user) { if (!state.user || state.user.id !== s.user.id) setSession(s.user); }
      else if (state.user) { clearSession(); }
    }).catch(function () {});
  }
  window.addEventListener('storage', function (e) {
    if (!configured || !e.key || !/^sb-.*-auth-token$/.test(e.key)) return;
    if (sb) { syncFromStorage(); return; }
    if (e.newValue) ensureLib().then(function () { makeClient(); start(); }, function () {});
  });
  // Back/forward cache: a page restored from history may show an outdated header.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && sb) sb.auth.getSession().then(function (r) {
      var s = r && r.data && r.data.session; if (s && s.user) setSession(s.user); else clearSession();
    });
  });

  function ensureClient() {
    if (!configured) return Promise.resolve(null);
    if (sb) return Promise.resolve(sb);
    return ensureLib().then(function () {
      makeClient();
      if (sb) start();
      return sb;
    });
  }

  /* Make the pieces available to auth.js, forms.js and the account page. */
  window.VS_ACCOUNT = { state: state, onState: onState, getClient: ensureClient, refresh: function () { return state.user ? setSession(state.user) : Promise.resolve(); } };

  /* =====================================================================
     Account page (dashboard.html)
     ===================================================================== */
  function fmtDate(s) { try { return new Date(s).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return s || ''; } }
  function setError(input, msg) {
    var err = qs('#' + input.id + '-error');
    input.classList.toggle('invalid', !!msg);
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    if (err) err.textContent = msg || '';
    return !msg;
  }
  function status(box, type, text) { box.className = 'form-status ' + type; box.textContent = text; box.hidden = !text; }
  function busy(form, on, label) {
    var b = qs('button[type="submit"]', form);
    if (!b.getAttribute('data-label')) b.setAttribute('data-label', b.textContent);
    b.disabled = on;
    b.classList.toggle('loading', on);
    b.setAttribute('aria-busy', String(on));
    // Preserve the button's original text and dimensions during account updates.
    form.setAttribute('aria-busy', String(on));
  }
  function passwordProblem(v) {
    if (v.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Password must contain at least one letter and one number.';
    return '';
  }
  function friendly(err, fallback) {
    var m = String((err && err.message) || '').toLowerCase();
    if (m.indexOf('fetch') !== -1 || m.indexOf('network') !== -1) return 'Could not reach the server. Check your connection and try again.';
    if (m.indexOf('rate limit') !== -1 || m.indexOf('too many') !== -1 || m.indexOf('security purposes') !== -1) return 'Too many attempts. Please wait a few minutes and try again.';
    if (m.indexOf('same password') !== -1 || m.indexOf('different from the old') !== -1) return 'Your new password must be different from the old one.';
    if (m.indexOf('already') !== -1 && m.indexOf('registered') !== -1) return 'That email address is already in use.';
    if (m.indexOf('weak') !== -1) return 'That password is too weak. Use at least 8 characters with letters and numbers.';
    if (m.indexOf('permission denied') !== -1 || String((err && err.code) || '') === '42501') return 'Database permissions need to be updated by the site owner (run supabase/grants-and-rls-fix.sql).';
    if (m.indexOf('column') !== -1 || m.indexOf('schema cache') !== -1 || m.indexOf('bucket') !== -1 || m.indexOf('not found') !== -1) return 'The account database has not been updated yet. The site owner needs to run supabase/account-update.sql.';
    return fallback;
  }
  function hasPasswordLogin(user) {
    var ids = user.identities;
    if (Array.isArray(ids) && ids.length) return ids.some(function (i) { return i.provider === 'email'; });
    var p = user.app_metadata && user.app_metadata.provider;
    return !p || p === 'email';
  }
  function providerLabel(user) {
    var p = (user.app_metadata && user.app_metadata.provider) || '';
    return p ? p.charAt(0).toUpperCase() + p.slice(1) : 'your sign-in provider';
  }

  function initAccountPage() {
    var root = qs('#dashboard'); if (!root) return;
    var painted = false;

    function fillSummary() {
      var u = state.user; if (!u) return;
      var name = displayName(u, state.profile);
      var src = avatarSrc(u, state.profile);
      qs('#d-name').textContent = name;
      qs('#d-email').textContent = u.email || '';
      qs('#d-since').textContent = fmtDate(u.created_at);
      paintAvatar(qs('#acc-avatar'), name, src, state.profile, providerAvatarSrc(u));
      qs('#avatar-remove').hidden = !(state.profile && state.profile.avatar_path);
      if (document.activeElement !== qs('#p-name')) qs('#p-name').value = firstOf(state.profile && state.profile.full_name, name);
      var pwOk = hasPasswordLogin(u);
      qs('#e-email').value = u.email || '';
      qs('#e-email').disabled = !pwOk; qs('#email-form button[type="submit"]').disabled = !pwOk;
      qs('#email-social').hidden = pwOk; qs('#email-pending').hidden = !u.new_email;
      if (u.new_email) qs('#email-pending').textContent = 'A change to ' + u.new_email + ' is waiting for confirmation. Open the link we emailed to finish it.';
      qs('#password-form').hidden = !pwOk;
      qs('#password-social').hidden = pwOk;
      if (!pwOk) qs('#password-social').textContent = 'You sign in with ' + providerLabel(u) + ', so your password is managed there. Nothing to change here.';
      if (!pwOk) qs('#email-social').textContent = 'Your email address comes from ' + providerLabel(u) + ' and cannot be changed here.';
      if (state.profile) qs('#s-notify').checked = !!state.profile.notify_emails;
      painted = true;
    }
    onState(fillSummary);
    if (state.user) fillSummary();

    /* -- name -- */
    var pf = qs('#profile-form');
    pf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (pf.getAttribute('aria-busy') === 'true' || !state.user) return;
      var box = qs('.form-status', pf), input = qs('#p-name'), name = input.value.trim().replace(/\s+/g, ' ');
      status(box, 'success', '');
      if (!setError(input, name.length < 2 ? 'Please enter your full name.' : (name.length > 120 ? 'Please use 120 characters or fewer.' : ''))) { input.focus(); return; }
      busy(pf, true, 'Saving…');
      var uid = state.user.id;
      Promise.all([
        sb.from('profiles').update({ full_name: name }).eq('id', uid).select('full_name'),
        sb.auth.updateUser({ data: { full_name: name } })
      ]).then(function (rs) {
        var saved = !rs[0].error && rs[0].data && rs[0].data.length;
        if (!saved || rs[1].error) { status(box, 'error', friendly(rs[0].error || rs[1].error, 'Your name could not be saved. Please try again.')); return; }
        state.profile = Object.assign({}, state.profile, { full_name: name });
        if (rs[1].data && rs[1].data.user) state.user = rs[1].data.user;
        saveCache(); render(); emit();
        status(box, 'success', 'Your name has been updated.');
      }).catch(function (err) { status(box, 'error', friendly(err, 'Your name could not be saved. Please try again.')); })
        .then(function () { busy(pf, false); });
    });
    qs('#p-name').addEventListener('input', function () { if (this.classList.contains('invalid')) setError(this, ''); });

    /* -- email -- */
    var ef = qs('#email-form');
    ef.addEventListener('submit', function (e) {
      e.preventDefault();
      if (ef.getAttribute('aria-busy') === 'true' || !state.user) return;
      var box = qs('.form-status', ef), input = qs('#e-email'), val = input.value.trim().toLowerCase();
      status(box, 'success', '');
      var problem = !val ? 'Please enter your email address.' : (!EMAIL_RE.test(val) ? 'Please enter a valid email address, e.g. name@example.com.' : (val === String(state.user.email || '').toLowerCase() ? 'That is already your email address.' : ''));
      if (!setError(input, problem)) { input.focus(); return; }
      busy(ef, true, 'Sending…');
      sb.auth.updateUser({ email: val }, { emailRedirectTo: location.origin + location.pathname.replace(/[^/]*$/, '') + 'dashboard.html' })
        .then(function (r) {
          if (r.error) { status(box, 'error', friendly(r.error, 'Your email could not be updated. Please try again.')); return; }
          if (r.data && r.data.user) { state.user = r.data.user; fillSummary(); }
          status(box, 'success', 'Almost done. We sent a confirmation link to ' + val + '. Your email changes once you open it. You may also be asked to confirm from your current address.');
        }).catch(function (err) { status(box, 'error', friendly(err, 'Your email could not be updated. Please try again.')); })
        .then(function () { busy(ef, false); });
    });
    qs('#e-email').addEventListener('input', function () { if (this.classList.contains('invalid')) setError(this, ''); });

    /* -- password (asks for the current one first) -- */
    var pwf = qs('#password-form');
    var pwRules = {
      'c-password': function (v) { return v ? '' : 'Please enter your current password.'; },
      'n-password': function (v) { return passwordProblem(v) || (v === qs('#c-password').value ? 'Your new password must be different from the current one.' : ''); },
      'n-confirm': function (v) { return !v ? 'Please confirm your new password.' : (v === qs('#n-password').value ? '' : 'Passwords do not match.'); }
    };
    Object.keys(pwRules).forEach(function (id) {
      var i = qs('#' + id);
      i.addEventListener('blur', function () { setError(i, pwRules[id](i.value)); });
      i.addEventListener('input', function () { if (i.classList.contains('invalid')) setError(i, pwRules[id](i.value)); });
    });
    pwf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (pwf.getAttribute('aria-busy') === 'true' || !state.user) return;
      var box = qs('.form-status', pwf), first = null;
      status(box, 'success', '');
      Object.keys(pwRules).forEach(function (id) { var i = qs('#' + id); if (!setError(i, pwRules[id](i.value)) && !first) first = i; });
      if (first) { first.focus(); return; }
      busy(pwf, true, 'Updating…');
      var cur = qs('#c-password'), next = qs('#n-password').value;
      sb.auth.signInWithPassword({ email: state.user.email, password: cur.value }).then(function (r) {
        if (r.error) {
          if (/invalid login/i.test(r.error.message || '')) { setError(cur, 'That is not your current password.'); cur.focus(); }
          else status(box, 'error', friendly(r.error, 'Your password could not be updated. Please try again.'));
          return;
        }
        return sb.auth.updateUser({ password: next }).then(function (u) {
          if (u.error) { status(box, 'error', friendly(u.error, 'Your password could not be updated. Please try again.')); return; }
          pwf.reset(); status(box, 'success', 'Your password has been changed.');
        });
      }).catch(function (err) { status(box, 'error', friendly(err, 'Your password could not be updated. Please try again.')); })
        .then(function () { busy(pwf, false); });
    });

    /* -- profile photo -- */
    var fileIn = qs('#avatar-input'), abox = qs('#avatar-status');
    qs('#avatar-change').addEventListener('click', function () { fileIn.click(); });
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0]; fileIn.value = '';
      if (!f || !state.user) return;
      if (TYPES.indexOf(f.type) === -1) { status(abox, 'error', 'Please choose a JPG, PNG or WebP photo.'); return; }
      if (f.size > MAX_UPLOAD_BYTES) { status(abox, 'error', 'That photo is too large. Please choose one under 8 MB.'); return; }
      uploadAvatar(f);
    });
    function photoBusy(on) { qs('#avatar-change').disabled = on; qs('#avatar-remove').disabled = on; qs('#acc-avatar').classList.toggle('is-busy', on); }
    function squarePhoto(file) {
      return new Promise(function (resolve, reject) {
        var url = URL.createObjectURL(file), img = new Image();
        img.onload = function () {
          try {
            var w = img.naturalWidth, h = img.naturalHeight, side = Math.min(w, h);
            var c = document.createElement('canvas'); c.width = c.height = AVATAR_SIZE;
            var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
            ctx.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
            c.toBlob(function (b) { URL.revokeObjectURL(url); b ? resolve(b) : reject(new Error('blob')); }, 'image/jpeg', 0.86);
          } catch (e) { URL.revokeObjectURL(url); reject(e); }
        };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
        img.src = url;
      });
    }
    /* Resolves only once the stored photo can really be loaded back (public URL, else signed URL). */
    function canLoad(url) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.onload = resolve; img.onerror = function () { reject(new Error('retrieve')); };
        img.src = url;
      });
    }
    function checkStored(path) {
      return canLoad(sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl).catch(function () {
        return sb.storage.from(BUCKET).createSignedUrl(path, 60).then(function (r) {
          if (r.error || !r.data || !r.data.signedUrl) throw new Error('retrieve');
          return canLoad(r.data.signedUrl);
        });
      });
    }
    function uploadAvatar(file) {
      status(abox, 'success', ''); photoBusy(true);
      var uid = state.user.id, oldPath = state.profile && state.profile.avatar_path, path = uid + '/avatar-' + Date.now() + '.jpg';
      squarePhoto(file).then(function (blob) {
        return sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
      }).then(function (up) {
        if (up.error) throw up.error;
        return checkStored(path).catch(function (e) { sb.storage.from(BUCKET).remove([path]); throw e; });
      }).then(function () {
        return sb.from('profiles').update({ avatar_path: path }).eq('id', uid).select('avatar_path').then(function (r) {
          if (r.error || !r.data || !r.data.length) {
            sb.storage.from(BUCKET).remove([path]);                      // do not leave an unused file behind
            throw r.error || new Error('column');
          }
          state.profile = Object.assign({}, state.profile, { avatar_path: path });
          if (oldPath && oldPath !== path) sb.storage.from(BUCKET).remove([oldPath]);
          saveCache(); render(); emit();
          status(abox, 'success', 'Your profile photo has been updated.');
        });
      }).catch(function (err) {
        status(abox, 'error', err && err.message === 'decode' ? 'That image could not be read. Please try another photo.' : err && err.message === 'retrieve' ? 'Your photo was uploaded but could not be loaded back, so it was not saved. Please try again.' : friendly(err, 'Your photo could not be uploaded. Please try again.'));
      }).then(function () { photoBusy(false); });
    }
    qs('#avatar-remove').addEventListener('click', function () {
      var p = state.profile && state.profile.avatar_path; if (!p || !state.user) return;
      status(abox, 'success', ''); photoBusy(true);
      sb.from('profiles').update({ avatar_path: null }).eq('id', state.user.id).select('avatar_path').then(function (r) {
        if (r.error || !r.data || !r.data.length) throw r.error || new Error('column');
        sb.storage.from(BUCKET).remove([p]);
        state.profile = Object.assign({}, state.profile, { avatar_path: null });
        saveCache(); render(); emit();
        status(abox, 'success', 'Your profile photo has been removed.');
      }).catch(function (err) { status(abox, 'error', friendly(err, 'Your photo could not be removed. Please try again.')); })
        .then(function () { photoBusy(false); });
    });

    /* -- settings -- */
    var sf = qs('#settings-form');
    sf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sf.getAttribute('aria-busy') === 'true' || !state.user) return;
      var box = qs('.form-status', sf), on = qs('#s-notify').checked;
      status(box, 'success', ''); busy(sf, true, 'Saving…');
      sb.from('profiles').update({ notify_emails: on }).eq('id', state.user.id).select('notify_emails').then(function (r) {
        if (r.error || !r.data || !r.data.length) { status(box, 'error', friendly(r.error, 'Your settings could not be saved. Please try again.')); return; }
        state.profile = Object.assign({}, state.profile, { notify_emails: on });
        status(box, 'success', 'Your settings have been saved.');
      }).catch(function (err) { status(box, 'error', friendly(err, 'Your settings could not be saved. Please try again.')); })
        .then(function () { busy(sf, false); });
    });

    /* -- delete account (must type DELETE) -- */
    var df = qs('#delete-form');
    df.addEventListener('submit', function (e) {
      e.preventDefault();
      if (df.getAttribute('aria-busy') === 'true' || !state.user) return;
      var box = qs('.form-status', df), input = qs('#x-confirm');
      status(box, 'error', '');
      if (!setError(input, input.value.trim() !== 'DELETE' ? 'Type DELETE in capital letters to confirm.' : '')) { input.focus(); return; }
      busy(df, true, 'Deleting…');
      var uid = state.user.id;
      sb.storage.from(BUCKET).list(uid).then(function (l) {
        var files = (l.data || []).map(function (f) { return uid + '/' + f.name; });
        return files.length ? sb.storage.from(BUCKET).remove(files) : null;
      }).then(function () { return sb.rpc('delete_my_account'); }).then(function (r) {
        if (r.error) throw r.error;
        window.VS_LEAVING_TO = 'index.html';
        return sb.auth.signOut({ scope: 'local' }).catch(function () {});
      }).then(function () { clearSession(); location.replace('index.html'); })
        .catch(function (err) { status(box, 'error', friendly(err, 'Your account could not be deleted. Please try again or contact us.')); busy(df, false); });
    });
    qs('#x-confirm').addEventListener('input', function () { if (this.classList.contains('invalid')) setError(this, ''); });

    /* jump to the section named in the address (e.g. dashboard.html#email) once the page is shown */
    onState(function () {
      if (!painted || !location.hash || root.getAttribute('data-jumped')) return;
      var t = qs(location.hash); if (t) { root.setAttribute('data-jumped', '1'); t.scrollIntoView(); }
    });
  }

  document.addEventListener('DOMContentLoaded', function () { boot(); initAccountPage(); });
})();
