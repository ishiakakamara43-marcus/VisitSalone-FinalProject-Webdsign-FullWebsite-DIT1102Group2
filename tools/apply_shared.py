"""Applies the shared header, footer and <head> extras to every page so all
pages stay identical. Run from the project root:  python3 tools/apply_shared.py"""
import re, pathlib

LOGO = '''<img class="site-logo" src="images/logo/visitsalone-logo-header.png" width="660" height="257" alt="Visit Salone">'''

NAV = [("index.html","Home"),("destinations.html","Destinations"),("about.html","About"),("services.html","Services"),("gallery.html","Gallery"),("contact.html","Contact")]
# Login/My Account link is relabelled by js/script.js when a session exists
NAV.append(("login.html","Login"))

def header(active):
    items = "\n".join(
        f'        <li><a href="{h}"{" data-auth-link" if h=="login.html" else ""}{" aria-current=\"page\"" if h==active else ""}>{t}</a></li>' for h,t in NAV)
    return f'''<header class="site-header">
  <a class="skip-link" href="#main">Skip to main content</a>
  <div class="container header-inner">
    <a class="logo" href="index.html" aria-label="Visit Salone home">{LOGO}</a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Toggle navigation menu"><span></span><span></span><span></span></button>
    <nav class="site-nav" id="site-nav" aria-label="Main navigation">
      <ul class="nav-list">
{items}
      </ul>
    </nav>
  </div>
</header>'''

FOOTER = f'''<footer class="site-footer">
  <div class="container footer-grid">
    <div>
      <div class="footer-brand">{LOGO}</div>
      <p>Discovering and promoting the destinations, culture, history, wildlife and natural beauty of Sierra Leone.</p>
    </div>
    <div>
      <h2>Explore</h2>
      <ul class="footer-links">
        <li><a href="index.html">Home</a></li>
        <li><a href="destinations.html">Destinations</a></li>
        <li><a href="about.html">About</a></li>
        <li><a href="services.html">Services</a></li>
        <li><a href="gallery.html">Gallery</a></li>
        <li><a href="contact.html">Contact</a></li>
      </ul>
    </div>
    <div>
      <h2>Contact</h2>
      <p>Freetown, Sierra Leone</p>
      <p><a href="tel:+23275080744">+232 75 080 744</a></p>
      <p><a href="mailto:elitemarcus2003@gmail.com">elitemarcus2003@gmail.com</a></p>
    </div>
  </div>
  <div class="container footer-bottom">&copy; 2026 Visit Salone. Discover the Beauty of Sierra Leone.</div>
</footer>'''

HEAD_EXTRA = '''  <link rel="icon" href="favicon.ico" sizes="48x48">
  <link rel="icon" href="favicon.png" type="image/png" sizes="192x192">
  <meta name="theme-color" content="#123F32">
'''

for f in sorted(pathlib.Path('.').glob('*.html')):
    s = f.read_text(encoding='utf-8')
    s = re.sub(r'<header class="site-header".*?</header>', lambda m: header('destinations.html' if f.name=='destination-details.html' else f.name), s, flags=re.S)
    s = re.sub(r'<footer class="site-footer".*?</footer>', lambda m: FOOTER, s, flags=re.S)
    if 'favicon.ico' not in s:
        s = s.replace('  <link rel="stylesheet" href="css/style.css">', HEAD_EXTRA + '  <link rel="stylesheet" href="css/style.css">')
    if 'js/logo.js' not in s:
        s = s.replace('  <link rel="stylesheet" href="css/style.css">\n', '  <link rel="stylesheet" href="css/style.css">\n  <script src="js/logo-config.js" defer></script>\n  <script src="js/logo.js" defer></script>\n')
    # account menu: public pages load config + account.js (the Supabase library is only fetched for signed-in visitors)
    if 'js/config.js' not in s:
        s = s.replace('  <script src="js/script.js" defer></script>', '  <script src="js/config.js" defer></script>\n  <script src="js/script.js" defer></script>')
    if 'js/account.js' not in s:
        s = s.replace('  <script src="js/script.js" defer></script>\n', '  <script src="js/script.js" defer></script>\n  <script src="js/account.js" defer></script>\n', 1)
    f.write_text(s, encoding='utf-8')
    print('updated', f)
