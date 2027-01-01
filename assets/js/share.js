/* ==========================================================================
   MSC Workforce — "Share on WhatsApp" (Step 5.5), window.SHARE
   A button that opens WhatsApp (the app on a phone, WhatsApp Web on a
   computer) with a message ready. The person picks the chat and presses
   send themselves: the app never sends WhatsApp messages, needs no WhatsApp
   account and costs nothing. It's an ordinary link to wa.me, WhatsApp's own
   address for this; nothing is sent anywhere until the person taps it.
   Used on the Events, Announcements, Volunteer and Data call pages.
   Messages: APP.share.messages in config.js, with {placeholders}. Keep them
   free of personal details: they pass through WhatsApp.
   ========================================================================== */
(function () {
  'use strict';
  var APP = window.APP, T = APP.share || {};

  /** A page of the app as a full web address (the live site when opened as a file). */
  function appLink(path) {
    var base = /^https?:$/.test(location.protocol) ? document.baseURI : (T.appUrl || '');
    try { return new URL(path || 'index.html', base).href; } catch (e) { return path || ''; }
  }
  /** The message for kind, with {name} placeholders filled from values. */
  function message(kind, values) {
    var text = (T.messages || {})[kind] || '{title}\n{link}';
    return text.replace(/\{(\w+)\}/g, function (all, key) {
      var v = values[key];
      return v == null ? '' : String(v);
    }).replace(/\n{3,}/g, '\n\n').trim();
  }
  /** The wa.me address that opens WhatsApp with the message ready. */
  function link(kind, values) {
    return 'https://wa.me/?text=' + encodeURIComponent(message(kind, values));
  }
  /** Cut long text at a word, with an ellipsis (for announcements). */
  function short(text, max) {
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (text.length <= max) return text;
    return text.slice(0, max).replace(/\s+\S*$/, '') + '…';
  }
  /**
   * SHARE.button(kind, values, what): the "Share on WhatsApp" link as HTML.
   * what names the thing for screen readers ("Share on WhatsApp: Sunday service").
   */
  /** iconOnly: just the WhatsApp picture; the words are its label and tooltip */
  function button(kind, values, what, iconOnly) {
    var esc = window.MSC.esc, words = T.button || 'Share on WhatsApp';
    if (iconOnly) return '<a class="event-act" href="' + esc(link(kind, values)) + '" target="_blank" rel="noopener noreferrer">' +
      window.icon('whatsapp') + '<span aria-hidden="true">Share</span><span class="sr-only">' + esc(words + (what ? ': ' + what : '') + ' (' + (T.opens || 'opens WhatsApp') + ')') + '</span></a>';
    return '<a class="btn btn-outline btn-sm share-wa" href="' + esc(link(kind, values)) + '" target="_blank" rel="noopener noreferrer">' +
      window.icon('message-circle') + ' ' + esc(T.button || 'Share on WhatsApp') +
      '<span class="sr-only">' + (what ? ': ' + esc(what) : '') + ' (' + esc(T.opens || 'opens WhatsApp') + ')</span></a>';
  }

  window.SHARE = { appLink: appLink, message: message, link: link, short: short, button: button };
})();
