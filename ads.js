/* Google Ads conversion tracking.
 *
 * Does nothing at all until ADS_ID is filled in. Once it is, Google's script is
 * loaded only after the visitor clicks "Accept". Before switching it on, add a
 * Google Ads section to privacy.html.
 */
(function () {
  var ADS_ID = '';          // e.g. 'AW-1234567890'
  var PURCHASE_LABEL = '';  // conversion label of the "Purchase" conversion action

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

  function banner() {
    var box = document.createElement('div');
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Cookie choice');
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:3000;max-width:34rem;margin:0 auto;'
      + 'padding:14px 16px;border-radius:16px;background:#111a2b;border:1px solid rgba(255,255,255,.14);'
      + 'color:#e5e7eb;font:14px/1.5 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.5)';

    var text = document.createElement('p');
    text.style.margin = '0 0 10px';
    text.append('May we use Google Ads cookies to see which ads lead to purchases? ');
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

  var stored = read();
  if (stored === 'yes') loadGoogle();
  else if (stored !== 'no') banner();
})();
