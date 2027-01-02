// Supabase public (publishable) config. Safe to expose; access is controlled by RLS.
window.APP_CONFIG = {
  SUPABASE_URL: "https://nvkfatgnlydgznzczehj.supabase.co",
  SUPABASE_KEY: "sb_publishable_jQ-2c28tQuv_nCUyzq94eQ_HlGoPYaQ",
  // Stripe live publishable key. Safe in the browser. The secret key stays in Supabase.
  STRIPE_PUBLISHABLE_KEY: "pk_live_51Uo3Ud13F0SozTmLFeU1uW62b6z3Yvxs2hswiscUvy32WTRvHpxRaq2JXkiQbNK1Ol8Y2kXPt94TmYl7GYgvqd3H00JB25jsLE",
  // Public contact address shown on the Contact/FAQ/legal pages. Change here.
  CONTACT_EMAIL: "hello@shopnip.co.uk",
  // Show Pay by card at checkout. Shops still need a live Stripe Connect account with charges enabled.
  CARD_PAYMENTS: true,
  // £10/month shop subscription (no commission). Billing stays off until this and the server flag are both on.
  SHOP_SUBSCRIPTION: false,
  SUBSCRIPTION_PRICE: 10,
  // Monthly service fee by UK Direct Debit (Stripe Bacs). Stays off until this and the server secret DIRECT_DEBIT_ENABLED are both on.
  DIRECT_DEBIT: true,
  // Version of the seller terms a shop accepts. Bump when the seller terms change.
  SELLER_TERMS_VERSION: "2026-12",
  SITE_URL: "https://www.shopnip.co.uk",
  // Suman Bros shop on ShopNip. Restock orders are placed with this shop at trade price.
  SUMAN_BROS_SHOP_ID: "c4d4152c-ee20-4cac-a513-5a709f692b5d",
  // Chat/voice assistant. false hides the bubble, panel and search mic, and skips loading those scripts.
  ASSISTANT_ENABLED: false,
};

(function () {
  if (!window.APP_CONFIG || !APP_CONFIG.ASSISTANT_ENABLED) return;
  if (/seller\.html$/i.test(location.pathname)) return;
  var css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/assistant.css?v=197";
  document.head.appendChild(css);
  function load(src, next) {
    var s = document.createElement("script");
    s.src = src;
    s.async = false;
    if (next) s.onload = next;
    document.body.appendChild(s);
  }
  load("/voice-parse.js?v=197", function () { load("/assistant.js?v=197"); });
})();
