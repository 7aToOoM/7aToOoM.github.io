/* Mohamed Zakaria Tools: GitHub copy.
 * Lets a tool page that was written for Google Apps Script run on 7atooom.github.io.
 * google.script.run.<fn>(args) is sent to the tool's Apps Script web app (window.MZ_API)
 * as a POST, and the Apps Script runs the same function it always did (Sheets, Drive, email).
 * Only functions listed in that Apps Script's API list can run.
 */
(function () {
  function call(fn, args, ok, fail, uo) {
    var api = window.MZ_API;
    if (!api) { if (fail) setTimeout(function () { fail(new Error('This tool has no server link.'), uo); }); return; }
    // Verified-email gate (opt-in per tool page): session token from the
    // email-code step is sent with every API call; data calls before
    // verification never reach the server. Other tools are unaffected.
    var gated = !!window.MZ_VERIFIED_GATE;
    var tok = window.__tok || (fn === 'vgLogout' ? args[0] : '') || '';
    if (gated && !tok && fn !== 'vgSendCode' && fn !== 'vgVerifyCode') {
      if (fail) setTimeout(function () { fail(new Error('Verify your email to continue.'), uo); });
      return;
    }
    fetch(api, {
      method: 'POST', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(gated ? { api: 1, fn: fn, args: args, tok: tok } : { api: 1, fn: fn, args: args })
    }).then(function (r) { return r.text(); }).then(function (t) {
      var d; try { d = JSON.parse(t); } catch (e) { throw new Error('The server sent an unexpected answer.'); }
      if (d && d.ok) { if (ok) ok(d.r, uo); }
      else throw new Error((d && d.msg) || 'Server error');
    }).catch(function (e) { if (fail) fail(e instanceof Error ? e : new Error(String(e)), uo); else console.warn(fn, e); });
  }
  function runner(ok, fail, uo) {
    var r = {
      withSuccessHandler: function (h) { return runner(h, fail, uo); },
      withFailureHandler: function (h) { return runner(ok, h, uo); },
      withUserObject: function (o) { return runner(ok, fail, o); }
    };
    return typeof Proxy === 'function' ? new Proxy(r, {
      get: function (t, k) {
        if (k in t) return t[k];
        if (typeof k !== 'string') return undefined;
        return function () { call(k, [].slice.call(arguments), ok, fail, uo); };
      }
    }) : r;
  }
  function params() {
    var p = {}, ps = {};
    new URLSearchParams(location.search).forEach(function (v, k) { p[k] = v; (ps[k] = ps[k] || []).push(v); });
    return { parameter: p, parameters: ps, hash: location.hash.replace(/^#/, '') };
  }
  window.google = window.google || {};
  window.google.script = {
    run: runner(),
    url: { getLocation: function (cb) { setTimeout(function () { cb(params()); }); } },
    host: { close: function () {}, setHeight: function () {}, setWidth: function () {}, editor: { focus: function () {} } },
    history: { push: function () {}, replace: function () {}, setChangeHandler: function () {} }
  };
})();
