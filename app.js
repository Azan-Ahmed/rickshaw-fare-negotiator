"use strict";
/* Rickshaw Fare Negotiator — pure game logic first, DOM wiring at the bottom.
   Logic is exported for Node tests; in the browser it just runs. */

var ROUTES = [
  { id: "tsc-shahbagh",        from: "TSC",          to: "Shahbagh",      km: 1.2, note: "DU gate to the crossing" },
  { id: "farmgate-karwan",     from: "Farmgate",     to: "Karwan Bazar",  km: 1.1, note: "Short hop, big jam" },
  { id: "mirpur10-mirpur1",    from: "Mirpur 10",    to: "Mirpur 1",      km: 2.6, note: "Straight down the avenue" },
  { id: "dhanmondi27-sciencelab", from: "Dhanmondi 27", to: "Science Lab", km: 2.2, note: "Via Satmasjid Road" },
  { id: "motijheel-gulistan",  from: "Motijheel",    to: "Gulistan",      km: 1.8, note: "Office-hour rush" },
  { id: "uttara-airport",      from: "Uttara Sector 7", to: "Airport area", km: 2.9, note: "Short hop toward the terminal" },
  { id: "banani-gulshan2",     from: "Banani",       to: "Gulshan 2",     km: 2.4, note: "Lake-side roads" },
  { id: "newmarket-du",        from: "New Market",   to: "Dhaka University", km: 1.6, note: "Nilkhet side" }
];

var CONDITIONS = {
  time:    [ { id: "morning", label: "Morning",       mult: 1.00 },
             { id: "noon",    label: "Midday heat",   mult: 0.95 },
             { id: "evening", label: "Evening rush",  mult: 1.15 },
             { id: "night",   label: "Late night",    mult: 1.25 } ],
  traffic: [ { id: "light",    label: "Light traffic", mult: 1.00 },
             { id: "moderate", label: "Moderate jam",  mult: 1.12 },
             { id: "gridlock", label: "Full gridlock", mult: 1.30 } ],
  weather: [ { id: "clear", label: "Clear sky",   mult: 1.00 },
             { id: "rain",  label: "Rain",        mult: 1.25 },
             { id: "storm", label: "Heavy rain",  mult: 1.45 } ],
  mood:    [ { id: "cheerful", label: "Cheerful",  mult: 0.95 },
             { id: "neutral",  label: "Neutral",   mult: 1.00 },
             { id: "tired",    label: "Tired",     mult: 1.08 },
             { id: "grumpy",   label: "Grumpy",    mult: 1.15 } ]
};

var MAMAS = [
  { name: "Mama Rahim",  title: "easy-going, first tea of the day" },
  { name: "Mama Selim",  title: "knows every shortcut" },
  { name: "Mama Karim",  title: "twenty years on this route" },
  { name: "Mama Jamal",  title: "legend. Bargains for sport." }
];

var LINES = {
  open: [
    "Uthen, uthen. Bhalo kore boshen. — Hop on, sit comfortably.",
    "Jaben? Rasta ektu jam, kintu ami shortcut jani. — There's traffic, but I know a shortcut.",
    "Aajke brishti/bhir, bujhen to obostha. — You can see the conditions today."
  ],
  counter: [
    "Na mama, eto kom e hobe na. Ektu baran. — Too low, raise it a little.",
    "Ar ektu den, tailei choli. — A little more and we go.",
    "Apni o khushi, ami o khushi — majhamajhi ashen. — Meet me in the middle.",
    "Petrol na, paa diye chalai. Dam ta bujhen. — It's my legs, not petrol. Understand the price."
  ],
  lowball: [
    "Ei dam e to cha o pawa jay na! — You can't even get tea for that!",
    "Mama, moja koren naki? — Are you joking with me?",
    "Eto kom bolle mon kharap hoy. — Such a low offer hurts."
  ],
  accept: [
    "Thik ache, uthen. Allah bhorosha. — Okay, hop on. Let's go.",
    "Hobe, cholen. — Done, let's go.",
    "Apnar jonno raji holam. — For you, I agree."
  ],
  walk: [
    "Na mama, apni onno rickshaw dekhen. — Please find another rickshaw.",
    "Ami gelam. Bhalo thakben. — I'm off. Take care."
  ]
};

