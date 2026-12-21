(function () {
  var KEY = "cp_inflow_v1";
  var TTL = 30 * 24 * 60 * 60 * 1000;
  var TRACK_KEYS = [
    "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
    "NaPm", "napm", "n_media", "n_query", "n_ad", "n_keyword", "n_rank", "n_campaign", "n_ad_group",
    "ttclid", "gclid", "fbclid", "kclid"
  ];

  function readStore() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !data.saved_at || Date.now() - data.saved_at > TTL) return null;
      return data;
    } catch (err) {
      return null;
    }
  }

  function currentCapture() {
    var params = new URLSearchParams(window.location.search || "");
    var data = {
      landing_url: String(window.location.href || "").slice(0, 500),
      referrer: String(document.referrer || "").slice(0, 500),
      saved_at: Date.now(),
      tagged: false
    };
    for (var i = 0; i < TRACK_KEYS.length; i += 1) {
      var key = TRACK_KEYS[i];
      var value = params.get(key);
      if (!value && key === "NaPm") value = params.get("napm");
      if (value) {
        data[key] = String(value).slice(0, 180);
        data.tagged = true;
      }
    }
    return data;
  }

  function persist() {
    var current = currentCapture();
    var stored = readStore();
    if (current.tagged || !stored) {
      try { localStorage.setItem(KEY, JSON.stringify(current)); } catch (err) {}
      return current;
    }
    return stored;
  }

  window.CpInflow = {
    capture: persist,
    payload: function () {
      var data = persist() || {};
      var out = {};
      Object.keys(data).forEach(function (key) {
        if (key === "saved_at" || key === "tagged") return;
        if (data[key]) out[key] = data[key];
      });
      return out;
    }
  };

  persist();
})();
