# VISITSALONE

**VISITSALONE (Visit Salone)** is a website project focused on showcasing Sierra Leone's destinations, culture, nature, and travel experiences.

## Project overview

The current source files provide:

- **Home page (`index.html`)** — introduces Visit Salone and highlights selected destinations.
- **Destinations page (`destinations.html`)** — displays destination cards for Freetown, Turtle Islands, Bonthe, Kamberi Hills, Tacugama, and Sumbuya.
- Responsive viewport metadata, semantic HTML elements, accessible labels, and descriptive image alt text.

## Built with

- HTML5
- CSS3 (stylesheet is referenced as `css/style.css`)
- JavaScript (script is referenced as `js/script.js`)

## Project structure

```text
VISITSALONE/
├── index.html
├── destinations.html
├── css/
│   └── style.css          # Add your stylesheet here
├── js/
│   └── script.js          # Add your JavaScript here
├── screenshots/
│   ├── index-code.png
│   └── destinations-code.png
├── README.md
└── LICENSE
```

> **Important:** The two HTML files supplied for this repository refer to `css/style.css` and `js/script.js`. Those files were not included in the supplied materials. The navigation also links to `about.html`, `services.html`, and `contact.html`, which were not included. Add these files (or update the links) before treating the website as a complete, working site.

## Run locally

1. Download or clone this repository.
2. Open the project folder in Visual Studio Code.
3. Add the missing `css/style.css` and `js/script.js` files.
4. Open `index.html` in a browser, or use the **Live Server** extension in VS Code.
5. Open `destinations.html` to view the destinations page.

No package installation or build command is required for the supplied HTML files.

## Screenshots

The `screenshots/` folder contains source-code screenshots of the two supplied HTML pages. They document the code, not screenshots of the website running in a browser.

## Future improvements

- Complete the stylesheet and JavaScript functionality.
- Add the About, Services, and Contact pages, or change the navigation links.
- Test the layout on desktop and mobile screens.
- Check all destination images and external links.
- Add credits or licensing information for images and other third-party assets.

## License

This project is licensed under the MIT License. 
Copyright (c) 2026 ishiakakamara43-marcus

---

Created for the VISITSALONE website project.

## Stage 6 — Contact and tour booking forms

`contact.html` now has two validated forms (tabs: **Send a Message** / **Book a Tour**).

- Contact form: full name, email, subject, message.
- Booking form: full name, email, destination (built from `js/destinations-data.js`), preferred travel date (no past dates), number of visitors (1–50), optional message.
- Deep links from other pages work: `contact.html?destination=<id>#booking` and `contact.html?service=<id>#enquiry`.
- Success is shown only after the form service replies with a 2xx status. Failures, timeouts (15 s) and an unconfigured endpoint all show an honest error and keep what the visitor typed.
- Duplicate protection: the button is disabled while sending, and an identical resend within 60 s is blocked. A hidden honeypot field drops simple bot submissions.
  <img width="2120" height="1455" alt="Contact   Booking" src="https://github.com/user-attachments/assets/8bc79651-ee24-467b-99a9-43b9d88c8a99" />



### Connecting the email form service (required before messages are delivered)

1. Create a form with your lecturer's specified service and set the receiving email address.
2. Copy the form's endpoint URL (any service that accepts a JSON `POST` and answers 2xx works, e.g. `https://formspree.io/f/xxxxxxxx`).
3. Paste it into `js/config.js` as `FORM_ENDPOINT_CONTACT` and `FORM_ENDPOINT_BOOKING` (they may be the same URL).
4. Submit a real test message from the deployed site and confirm it arrives in the inbox.

Until step 3 is done the forms refuse to claim a message was sent. Only public values belong in `js/config.js`; never put secrets there.

Database storage of enquiries/bookings (Supabase) is added in Stages 7–8, separately from email delivery.

## Stage 7 — Accounts and login (Supabase Auth)

New pages: `login.html`, `register.html`, `forgot-password.html`, `reset-password.html`, `dashboard.html`. Logic is in `js/auth.js`; the database definition is `supabase/schema.sql`.

