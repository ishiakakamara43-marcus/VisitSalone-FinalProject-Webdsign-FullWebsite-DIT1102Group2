/* Visit Salone — public configuration.
   Only PUBLIC values belong here (this file is served to every visitor).
   Never put passwords, the Supabase service-role key or API secrets here.

   FORM ENDPOINTS: paste the submission URL of your lecturer's form service.
   While empty, the forms refuse to claim a message was sent.

   SUPABASE: Project Settings > API in your Supabase dashboard.
   SUPABASE_URL      e.g. https://abcdxyz.supabase.co
   SUPABASE_ANON_KEY the "anon" / "public" key (safe in the browser because
                     Row Level Security protects the data).
   NEVER paste the "service_role" key here. */
window.VS_CONFIG = {
  FORM_ENDPOINT_CONTACT: 'https://formspree.io/f/mnpvvdqo',
  FORM_ENDPOINT_BOOKING: 'https://formspree.io/f/xyejjwyr',
  REQUEST_TIMEOUT_MS: 15000,
  SUPABASE_URL: 'https://ekvomqhxxpksxzeqagal.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_C0tkGO2oZk-RGpaQXExJhw_5bwgBTCa',
  /* SOCIAL MEDIA: used in the footer of every page (FOLLOW US) and in the Contact page's social list. */
  SOCIAL: {
    facebook:  'https://www.facebook.com/EliteMarcus934',
    instagram: 'https://www.instagram.com/elitemarcus934/',
    x:         'https://x.com/Kamaraishiaka02',
    linkedin:  'https://www.linkedin.com/in/elite-marcus-436b452a6/',
    tiktok:    'https://www.tiktok.com/@elitemarcus001?lang=en',
    youtube:   'https://www.youtube.com/@elitemarcus934'
  }
};
