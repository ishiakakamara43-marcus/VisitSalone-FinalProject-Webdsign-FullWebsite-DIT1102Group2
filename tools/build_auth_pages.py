"""Generates login/register/forgot/reset/dashboard pages using the shared
header/footer from contact.html. Run from project root:
python3 tools/build_auth_pages.py"""
import re, pathlib
src = pathlib.Path('contact.html').read_text()
header = re.search(r'<header class="site-header">.*?</header>', src, re.S).group(0)
footer = re.search(r'<footer class="site-footer">.*?</footer>', src, re.S).group(0)
header = header.replace(' aria-current="page"', '')

def hdr(active):
    h = header
    if active == 'dashboard':
        h = re.sub(r'<li><a href="login.html"[^>]*>Login</a></li>', '<li><a href="dashboard.html" data-auth-link aria-current="page">My Account</a></li>', h)
    elif active == 'login':
        h = re.sub(r'<li><a href="login.html"([^>]*)>', r'<li><a href="login.html"\1 aria-current="page">', h)
    return h

NOTICE = '''<div class="notice" id="auth-config-notice" role="alert" hidden>
  <strong>Accounts are not connected yet.</strong> The site owner needs to add the Supabase URL and anon key in <code>js/config.js</code>. Nothing you type here is sent anywhere until then.
</div>'''
STATUS = '<p class="form-status" role="status" aria-live="polite" hidden></p>'

def field(id, label, type='text', extra='', auto=''):
    return f'''<div class="form-field">
          <label for="{id}">{label}</label>
          <input type="{type}" id="{id}" name="{id}" {auto} aria-describedby="{id}-error" {extra} required>
          <p class="field-error" id="{id}-error"></p>
        </div>'''
def pw(id, label, auto):
    return f'''<div class="form-field">
          <label for="{id}">{label}</label>
          <div class="pw-wrap">
            <input type="password" id="{id}" name="{id}" autocomplete="{auto}" aria-describedby="{id}-error" required>
            <button type="button" class="pw-toggle" data-target="{id}" aria-label="Show password" aria-pressed="false">Show</button>
          </div>
          <p class="field-error" id="{id}-error"></p>
        </div>'''

def page(fname, title, desc, h1, sub, body, active, narrow=True, banner=''):
    wrapper_open = '<section class="container auth-section"><div class="auth-card">' if narrow else ''
    wrapper_close = '</div></section>' if narrow else ''
    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} | Visit Salone</title>
  <meta name="description" content="{desc}">
  <meta name="robots" content="noindex">
  <link rel="icon" href="favicon.ico" sizes="48x48">
  <link rel="icon" href="favicon.png" type="image/png" sizes="192x192">
  <meta name="theme-color" content="#123F32">
  <link rel="stylesheet" href="css/style.css">
  <script src="js/logo-config.js" defer></script>
  <script src="js/logo.js" defer></script>
  <script src="js/config.js" defer></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js" defer></script>
  <script src="js/script.js" defer></script>
  <script src="js/account.js" defer></script>
  <script src="js/auth.js" defer></script>
</head>
<body>
{hdr(active)}

<main id="main">
<section class="page-head{' ' + banner if banner else ''}">
  <div class="container">
    <h1{' id="greeting"' if active=='dashboard' else ''}>{h1}</h1>
    <p>{sub}</p>
  </div>
</section>
{wrapper_open}
{NOTICE}
{body}
{wrapper_close}
</main>