### Setting it up
1. Create a free project at supabase.com.
2. SQL Editor > New query > paste all of `supabase/schema.sql` > Run.
3. Project Settings > API: copy the **Project URL** and the **anon public** key into `js/config.js` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`). Never use the `service_role` key.
4. Authentication > URL Configuration: set **Site URL** to your Netlify address (and add `http://localhost:5501` for local testing) so confirmation and reset links come back to the site.
5. Authentication > Providers > Email: keep "Confirm email" ON (the site handles both modes).
6. Register on the site, then make yourself admin from the SQL editor (command at the bottom of `schema.sql`). There is deliberately no admin sign-up page.

### Security notes
- Passwords are handled only by Supabase Auth; the site never stores them.
- The dashboard redirect is a convenience. The real protection is Row Level Security in the database: users can only read their own bookings and enquiries, and nobody can grant themselves the admin role from the browser.
- Until `js/config.js` holds real values, the account pages show a "not connected" notice and disable their buttons.

Still to come: saving contact/booking submissions into these tables (Stage 8, separate from email delivery) and the admin dashboard.

## Using your own logo
Open `tools/logo-setup.html`, choose your image, download `logo-config.js` and put it in `js/` (replacing the old file).
Manual option: copy the image to `images/logo/` and set `src` in `js/logo-config.js`. Set `src` to `""` to restore the default.

## Google sign-in
Do the email setup above first (Supabase project, `schema.sql`, `js/config.js`). No database change is needed.

1. Supabase > Authentication > URL Configuration > Redirect URLs: add `https://YOUR-SITE/login.html**`.
2. Supabase > Authentication > Providers: open Google and copy the **Callback URL** shown there.
3. Google Cloud Console: set up the consent screen, create an OAuth client ID (type: Web application), and add the callback URL as an authorised redirect URI.
4. Paste the Google Client ID and Secret into the Google provider in Supabase and enable it. Never put secrets in the website files.
5. Keep "Confirm email" ON. This protects automatic account linking.

## Account menu and profile management

When a visitor signs in or registers, the header's **Login** link is replaced by their photo and name, with a menu (My account, Edit profile, Email and password, Account settings, Log out). Logging out restores **Login** without a page refresh. Visitors can browse every public page without an account.

- `js/account.js` – header menu and the My Account page (name, photo, email, password, settings, delete account).
- `supabase/account-update.sql` – **run once** in the Supabase SQL Editor (after `schema.sql`). Adds profile photo and settings columns, the `avatars` storage bucket with per-user policies, email sync, and the delete-account function.
- Each member can only read and change their own profile row and their own photo folder (Row Level Security).
- 
<img width="2120" height="4673" alt="Home" src="https://github.com/user-attachments/assets/2703cf22-a609-4b4e-b46a-b5d5784c5d25" />

<img width="2120" height="3048" alt="About" src="https://github.com/user-attachments/assets/cc6b1a45-8719-4930-8bf5-2102c52c5367" />

<img width="2120" height="2704" alt="Destinations" src="https://github.com/user-attachments/assets/3d396574-2bc4-4126-99c6-ec46d1dc44e3" />

<img width="2120" height="1830" alt="Services" src="https://github.com/user-attachments/assets/e69eaba5-5942-45e0-87f4-5973530d1ecc" />

<img width="2120" height="1820" alt="Gallery" src="https://github.com/user-attachments/assets/73fdf921-00fd-4b13-b952-5d23c660cdcb" />

<img width="2120" height="1400" alt="Sign In   Login" src="https://github.com/user-attachments/assets/4e925d94-5764-47d5-b7f7-49ee7783ec0f" />

<img width="2120" height="1455" alt="Contact   Booking" src="https://github.com/user-attachments/assets/a18c3987-f226-45da-b773-efe1f4736ad6" />









### Member 1 Contribution Record
Homepage and About page development responsibility.

## Group Members and Contributions

### Member 1 – Eugenia Maxwell
- Developed the Homepage (index.html).
- Developed the About page (about.html).