function round5(n) { return Math.max(5, Math.round(n / 5) * 5); }
function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

function conditionMult(conditions) {
  var m = 1;
  ["time", "traffic", "weather", "mood"].forEach(function (key) {
    var list = CONDITIONS[key];
    var found = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === conditions[key]) found = list[i];
    if (found) m *= found.mult;
  });
  return m;
}

/* Fair fare: base ৳30 + ৳22/km, scaled by conditions, rounded to ৳5. */
function fairFare(route, conditions) {
  var base = 30 + route.km * 22;
  return round5(base * conditionMult(conditions));
}

/* Mama's secret minimum as a multiple of fair fare; drops each round. */
function thresholdFactor(level, round) {
  var start = Math.min(1.30 + (level - 1) * 0.05, 1.50);
  var floor = Math.min(0.95 + (level - 1) * 0.04, 1.13);
  return Math.max(floor, start - (round - 1) * 0.06);
}
function thresholdFare(game) {
  return round5(game.fair * thresholdFactor(game.level, game.round));
}

function createGame(opts) {
  var rng = opts.rng || Math.random;
  var level = Math.max(1, opts.level || 1);
  var fair = fairFare(opts.route, opts.conditions);
  var askFactor = clamp(1.6 + rng() * 0.6 + (level - 1) * 0.04, 1.6, 2.2);
  var ask = round5(fair * askFactor);
  return {
    route: opts.route, conditions: opts.conditions, level: level,
    mama: MAMAS[Math.min(level - 1, MAMAS.length - 1)],
    fair: fair, initialAsk: ask, ask: ask,
    round: 1, patience: clamp(100 - (level - 1) * 8, 60, 100),
    insultCount: 0, lowballCount: 0,
    status: "playing", finalFare: null, history: []
  };
}

function pickLine(kind, rng) {
  var arr = LINES[kind];
  return arr[Math.floor((rng || Math.random)() * arr.length) % arr.length];
}

/* Make an offer. Returns {status, counter, line, ...}; mutates game. */
function makeOffer(game, offer, rng) {
  if (game.status !== "playing") return { status: game.status, line: "" };
  offer = round5(Number(offer) || 0);
  var threshold = thresholdFare(game);
  game.history.push({ who: "you", amount: offer, round: game.round });

  var insulting = offer < game.fair * 0.55;
  var lowball = offer < game.fair * 0.75;

  if (offer >= threshold) {
    game.status = "accepted";
    game.finalFare = Math.min(offer, game.ask);
    return { status: "accepted", finalFare: game.finalFare, line: pickLine("accept", rng) };
  }

  if (insulting) { game.insultCount++; game.patience -= 34; }
  else if (lowball) { game.lowballCount++; game.patience -= 18; }
  else { game.patience -= 6; }

  if (game.insultCount >= 3 || game.patience <= 0) {
    game.status = "walked";
    game.patience = Math.max(0, game.patience);
    return { status: "walked", line: pickLine("walk", rng) };
  }

  /* Counter: meet partway, but never below next round's threshold,
     never at/above the current ask, always above the player's offer. */
  var nextThreshold = round5(game.fair * thresholdFactor(game.level, game.round + 1));
  var counter = round5(Math.max(nextThreshold, (game.ask + offer) / 2));
  if (counter >= game.ask) counter = round5(game.ask - 5);
  if (counter <= offer) counter = round5(offer + 5);
  game.ask = counter;
  game.history.push({ who: "mama", amount: counter, round: game.round });
  game.round++;
  return {
    status: "counter", counter: counter,
    line: pickLine(insulting || lowball ? "lowball" : "counter", rng)
  };
}

function gradeFor(finalFare, fair) {
  var ratio = finalFare / fair;
  if (ratio <= 0.98) return "S";
  if (ratio <= 1.10) return "A";
  if (ratio <= 1.25) return "B";
  return "C";
}

function scoreGame(game) {
  if (game.status !== "accepted") {
    return { grade: null, savings: 0, rounds: game.round, ratio: null };
  }
  return {
    grade: gradeFor(game.finalFare, game.fair),
    savings: game.initialAsk - game.finalFare,
    rounds: game.round,
    ratio: game.finalFare / game.fair
  };
}

