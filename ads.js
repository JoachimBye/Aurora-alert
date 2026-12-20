/* Google Ads conversion tracking.
 *
 * Google's script is loaded only after the visitor clicks "Accept". What it
 * collects is described in privacy.html: keep the two in step.
 */
(function () {
  var ADS_ID = 'AW-17297857808';
  var PURCHASE_LABEL = 'SqjmCJaeiMgdEJC6obhA';  // the "Kjøp" conversion action
  var CHECKOUT_LABEL = 'U4lVCOycyskdEJC6obhA';  // "Klikk til Stripe (begin_checkout)"
  var GYG_CLICK_LABEL = '';  // a "Klikk til GetYourGuide" conversion action, once it exists in Google Ads

  if (!ADS_ID) return;

  var KEY = 'art-ads-consent';

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(value) { try { localStorage.setItem(KEY, value); } catch (e) {} }

  function loadGoogle() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'denied',
      analytics_storage: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', ADS_ID);

    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ADS_ID);
    document.head.appendChild(script);

    // Stripe sends buyers back to success.html?session_id=…, which also stops a
    // reload from being counted as a second sale.
    var session = new URLSearchParams(location.search).get('session_id');
    if (PURCHASE_LABEL && session && /\/success(\.html)?$/i.test(location.pathname)) {
      window.gtag('event', 'conversion', {
        send_to: ADS_ID + '/' + PURCHASE_LABEL,
        value: 7.99,
        currency: 'USD',
        transaction_id: session
      });
    }
  }

  // Called by the buy buttons just before leaving for Stripe. Waits for Google
  // (at most 800 ms) so the hit is not lost when the page unloads; without
  // consent it calls go() straight away and sends nothing.
  window.artBeginCheckout = function (where, go) {
    var done = false;
    function next() { if (!done) { done = true; go(); } }
    if (typeof window.gtag !== 'function') return next();
    window.gtag('event', 'begin_checkout', { value: 7.99, currency: 'USD', cta_location: where });
    window.gtag('event', 'conversion', { send_to: ADS_ID + '/' + CHECKOUT_LABEL, event_callback: next });
    setTimeout(next, 800);
  };

  // Called by tour links to GetYourGuide: counts the click (which link, where on the
  // page) and, once GYG_CLICK_LABEL is set, as a Google Ads conversion. Without
  // consent gtag doesn't exist and nothing is sent.
  window.artAffiliateClick = function (placement, url) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', 'affiliate_click', { placement: placement, link_url: url });
    if (GYG_CLICK_LABEL) window.gtag('event', 'conversion', { send_to: ADS_ID + '/' + GYG_CLICK_LABEL });
  };

  function banner() {
    var box = document.createElement('div');
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Cookie choice');
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:3000;max-width:34rem;margin:0 auto;'
      + 'padding:14px 16px;border-radius:16px;background:#111a2b;border:1px solid rgba(255,255,255,.14);'
      + 'color:#e5e7eb;font:14px/1.5 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.5)';

    var text = document.createElement('p');
    text.style.margin = '0 0 10px';
    text.append('May we use Google Ads cookies to see which ads lead to purchases and which links are clicked? ');
    var link = document.createElement('a');
    link.href = '/privacy.html';
    link.textContent = 'Privacy policy';
    link.style.color = '#22c55e';
    text.append(link);
    box.append(text);

    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px';
    [['No thanks', 'no'], ['Accept', 'yes']].forEach(function (choice) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = choice[0];
      button.style.cssText = 'flex:1;padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,.2);'
        + 'background:transparent;color:#fff;font:600 14px system-ui,sans-serif;cursor:pointer';
      button.addEventListener('click', function () {
        save(choice[1]);
        box.remove();
        if (choice[1] === 'yes') loadGoogle();
      });
      row.append(button);
    });
    box.append(row);
    document.body.append(box);
  }

  // An ad click arrives with a click id in the address. Carry it along internal
  // links (nothing is stored), so it is still there if the visitor accepts on a
  // later page.
  var click = location.search.match(/[?&](gclid|gbraid|wbraid)=([^&#]+)/);
  if (click) {
    document.querySelectorAll('a[href]').forEach(function (link) {
      if (link.getAttribute('href').charAt(0) === '#') return;
      var url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.searchParams.has(click[1])) return;
      url.search += (url.search ? '&' : '?') + click[1] + '=' + click[2];
      link.href = url.href;
    });
  }

  // "Change my choice" on the privacy page: forget the answer, drop Google's ad
  // cookies and ask again.
  document.querySelectorAll('[data-ads-reset]').forEach(function (button) {
    button.addEventListener('click', function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      var site = location.hostname.replace(/^www\./, '');
      document.cookie.split(';').forEach(function (cookie) {
        var name = cookie.split('=')[0].trim();
        if (name.indexOf('_gcl') !== 0) return;
        document.cookie = name + '=; Max-Age=0; path=/';
        document.cookie = name + '=; Max-Age=0; path=/; domain=.' + site;
      });
      location.reload();
    });
  });

  var stored = read();
  if (stored === 'yes') loadGoogle();
  else if (stored !== 'no') banner();
})();
