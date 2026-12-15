/* BANANA Luxor — shared helpers for the merchant, captain and admin panels.
   Every number on screen comes from the live API. Nothing here invents data. */
window.OPS = (function () {
  const cfg = { role: "merchant", tokenKey: "banana_token", verifyPath: "/api/health" };
  let onUnauthorized = function () {};

  const icons = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h3"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8.5 12 3 3 8.5v7L12 21l9-5.5z"/><path d="M3 8.5 12 14l9-5.5M12 14v7"/></svg>',
    rx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h9l5 5v13H5z"/><path d="M14 3v5h5"/><path d="M9 12h6M9 16h4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 4.6 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 11.5 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 19.4 11a2 2 0 1 1 0 4z"/></svg>',
    bike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M5.5 17.5 9 9h5l4.5 8.5M9 9h5"/><path d="M12 9V5h3"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.2 2.7-5 6-5s6 1.8 6 5"/><path d="M16 5.2A3.2 3.2 0 0 1 16 11"/><path d="M18 20c0-2.6-1-4.2-2.5-5"/></svg>',
    store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16v11H4z"/><path d="M3 9l2-5h14l2 5"/><path d="M9 20v-5h6v5"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H19a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 17.5z"/><path d="M3 9h18"/><circle cx="16.5" cy="14" r="1.2" fill="currentColor" stroke="none"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3"/><path d="M15 8l4 4-4 4M19 12H9"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 13 6 9z"/><path d="M10 18a2 2 0 0 0 4 0"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h4l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9 18 20 6"/></svg>',
    empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8.5 12 3 3 8.5v7L12 21l9-5.5z"/><path d="M3 8.5 12 14l9-5.5M12 14v7"/></svg>'
  };

  const STATUS = {
    PENDING: { ar: "طلب جديد", cls: "b-new" },
    PREPARING: { ar: "قيد التجهيز", cls: "b-prep" },
    READY: { ar: "جاهز للكابتن", cls: "b-ready" },
    ON_THE_WAY: { ar: "في الطريق", cls: "b-way" },
    DELIVERED: { ar: "تم التسليم", cls: "b-done" },
    CANCELLED: { ar: "ملغي", cls: "b-cancel" },
    PENDING_REVIEW: { ar: "بانتظار المراجعة", cls: "b-new" },
    QUOTED: { ar: "تم التسعير", cls: "b-prep" },
    APPROVED: { ar: "مقبول", cls: "b-done" },
    REJECTED: { ar: "مرفوض", cls: "b-cancel" }
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function money(n) {
    const v = Number(n || 0);
    return v.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " ج.م";
  }
  function num(n) { return Number(n || 0).toLocaleString("en-US"); }
  function time(iso) {
    if (!iso) return "—";
    const d = new Date(String(iso).replace(" ", "T") + (String(iso).includes("Z") ? "" : "Z"));
    if (isNaN(d)) return String(iso);
    return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Africa/Cairo" });
  }
  function day(iso) {
    if (!iso) return "—";
    const d = new Date(String(iso).replace(" ", "T") + (String(iso).includes("Z") ? "" : "Z"));
    if (isNaN(d)) return String(iso);
    return d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short", timeZone: "Africa/Cairo" });
  }
  function statusBadge(s) {
    const m = STATUS[s] || { ar: s || "—", cls: "" };
    return '<span class="badge ' + m.cls + '">' + esc(m.ar) + "</span>";
  }
  function empty(title, sub, icon) {
    return '<div class="empty"><div class="ico">' + (icon || icons.empty) + "</div><b>" + esc(title) + "</b>" +
      (sub ? "<span>" + esc(sub) + "</span>" : "") + "</div>";
  }
  function skeleton(rows) {
    let out = "";
    for (let i = 0; i < (rows || 3); i++) out += '<div class="skel skel-row"></div>';
    return out;
  }

  let toastTimer = null;
  function toast(msg, isErr) {
    let t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast"; t.className = "toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.className = "toast on" + (isErr ? " err" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = "toast" + (isErr ? " err" : ""); }, 3200);
  }

  // The session lives in localStorage: a refresh, a pull-to-refresh or closing and
  // reopening the app must never sign anyone out. Only an explicit logout or a real
  // 401 from the server ends it.
  function store() { return window.localStorage; }
  function token() { return store().getItem(cfg.tokenKey) || ""; }
  function refreshToken() { return store().getItem(cfg.tokenKey + "_refresh") || ""; }
  function me() {
    try { return JSON.parse(store().getItem(cfg.tokenKey + "_me") || "null"); } catch (e) { return null; }
  }
  // In the Android apps the page tells the shell who is signed in, so the FCM
  // token is filed under this account. In a browser there is no bridge and this
  // is a no-op.
  function bindPush(actorId) {
    try {
      if (window.BananaPush && window.BananaPush.bind && actorId) window.BananaPush.bind(String(actorId));
    } catch (e) {}
  }

  function setSession(data) {
    store().setItem(cfg.tokenKey, data.token || "");
    store().setItem(cfg.tokenKey + "_me", JSON.stringify({ displayName: data.displayName, role: data.role, actorId: data.actorId }));
    if (data.refreshToken) store().setItem(cfg.tokenKey + "_refresh", data.refreshToken);
    bindPush(data.actorId);
  }
  // Everything this app kept on the device for the signed-in person goes, not just the
  // token: a second person signing in on the same phone must never see the first one's
  // screen, and no cached API answer may outlive its session.
  let onWipe = null;
  function setOnWipe(fn) { onWipe = fn; }
  function wipeClientState() {
    try {
      const keys = [];
      for (let i = 0; i < store().length; i++) {
        const k = store().key(i);
        if (k && k.indexOf(cfg.tokenKey) === 0) keys.push(k);
      }
      keys.forEach(k => store().removeItem(k));
    } catch (e) {}
    try { sessionStorage.clear(); } catch (e) {}
    wipeRoleStorage();
    try { if (typeof onWipe === "function") onWipe(); } catch (e) {}
  }
  // Caches and databases this role's own app created, and nothing else. The customer shell
  // (banana-shell-*) and the shared Firebase messaging database must survive a staff sign-out:
  // a phone that also runs the customer app would otherwise re-download the shell and lose its
  // push registration for no reason.
  function wipeRoleStorage() {
    const role = String(cfg.role || "ops");
    const prefixes = ["banana-" + role + "-", "banana_" + role + "_", "banana-" + role, "banana_" + role];
    const owned = (name) => {
      const n = String(name || "").toLowerCase();
      return prefixes.some((p) => n.indexOf(p) === 0);
    };
    try {
      if (window.caches && caches.keys) {
        caches.keys().then((ks) => (ks || []).filter(owned).forEach((k) => caches.delete(k))).catch(() => {});
      }
    } catch (e) {}
    try {
      if (window.indexedDB && indexedDB.databases) {
        indexedDB.databases().then((dbs) => (dbs || []).forEach((db) => {
          if (db && db.name && owned(db.name)) indexedDB.deleteDatabase(db.name);
        })).catch(() => {});
      }
    } catch (e) {}
  }
  function clearSession() {
    store().removeItem(cfg.tokenKey);
    store().removeItem(cfg.tokenKey + "_me");
    store().removeItem(cfg.tokenKey + "_refresh");
    wipeClientState();
  }
  // Silent renewal: a session that expired while the app was closed is renewed with the
  // stored refresh token, so the captain or merchant lands back on the same screen.
  let renewing = null;
  function renew() {
    const rt = refreshToken();
    if (!rt) return Promise.resolve(false);
    if (!renewing) renewing = fetch("/api/auth/refresh", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refresh: rt }) })
      .then(r => (r.ok ? r.json() : null))
      .then(data => { if (data && data.token) { setSession(data); return true; } clearSession(); return false; })
      .catch(() => false)
      .finally(() => { renewing = null; });
    return renewing;
  }

  async function api(path, opts, retried) {
    opts = opts || {};
    const headers = { "Content-Type": "application/json" };
    const t = token();
    if (t) headers.Authorization = "Bearer " + t;
    let res;
    try {
      res = await fetch(path, { method: opts.method || "GET", headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
    } catch (e) {
      const err = new Error("تعذر الاتصال بالخادم");
      err.status = 0;
      throw err;
    }
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      if (res.status === 401 && !retried && !String(path).startsWith("/api/auth/")) {
        if (await renew()) return api(path, opts, true);
        clearSession(); onUnauthorized();
      } else if (res.status === 401) { clearSession(); onUnauthorized(); }
      const err = new Error((data && (data.error || data.message)) || "خطأ في الطلب");
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function login(role, code, pin, name) {
    const data = await api("/api/auth/login", { method: "POST", body: { role, code, pin, name } });
    setSession(data);
    return data;
  }

  // Pull-to-refresh is a home-screen gesture only. The Android shell listens here; in a
  // plain browser the stylesheet already blocks the browser's own swipe refresh.
  function setPullToRefresh(on) {
    try { if (window.BananaShell && BananaShell.setPullToRefresh) BananaShell.setPullToRefresh(!!on); } catch (e) {}
    document.documentElement.setAttribute("data-pull", on ? "on" : "off");
  }

  function setup(opts) {
    Object.assign(cfg, opts || {});
    if (opts && opts.onUnauthorized) onUnauthorized = opts.onUnauthorized;
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-logout]");
      if (b) { clearSession(); onUnauthorized(); }
    });
  }

  function showLogin(show) {
    const a = document.getElementById("authView");
    const s = document.getElementById("appView");
    if (a) a.style.display = show ? "" : "none";
    if (s) s.style.display = show ? "none" : "";
  }

  // one-time move of a token kept by the old sessionStorage version
  try {
    const legacy = sessionStorage.getItem(cfg.tokenKey);
    if (legacy && !localStorage.getItem(cfg.tokenKey)) {
      localStorage.setItem(cfg.tokenKey, legacy);
      const legacyMe = sessionStorage.getItem(cfg.tokenKey + "_me");
      if (legacyMe) localStorage.setItem(cfg.tokenKey + "_me", legacyMe);
    }
  } catch (e) {}
  return { setup, setPullToRefresh, api, login, token, me, clearSession, wipeClientState, setOnWipe, showLogin, toast, esc, money, num, time, day, statusBadge, empty, skeleton, icons, STATUS };
})();