function randomConditions(rng) {
  rng = rng || Math.random;
  var out = {};
  Object.keys(CONDITIONS).forEach(function (key) {
    var list = CONDITIONS[key];
    out[key] = list[Math.floor(rng() * list.length) % list.length].id;
  });
  return out;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    ROUTES: ROUTES, CONDITIONS: CONDITIONS, MAMAS: MAMAS,
    round5: round5, fairFare: fairFare, conditionMult: conditionMult,
    thresholdFactor: thresholdFactor, thresholdFare: thresholdFare,
    createGame: createGame, makeOffer: makeOffer,
    gradeFor: gradeFor, scoreGame: scoreGame, randomConditions: randomConditions
  };
}

/* ---------------- Browser UI ---------------- */
if (typeof document !== "undefined") {
  (function () {
    var $ = function (id) { return document.getElementById(id); };
    var selectedRoute = ROUTES[0];
    var conditions = randomConditions();
    var level = 1, totalSavings = 0, game = null;

    var best = null;
    try { best = JSON.parse(localStorage.getItem("rickshaw-best") || "null"); } catch (e) { best = null; }

    function taka(n) { return "৳" + n; }
    function condLabel(key) {
      var list = CONDITIONS[key];
      for (var i = 0; i < list.length; i++) if (list[i].id === conditions[key]) return list[i].label;
      return conditions[key];
    }
    function updateStats() {
      $("levelStat").textContent = level;
      $("savingsStat").textContent = taka(totalSavings);
      $("bestStat").textContent = best ? best.grade + " · " + taka(best.savings) + " saved" : "—";
    }

    function renderRoutes() {
      var grid = $("routeGrid");
      grid.innerHTML = "";
      ROUTES.forEach(function (r) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "route" + (r.id === selectedRoute.id ? " selected" : "");
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", r.id === selectedRoute.id ? "true" : "false");
        b.innerHTML = '<span class="from-to"></span><span class="meta"></span>';
        b.querySelector(".from-to").innerHTML =
          escapeHtml(r.from) + ' <span class="arrow">→</span> ' + escapeHtml(r.to);
        b.querySelector(".meta").textContent = "≈ " + r.km.toFixed(1) + " km · " + r.note;
        b.addEventListener("click", function () { selectedRoute = r; renderRoutes(); });
        grid.appendChild(b);
      });
    }
    function escapeHtml(s) {
      return s.replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }
    function renderConditions() {
      var labels = { time: "Time", traffic: "Traffic", weather: "Weather", mood: "Mama's mood" };
      $("conditionGrid").innerHTML = Object.keys(labels).map(function (key) {
        return '<div class="condition"><span>' + labels[key] + "</span><strong>" +
          escapeHtml(condLabel(key)) + "</strong></div>";
      }).join("");
    }

    function setOfferEnabled(on) {
      $("offerRange").disabled = !on;
      $("offerInput").disabled = !on;
      $("offerBtn").disabled = !on;
      Array.prototype.forEach.call($("quickRow").children, function (b) { b.disabled = !on; });
    }
    function syncOffer(value) {
      var v = clamp(round5(value), 5, game ? game.ask : 500);
      $("offerRange").value = v;
      $("offerInput").value = v;
    }
    function renderQuick() {
      var row = $("quickRow");
      row.innerHTML = "";
      if (!game) return;
      [0.5, 0.65, 0.8].forEach(function (f) {
        var amt = round5(game.ask * f);
        var b = document.createElement("button");
        b.type = "button"; b.className = "quick";
        b.disabled = game.status !== "playing";
        b.textContent = taka(amt) + " (" + Math.round(f * 100) + "% of ask)";
        b.addEventListener("click", function () { syncOffer(amt); });
        row.appendChild(b);
      });
      var accept = document.createElement("button");
      accept.type = "button"; accept.className = "quick";
      accept.disabled = game.status !== "playing";
      accept.textContent = "Accept " + taka(game.ask);
      accept.addEventListener("click", function () { syncOffer(game.ask); });
      row.appendChild(accept);
    }
    function renderGame(line) {
      if (!game) return;
      $("ticketRoute").textContent = game.route.from + " → " + game.route.to +
        " (≈" + game.route.km.toFixed(1) + " km)";
      $("ticketMama").textContent = game.mama.name + " — " + game.mama.title;
      $("ticketRound").textContent = game.status === "playing" ? game.round : "done";
      if (line) $("dialogue").textContent = line;
      $("askLine").textContent = game.status === "playing"
        ? "Mama asks: " + taka(game.ask) : "";
      var p = clamp(game.patience, 0, 100);
      var fill = $("patienceFill");
      fill.style.width = p + "%";
      fill.className = p <= 30 ? "low" : (p <= 60 ? "mid" : "");
      $("patienceMeter").setAttribute("aria-valuenow", Math.round(p));
      $("patienceLabel").textContent =
        p > 60 ? "calm" : p > 30 ? "getting annoyed" : p > 0 ? "about to leave!" : "gone";
      var range = $("offerRange");
      range.max = game.ask;
      renderQuick();
      $("history").innerHTML = game.history.map(function (h) {
        return "<li><span class=\"who\">Round " + h.round + " · " +
          (h.who === "you" ? "You offered" : "Mama countered") +
          '</span><span class="amt">' + taka(h.amount) + "</span></li>";
      }).join("");
    }

    function startGame() {
      game = createGame({ route: selectedRoute, conditions: conditions, level: level });
      $("result").hidden = true;
      $("resultActions").hidden = true;
      setOfferEnabled(true);
      syncOffer(round5(game.ask * 0.6));
      renderGame(pickLine("open"));
      updateStats();
      $("gamePanel").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function finish(result) {
      setOfferEnabled(false);
      var box = $("result");
      box.hidden = false;
      $("resultActions").hidden = false;
      if (result.status === "accepted") {
        var s = scoreGame(game);
        totalSavings += s.savings;
        if (!best || s.savings > best.savings) {
          best = { grade: s.grade, savings: s.savings };
          try { localStorage.setItem("rickshaw-best", JSON.stringify(best)); } catch (e) {}
        }
        box.className = "result";
        box.innerHTML = '<span class="grade">' + s.grade + "</span>" +
          "<h3>Deal! " + taka(game.finalFare) + "</h3>" +
          "<p>Fair fare was <strong>" + taka(game.fair) + "</strong> — you paid " +
          Math.round(s.ratio * 100) + "% of fair.</p>" +
          "<p>Mama started at " + taka(game.initialAsk) + ", so you saved <strong>" +
          taka(s.savings) + "</strong> in " + s.rounds + (s.rounds === 1 ? " round" : " rounds") + ".</p>" +
          "<p>Total saved this run: <strong>" + taka(totalSavings) + "</strong>. " +
          "Next mama will be tougher.</p>";
        $("nextBtn").textContent = "Next route (level " + (level + 1) + ") →";
      } else {
        box.className = "result walked";
        box.innerHTML = "<h3>He pedalled away 🚶</h3>" +
          "<p>The fair fare was <strong>" + taka(game.fair) + "</strong>. " +
          "Offers that far below fair read as an insult, not a bargain.</p>" +
          "<p>No savings this route. Try again — start closer, then inch up.</p>";
        $("nextBtn").textContent = "Try another route →";
      }
      renderGame(result.line);
      updateStats();
    }

    $("randomBtn").addEventListener("click", function () {
      conditions = randomConditions(); renderConditions();
    });
    $("startBtn").addEventListener("click", startGame);
    $("offerRange").addEventListener("input", function () { syncOffer(Number(this.value)); });
    $("offerInput").addEventListener("change", function () { syncOffer(Number(this.value)); });
    $("offerBtn").addEventListener("click", function () {
      if (!game || game.status !== "playing") return;
      var result = makeOffer(game, Number($("offerInput").value));
      if (result.status === "counter") {
        syncOffer(round5((Number($("offerInput").value) + game.ask) / 2));
        renderGame(result.line);
      } else {
        finish(result);
      }
    });
    $("nextBtn").addEventListener("click", function () {
      if (game && game.status === "accepted") level++;
      var idx = ROUTES.indexOf(selectedRoute);
      selectedRoute = ROUTES[(idx + 1) % ROUTES.length];
      conditions = randomConditions();
      renderRoutes(); renderConditions(); startGame();
    });
    $("restartBtn").addEventListener("click", function () {
      level = 1; totalSavings = 0; updateStats(); startGame();
    });

    renderRoutes(); renderConditions(); updateStats();
  })();
}
