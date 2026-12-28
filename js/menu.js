(function () {
  "use strict";

  var WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var WEEKDAY_LONG = {
    Sun: "Sunday",
    Mon: "Monday",
    Tue: "Tuesday",
    Wed: "Wednesday",
    Thu: "Thursday",
    Fri: "Friday",
    Sat: "Saturday"
  };
  var OPEN_DAYS = { Wed: true, Thu: true, Fri: true, Sat: true, Sun: true };
  var HOLIDAY_CLOSURES = {
    "2026-12-24": "Christmas Eve",
    "2026-12-25": "Christmas Day"
  };

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function easternParts(now) {
    var fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    });
    var parts = {};
    fmt.formatToParts(now || new Date()).forEach(function (part) {
      parts[part.type] = part.value;
    });
    var hour = Number(parts.hour);
    if (hour === 24) hour = 0;
    return {
      day: parts.weekday,
      ymd: parts.year + "-" + parts.month + "-" + parts.day,
      mins: hour * 60 + Number(parts.minute)
    };
  }

  function addDays(ymd, days) {
    var bits = ymd.split("-");
    var dt = new Date(Date.UTC(Number(bits[0]), Number(bits[1]) - 1, Number(bits[2])) + days * 86400000);
    return dt.getUTCFullYear() + "-" + pad2(dt.getUTCMonth() + 1) + "-" + pad2(dt.getUTCDate());
  }

  function weekdayShort(ymd) {
    var bits = ymd.split("-");
    return WEEKDAY_SHORT[new Date(Date.UTC(Number(bits[0]), Number(bits[1]) - 1, Number(bits[2]))).getUTCDay()];
  }

  function isServiceDay(ymd, day) {
    return !!OPEN_DAYS[day] && !HOLIDAY_CLOSURES[ymd];
  }

  function nextOpenWhen(ymd) {
    var i;
    for (i = 1; i <= 14; i += 1) {
      var nextYmd = addDays(ymd, i);
      var nextDay = weekdayShort(nextYmd);
      if (isServiceDay(nextYmd, nextDay)) {
        return WEEKDAY_LONG[nextDay] + " at 6:00 AM";
      }
    }
    return "Wednesday at 6:00 AM";
  }

  function regularHoursStatus(now) {
    var info = easternParts(now);
    var openMin = 6 * 60;
    var closeMin = 15 * 60;
    var closure = HOLIDAY_CLOSURES[info.ymd];

    if (closure) {
      return {
        open: false,
        day: info.day,
        exception: true,
        text: "Closed today · " + closure + " · Opens " + nextOpenWhen(info.ymd)
      };
    }

    if (isServiceDay(info.ymd, info.day) && info.mins >= openMin && info.mins < closeMin) {
      return { open: true, day: info.day, text: "Open now · Closes at 3:00 PM" };
    }

    var when = isServiceDay(info.ymd, info.day) && info.mins < openMin
      ? "today at 6:00 AM"
      : nextOpenWhen(info.ymd);
    return { open: false, day: info.day, text: "Closed now · Opens " + when };
  }

  function norm(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { regularHoursStatus: regularHoursStatus, norm: norm };
  }

  if (typeof document === "undefined") {
    return;
  }

  var header = document.querySelector(".site-header");
  var filtersEl = document.querySelector(".filters");
  var search = document.getElementById("menu-search");
  var clearBtn = document.getElementById("search-clear");
  var status = document.getElementById("menu-status");
  var empty = document.getElementById("menu-empty");
  var showAllBtn = document.getElementById("show-all-matches");
  var sections = Array.prototype.slice.call(document.querySelectorAll(".menu-section"));
  var items = Array.prototype.slice.call(document.querySelectorAll(".menu-list .item"));
  var category = "all";

  function setOffsets() {
    if (header) {
      document.documentElement.style.setProperty("--header-h", header.offsetHeight + "px");
    }
    if (filtersEl) {
      document.documentElement.style.setProperty("--filters-h", filtersEl.offsetHeight + "px");
    }
  }

  function categoryLabel() {
    var btn = document.querySelector('.filters button[data-category="' + category + '"]');
    return btn ? btn.textContent.trim() : "this category";
  }

  function catOk(el) {
    if (category === "all") return true;
    return (el.getAttribute("data-category") || "").split(/\s+/).indexOf(category) !== -1;
  }

  function textOk(el, query) {
    if (!query) return true;
    return (el.getAttribute("data-search") || "").indexOf(query) !== -1;
  }

  function apply() {
    var query = norm(search ? search.value : "");
    var shownItems = 0;
    var shownExtras = 0;

    sections.forEach(function (section) {
      var sectionItems = Array.prototype.slice.call(section.querySelectorAll(".item"));
      sectionItems.forEach(function (item) {
        var show = catOk(item) && textOk(item, query);
        item.hidden = !show;
        if (show) shownItems += 1;
      });

      Array.prototype.forEach.call(section.querySelectorAll(".menu-box, .menu-note"), function (extra) {
        if (!catOk(extra)) {
          extra.hidden = true;
          return;
        }
        var anyItem = sectionItems.some(function (item) { return !item.hidden; });
        var showExtra = !query || textOk(extra, query) || anyItem;
        extra.hidden = !showExtra;
        if (showExtra) shownExtras += 1;
      });

      Array.prototype.forEach.call(section.querySelectorAll(".subhead-row"), function (row) {
        var group = row.getAttribute("data-subgroup");
        var any = sectionItems.some(function (item) {
          return !item.hidden && item.getAttribute("data-subgroup") === group;
        });
        row.hidden = !any;
      });

      var anyVisible = section.querySelector(".item:not([hidden]), .menu-box:not([hidden]), .menu-note:not([hidden])");
      section.hidden = !anyVisible;
    });

    Array.prototype.forEach.call(document.querySelectorAll(".menu-group"), function (group) {
      group.hidden = !group.querySelector(".menu-section:not([hidden])");
      Array.prototype.forEach.call(group.querySelectorAll(":scope > h3"), function (heading) {
        var next = heading.nextElementSibling;
        while (next && next.tagName === "H3") next = next.nextElementSibling;
        heading.hidden = !(next && next.classList.contains("menu-section") && !next.hidden);
      });
    });

    var total = shownItems + shownExtras;
    var allHits = 0;
    if (query && category !== "all" && total === 0) {
      allHits = items.filter(function (item) { return textOk(item, query); }).length;
    }

    var message;
    if (!query && category === "all") {
      message = "Showing " + shownItems + " menu items.";
    } else if (total === 0 && allHits > 0) {
      message = "No matches in " + categoryLabel() + ". " + allHits + " " + (allHits === 1 ? "match" : "matches") + " in the full menu.";
    } else if (total === 0) {
      message = query ? "No menu items match “" + search.value.trim() + "”." : "Nothing is listed in " + categoryLabel() + ".";
    } else if (shownItems === 0) {
      message = "Showing a matching menu note.";
    } else if (query || category !== "all") {
      message = "Showing " + shownItems + " menu item" + (shownItems === 1 ? "" : "s") + ".";
    } else {
      message = "Showing " + shownItems + " menu items.";
    }

    if (status) status.textContent = message;
    if (empty) empty.hidden = !(total === 0 && allHits > 0);
    if (showAllBtn) showAllBtn.hidden = !(total === 0 && allHits > 0);
    if (clearBtn) clearBtn.hidden = !(search && search.value);
  }

  function setCategory(next, scrollButton) {
    category = next;
    Array.prototype.forEach.call(document.querySelectorAll(".filters button"), function (btn) {
      var on = btn.getAttribute("data-category") === next;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (on && scrollButton) {
        btn.scrollIntoView({ inline: "center", block: "nearest" });
      }
    });
    apply();
  }

  if (filtersEl) {
    filtersEl.addEventListener("click", function (event) {
      var btn = event.target.closest("button[data-category]");
      if (!btn) return;
      setCategory(btn.getAttribute("data-category"), true);
    });
  }

  if (search) {
    search.addEventListener("input", apply);
  }

  if (clearBtn && search) {
    clearBtn.addEventListener("click", function () {
      search.value = "";
      apply();
      search.focus();
    });
  }

  if (showAllBtn) {
    showAllBtn.addEventListener("click", function () {
      setCategory("all", true);
    });
  }

  function revealHash() {
    var id = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    if (!id) return;
    var el = document.getElementById(id);
    if (!el) return;
    if (el.classList.contains("item")) {
      if (search) search.value = "";
      setCategory("all", false);
    }
    window.requestAnimationFrame(function () {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      Array.prototype.forEach.call(document.querySelectorAll(".is-highlight"), function (node) {
        node.classList.remove("is-highlight");
      });
      if (el.classList.contains("item")) {
        el.classList.add("is-highlight");
        el.setAttribute("tabindex", "-1");
        el.focus({ preventScroll: true });
      }
    });
  }

  function paintHours() {
    var info = regularHoursStatus(new Date());
    var statusEl = document.getElementById("hours-status");
    if (statusEl) {
      statusEl.textContent = info.exception ? info.text : info.text + " · Regular hours";
      statusEl.classList.toggle("is-open", info.open);
      statusEl.classList.toggle("is-closed", !info.open);
    }
    var row = document.querySelector('.hours tr[data-day="' + info.day + '"]');
    if (row) row.classList.add("is-today");
  }

  function watchNav() {
    var links = Array.prototype.slice.call(document.querySelectorAll(".site-nav a"));
    var hashLinks = [];
    var targets = [];
    links.forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (href.charAt(0) !== "#") return;
      var target = document.getElementById(href.slice(1));
      if (!target) return;
      hashLinks.push(link);
      targets.push(target);
    });
    if (!("IntersectionObserver" in window) || !targets.length) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        hashLinks.forEach(function (link) {
          if (link.getAttribute("href") === "#" + entry.target.id) {
            link.setAttribute("aria-current", "true");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0.01 });
    targets.forEach(function (target) { observer.observe(target); });
  }

  setOffsets();
  apply();
  paintHours();
  watchNav();
  window.addEventListener("resize", setOffsets);
  window.addEventListener("hashchange", revealHash);
  if (location.hash) revealHash();
})();