{footer}
</body>
</html>
'''
    pathlib.Path(fname).write_text(html)

page('login.html', 'Sign In', 'Sign in to your Visit Salone account to view your tour requests and enquiries.',
     'Sign In', 'Welcome back. Sign in to manage your tour requests.',
f'''<form id="login-form" novalidate>
        {field('l-email','Email address','email','placeholder="you@example.com"','autocomplete="email"')}
        {pw('l-password','Password','current-password')}
        <p class="form-aside"><a href="forgot-password.html">Forgot your password?</a></p>
        <button class="btn" type="submit">Sign In</button>
        {STATUS}
      </form>
      <div class="social-auth">
        <p class="social-divider"><span>or</span></p>
        <button type="button" class="social-btn google" data-oauth="google"><svg aria-hidden="true" focusable="false" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>Continue with Google</span></button>
        <button type="button" class="social-btn facebook" data-oauth="facebook"><svg aria-hidden="true" focusable="false" stroke="currentColor" fill="currentColor" stroke-width="0" role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"></path></svg><span>Continue with Facebook</span></button>
        <p class="social-note">By continuing with Google or Facebook, you agree that Visit Salone may store your name and email to run your account.</p>
        <p class="form-status social-status" role="status" aria-live="polite" hidden></p>
      </div>
      <p class="auth-switch">New to Visit Salone? <a href="register.html">Create an account</a></p>''', 'login', banner='login-head')

page('register.html', 'Create Account', 'Create a free Visit Salone account to request tours and track your bookings.',
     'Create Your Account', 'Register to request tours and track your bookings.',
f'''<form id="register-form" novalidate>
        {field('r-name','Full name','text','','autocomplete="name"')}
        {field('r-email','Email address','email','placeholder="you@example.com"','autocomplete="email"')}
        {pw('r-password','Password','new-password')}
        <p class="field-hint">At least 8 characters, with letters and numbers.</p>
        {pw('r-confirm','Confirm password','new-password')}
        <div class="form-field check-field">
          <label class="check"><input type="checkbox" id="r-terms" name="r-terms" aria-describedby="r-terms-error" required>
            <span>I agree that Visit Salone may store my name and email to run my account and answer my requests.</span></label>
          <p class="field-error" id="r-terms-error"></p>
        </div>
        <button class="btn btn-gold" type="submit">Create Account</button>
        {STATUS}
      </form>
      <div class="social-auth">
        <p class="social-divider"><span>or</span></p>
        <button type="button" class="social-btn google" data-oauth="google"><svg aria-hidden="true" focusable="false" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>Sign up with Google</span></button>
        <button type="button" class="social-btn facebook" data-oauth="facebook"><svg aria-hidden="true" focusable="false" stroke="currentColor" fill="currentColor" stroke-width="0" role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"></path></svg><span>Sign up with Facebook</span></button>
        <p class="social-note">By continuing with Google or Facebook, you agree that Visit Salone may store your name and email to run your account.</p>
        <p class="form-status social-status" role="status" aria-live="polite" hidden></p>
      </div>
      <p class="auth-switch">Already registered? <a href="login.html">Sign in</a></p>''', 'login', banner='register-head')

page('forgot-password.html', 'Forgot Password', 'Request a password reset link for your Visit Salone account.',
     'Reset Your Password', 'Enter your email and we will send you a reset link.',
f'''<form id="forgot-form" novalidate>
        {field('f-email','Email address','email','placeholder="you@example.com"','autocomplete="email"')}
        <button class="btn" type="submit">Send Reset Link</button>
        {STATUS}
      </form>
      <p class="auth-switch"><a href="login.html">Back to sign in</a></p>''', 'login', banner='reset-head')

page('reset-password.html', 'Choose New Password', 'Choose a new password for your Visit Salone account.',
     'Choose a New Password', 'Enter and confirm your new password.',
f'''<div id="reset-wrap" hidden>
      <form id="reset-form" novalidate>
        {pw('n-password','New password','new-password')}
        <p class="field-hint">At least 8 characters, with letters and numbers.</p>
        {pw('n-confirm','Confirm new password','new-password')}
        <button class="btn" type="submit">Update Password</button>
        {STATUS}
      </form>
      </div>
      <div id="reset-invalid" hidden>
        <p class="form-status error">This reset link is invalid or has expired.</p>
        <p class="auth-switch"><a href="forgot-password.html">Request a new link</a></p>
      </div>''', 'login', banner='reset-head')

page('dashboard.html', 'My Account', 'Your Visit Salone account: profile, tour requests and enquiries.',
     'My Account', 'Your profile, tour requests and enquiries.',
f'''<div class="container dash-wrap">
  <p id="dash-loading" class="empty-state">Loading your account…</p>
  <div id="dashboard" class="dash-grid" hidden>
    <aside class="contact-card acc-summary" aria-labelledby="h-profile">
      <div class="acc-avatar-wrap"><span id="acc-avatar" class="avatar avatar-xl" aria-hidden="true"></span></div>
      <h2 id="h-profile" class="acc-name"><span id="d-name"></span></h2>
      <p class="acc-email" id="d-email"></p>
      <p class="acc-since">Member since <span id="d-since"></span></p>
      <div class="acc-photo-actions">
        <input type="file" id="avatar-input" accept="image/jpeg,image/png,image/webp" hidden>
        <button class="btn btn-sm" type="button" id="avatar-change">Change photo</button>
        <button class="btn btn-sm btn-outline" type="button" id="avatar-remove" hidden>Remove photo</button>
      </div>
      <p class="form-status" id="avatar-status" role="status" aria-live="polite" hidden></p>
      <hr class="divider">
      <button class="btn btn-outline" type="button" data-logout>Log Out</button>
    </aside>
    <div class="dash-col">
      <section class="contact-card" id="profile" aria-labelledby="h-name">
        <h2 id="h-name">Profile</h2>
        <p class="acc-section-lead">This is the name shown in the header and on your account.</p>
        <form id="profile-form" novalidate>
          <div class="form-field">
            <label for="p-name">Account name</label>
            <input type="text" id="p-name" name="p-name" autocomplete="name" maxlength="120" aria-describedby="p-name-error" required>
            <p class="field-error" id="p-name-error"></p>
          </div>
          <button class="btn btn-sm" type="submit">Save Name</button>
          {STATUS}
        </form>
      </section>
      <section class="contact-card" id="email" aria-labelledby="h-email">
        <h2 id="h-email">Email address</h2>
        <p class="notice" id="email-pending" hidden></p>
        <p class="acc-hint" id="email-social" hidden></p>
        <form id="email-form" novalidate>
          <div class="form-field">
            <label for="e-email">Email</label>
            <input type="email" id="e-email" name="e-email" autocomplete="email" maxlength="254" aria-describedby="e-email-error" required>
            <p class="field-error" id="e-email-error"></p>
          </div>
          <button class="btn btn-sm" type="submit">Update Email</button>
          {STATUS}
        </form>
      </section>
      <section class="contact-card" id="security" aria-labelledby="h-pass">
        <h2 id="h-pass">Password</h2>
        <p class="acc-hint" id="password-social" hidden></p>
        <form id="password-form" novalidate>
          {pw('c-password','Current password','current-password')}
          {pw('n-password','New password','new-password')}
          <p class="field-hint">At least 8 characters, with letters and numbers.</p>
          {pw('n-confirm','Confirm new password','new-password')}
          <button class="btn btn-sm" type="submit">Change Password</button>
          {STATUS}
        </form>
      </section>
      <section class="contact-card" id="settings" aria-labelledby="h-settings">
        <h2 id="h-settings">Account settings</h2>
        <form id="settings-form" novalidate>
          <div class="form-field check-field">
            <label class="check"><input type="checkbox" id="s-notify" name="s-notify"><span>Send me travel updates and tips by email.</span></label>
          </div>
          <button class="btn btn-sm" type="submit">Save Settings</button>
          {STATUS}
        </form>
        <hr class="divider">
        <details class="danger-zone">
          <summary>Delete my account</summary>
          <p>This permanently deletes your account, profile and photo. Tour requests and enquiries you already sent stay with Visit Salone but are no longer linked to you. This cannot be undone.</p>
          <form id="delete-form" novalidate>
            <div class="form-field">
              <label for="x-confirm">Type DELETE to confirm</label>
              <input type="text" id="x-confirm" name="x-confirm" autocomplete="off" aria-describedby="x-confirm-error" required>
              <p class="field-error" id="x-confirm-error"></p>
            </div>
            <button class="btn btn-sm btn-danger" type="submit">Delete My Account</button>
            <p class="form-status" role="status" aria-live="polite" hidden></p>
          </form>
        </details>
      </section>
      <section class="contact-card" aria-labelledby="h-bookings">
        <h2 id="h-bookings">Tour booking requests</h2>
        <div id="bookings-box" aria-live="polite"><p class="empty-state">Loading…</p></div>
        <p class="record-cta"><a class="btn btn-sm btn-gold" href="contact.html#booking">Request a tour</a></p>
      </section>
      <section class="contact-card" aria-labelledby="h-enq">
        <h2 id="h-enq">My enquiries</h2>
        <div id="enquiries-box" aria-live="polite"><p class="empty-state">Loading…</p></div>
      </section>
    </div>
  </div>
</div>''', 'dashboard', narrow=False)
print('built')
