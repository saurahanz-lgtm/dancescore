const navByRole = {
  admin: [
    ["dashboard", "Dashboard", "D"],
    ["competition", "Competition Setup", "C"],
    ["dance-config", "Latin & Standard", "L"],
    ["round-config", "Rounds & Dances", "R"],
    ["couples", "Couple Management", "P"],
    ["judges", "Judge Assignment", "J"],
    ["passport", "Athlete Passport", "A"],
    ["qr", "QR Verification", "Q"],
    ["sync", "Offline Sync", "S"]
  ],
  judge: [
    ["judge-dashboard", "Judge Dashboard", "D"],
    ["assigned", "Assigned Competition", "C"],
    ["recall", "Elimination Recall", "E"],
    ["final-ranking", "Final Rankings", "F"],
    ["components", "TQ / MM / PS / CP", "4"],
    ["confirmation", "Submission Confirmation", "✓"],
    ["offline-status", "Offline Submission", "O"]
  ],
  viewer: [
    ["results", "Competition Results", "R"],
    ["qualified", "Qualified Couples", "Q"],
    ["rankings", "Final Rankings", "F"],
    ["records", "Athlete Records", "A"]
  ]
};

const roleMeta = {
  admin: ["Alex Morgan", "Administrator", "AM"],
  judge: ["Maria Santos", "Adjudicator", "MS"],
  viewer: ["Public Viewer", "Guest", "PV"]
};

let currentRole = "admin";
let currentScreen = "dashboard";

const coupleRows = [
  ["101", "Daniel & Sofia", "Elite Club", "Latin", "4"],
  ["102", "Marcus & Elena", "North Dance", "Latin", "5"],
  ["103", "James & Mia", "Metro Studio", "Latin", "3"],
  ["104", "Leo & Ava", "Royal Ballroom", "Latin", "6"]
];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function status(label, kind = "") {
  return `<span class="status ${kind}">${escapeHtml(label)}</span>`;
}

function navItem([id, label, icon]) {
  return `<button class="nav-link ${id === currentScreen ? "active" : ""}" data-screen="${id}">
    <span class="nav-icon">${icon}</span><span>${label}</span>
  </button>`;
}

function renderNavigation() {
  document.getElementById("sideNav").innerHTML =
    navByRole[currentRole].map(navItem).join("");
  document.querySelectorAll(".role-button").forEach(button =>
    button.classList.toggle("active", button.dataset.role === currentRole));
  const meta = roleMeta[currentRole];
  document.getElementById("userName").textContent = meta[0];
  document.getElementById("userRole").textContent = meta[1];
  document.getElementById("avatar").textContent = meta[2];
}

function pageHeader(title, subtitle, action = "") {
  return `<div class="page-header">
    <div><h1>${title}</h1><p>${subtitle}</p></div>
    ${action}
  </div>`;
}

function table(headers, rows) {
  return `<div class="table-wrap"><table>
    <thead><tr>${headers.map(header => `<th>${header}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody>
  </table></div>`;
}

function renderDashboard() {
  return pageHeader("Competition Dashboard", "Metro Ballroom Open 2026") +
    `<div class="grid grid-4">
      ${metric("Competitions", "12", "2 active")}
      ${metric("Registered Couples", "248", "+18 today")}
      ${metric("Judges", "16", "12 assigned")}
      ${metric("Pending Sync", "3", "Needs attention")}
    </div>
    <div class="grid grid-2" style="margin-top:12px">
      <div class="card"><div class="card-header"><h2>Today’s Schedule</h2><button class="button small" data-go="round-config">View rounds</button></div>
      ${table(["Time", "Category", "Round", "Status"], [
        ["09:00", "Senior Latin", "Recall", status("Open", "open")],
        ["11:30", "Under-21 Standard", "Semi-final", status("Scheduled", "pending")],
        ["14:00", "Adult Latin", "Final", status("Pending", "pending")]
      ])}</div>
      <div class="card"><div class="card-header"><h2>Recent Activity</h2><button class="button small" data-go="sync">View sync</button></div>
      <div class="card-body timeline">
        <div class="timeline-item"><strong>Judge 5 submitted recall marks</strong><span>Senior Latin · 2 minutes ago</span></div>
        <div class="timeline-item"><strong>Couple #104 checked in</strong><span>QR verification · 8 minutes ago</span></div>
        <div class="timeline-item"><strong>Final rankings opened</strong><span>Under-21 Standard · 24 minutes ago</span></div>
      </div></div>
    </div>`;
}

function metric(label, value, trend) {
  return `<div class="card metric-card"><div class="label">${label}</div><div class="value">${value}</div><div class="trend">${trend}</div></div>`;
}

function renderCompetition() {
  return pageHeader("Competition Setup", "Create and configure the event",
    `<button class="button primary" data-action="save">Save competition</button>`) +
    `<div class="card"><div class="card-header"><h2>Competition details</h2>${status("Draft", "pending")}</div>
    <div class="card-body"><div class="form-grid">
      ${field("Competition name", "Metro Ballroom Open 2026")}
      ${field("Organizer", "Metro Dance Federation")}
      ${field("Date", "2026-12-10", "date")}
      ${field("End date", "2026-12-12", "date")}
      ${field("Venue", "Metro Convention Hall")}
      ${field("Timezone", "Asia/Manila", "select", ["Asia/Manila", "UTC"])}
      ${field("Visibility", "Draft", "select", ["Draft", "Internal", "Public"])}
      ${field("Status", "Draft", "select", ["Draft", "Active", "Completed", "Archived"])}
    </div><div class="toggle-row"><div><strong style="font-size:12px">Allow QR check-in</strong><br><span style="font-size:11px;color:var(--muted)">Enable staff QR verification</span></div><button class="toggle on" aria-label="Toggle QR check-in"></button></div>
    <div class="toggle-row"><div><strong style="font-size:12px">Offline judging</strong><br><span style="font-size:11px;color:var(--muted)">Allow submissions from cached rounds</span></div><button class="toggle on" aria-label="Toggle offline judging"></button></div></div></div>`;
}

function field(label, value = "", type = "text", options = []) {
  const input = type === "select"
    ? `<select>${options.map(option => `<option>${option}</option>`).join("")}</select>`
    : `<input type="${type}" value="${escapeHtml(value)}">`;
  return `<div class="field"><label>${label}</label>${input}</div>`;
}

function renderDanceConfig() {
  return pageHeader("Latin & Standard Configuration", "Select the competition dances",
    `<button class="button primary" data-action="save">Save configuration</button>`) +
    `<div class="tabs"><button class="tab active">Latin</button><button class="tab">Standard</button></div>
    <div class="grid grid-2">
      <div class="card"><div class="card-header"><h2>Latin dances</h2>${status("Enabled", "active")}</div>
      <div class="card-body">${["Cha Cha", "Samba", "Rumba", "Paso Doble", "Jive"].map((dance, i) =>
        `<div class="toggle-row"><strong style="font-size:12px">${i + 1}. ${dance}</strong><button class="toggle on" aria-label="Toggle ${dance}"></button></div>`).join("")}</div></div>
      <div class="card"><div class="card-header"><h2>Standard dances</h2>${status("Available", "pending")}</div>
      <div class="card-body">${["Waltz", "Tango", "Viennese Waltz", "Slow Foxtrot", "Quickstep"].map(dance =>
        `<div class="toggle-row"><strong style="font-size:12px">${dance}</strong><button class="toggle" aria-label="Toggle ${dance}"></button></div>`).join("")}</div></div>
    </div>`;
}

function renderRoundConfig() {
  return pageHeader("Round, Grade & Dance Selection", "Configure a competition round",
    `<button class="button primary" data-action="create">Create round</button>`) +
    `<div class="card"><div class="card-header"><h2>Round configuration</h2></div><div class="card-body">
      <div class="form-grid three">
        ${field("Category", "", "select", ["Senior Latin", "Under-21 Latin", "Adult Standard"])}
        ${field("Grade", "", "select", ["Novice", "Intermediate", "Advanced", "Championship"])}
        ${field("Dance style", "", "select", ["Latin", "Standard", "Combined"])}
        ${field("Round type", "", "select", ["Elimination", "Recall", "Semi-final", "Final"])}
        ${field("Scoring method", "", "select", ["Majority Recall", "Skating System", "Four Components"])}
        ${field("Qualified count", "12")}
      </div>
      <div class="field" style="margin-top:12px"><label>Scheduled dances</label>
        <div class="action-row">${["Cha Cha", "Samba", "Rumba", "Paso Doble", "Jive"].map(d => `<button class="button small">${d}</button>`).join("")}</div>
      </div>
    </div></div>
    <div class="card" style="margin-top:12px"><div class="card-header"><h2>Rounds</h2></div>
    ${table(["#", "Category", "Round", "Dances", "Status"], [
      ["1", "Senior Latin", "Elimination", "5 dances", status("Closed")],
      ["2", "Senior Latin", "Final", "5 dances", status("Open", "open")]
    ])}</div>`;
}

function renderCouples() {
  return pageHeader("Couple Management", "248 registered couples",
    `<button class="button primary" data-action="add">+ Add couple</button>`) +
    `<div class="card"><div class="card-header"><h2>Registered couples</h2><div class="action-row"><button class="button small">Import</button><button class="button small">Export</button></div></div>
    ${table(["Bib", "Couple", "Club", "Style", "Rounds", ""],
      coupleRows.map(row => [...row, `<button class="button small" data-go="passport">View</button>`]))}</div>`;
}

function renderJudges() {
  return pageHeader("Judge Assignment", "Senior Latin · Final",
    `<button class="button primary" data-action="assign">Assign judge</button>`) +
    `<div class="card"><div class="card-header"><h2>Assigned adjudicators</h2>${status("7 / 7 Assigned", "active")}</div>
    ${table(["Judge", "Number", "Role", "Submission", ""],
      [["Maria Santos", "1", "Adjudicator", status("Submitted", "synced"), `<button class="button small">Replace</button>`],
       ["David Chen", "2", "Adjudicator", status("Submitted", "synced"), `<button class="button small">Replace</button>`],
       ["Ana Reyes", "3", "Chair", status("Pending", "pending"), `<button class="button small">Replace</button>`],
       ["Unassigned", "4", "Adjudicator", status("Pending", "pending"), `<button class="button small primary">Assign</button>`]])}</div>`;
}

function renderPassport() {
  return pageHeader("Athlete Digital Performance Passport", "Verified competition performance record",
    `<button class="button" data-action="print">Print passport</button>`) +
    `<div class="grid grid-2">
      <div class="card"><div class="card-header"><h2>Athlete profile</h2>${status("Verified", "active")}</div><div class="card-body">
        <div class="passport-header"><div class="passport-avatar">DS</div><div><strong>Daniel Santos</strong><br><span style="font-size:12px;color:var(--muted)">DS-2024-0182 · Philippines</span></div></div>
        <div class="form-grid" style="margin-top:16px">${field("Club", "Metro Elite")}${field("Partner", "Sofia Reyes")}${field("Grade", "Advanced")}${field("Style", "Latin")}</div>
      </div></div>
      <div class="card"><div class="card-header"><h2>Performance history</h2></div><div class="card-body timeline">
        <div class="timeline-item"><strong>1st Place · Metro Ballroom Open</strong><span>Senior Latin Final · December 2026</span></div>
        <div class="timeline-item"><strong>Qualified · National Championships</strong><span>Senior Latin Semi-final · July 2026</span></div>
        <div class="timeline-item"><strong>3rd Place · Island Classic</strong><span>Senior Latin Final · March 2026</span></div>
      </div></div>
    </div>`;
}

function renderQr() {
  return pageHeader("QR Verification & Check-In", "Scan an athlete or couple credential") +
    `<div class="qr-layout">
      <div class="card"><div class="card-header"><h2>Verification</h2></div><div class="card-body qr-panel">
        <div class="qr-box">${"<i></i>".repeat(64)}</div><p style="color:var(--muted);font-size:12px">Point camera at the event QR code</p>
        <button class="button primary full" data-action="scan">Open scanner</button>
      </div></div>
      <div class="card"><div class="card-header"><h2>Recent check-ins</h2>${status("Scanner ready", "active")}</div>
      ${table(["Time", "Entry", "Subject", "Result"], [
        ["09:42", "#104", "Leo & Ava", status("Verified", "active")],
        ["09:38", "#101", "Daniel & Sofia", status("Verified", "active")],
        ["09:31", "#219", "Unknown", status("Invalid", "danger")]
      ])}</div>
    </div>`;
}

function renderSync() {
  return pageHeader("Offline Sync Monitoring", "Device and submission synchronization",
    `<button class="button primary" data-action="sync">Synchronize now</button>`) +
    `<div class="grid grid-3">
      ${metric("Synced", "42", "This competition")}
      ${metric("Pending", "3", "Waiting for connection")}
      ${metric("Conflicts", "1", "Needs review")}
    </div>
    <div class="card" style="margin-top:12px"><div class="card-header"><h2>Submission queue</h2></div>
    ${table(["Judge", "Round", "Type", "Queued", "Status", ""], [
      ["Maria Santos", "Senior Latin Final", "Ranking", "12:04", status("Synced", "synced"), ""],
      ["Ana Reyes", "Adult Latin Recall", "Recall", "11:58", status("Pending", "pending"), `<button class="button small">Retry</button>`],
      ["David Chen", "Final Ranking", "Ranking", "11:51", status("Conflict", "danger"), `<button class="button small">Review</button>`]
    ])}</div>`;
}

function renderJudgeDashboard() {
  return pageHeader("Judge Dashboard", "Maria Santos · Adjudicator",
    `<button class="button" data-action="sync-status">Offline status</button>`) +
    `<div class="grid grid-3">
      ${metric("Assigned Rounds", "3", "Today")}
      ${metric("Submitted", "2", "Awaiting close")}
      ${metric("Next Round", "14:00", "Senior Latin Final")}
    </div>
    <div class="card" style="margin-top:12px"><div class="card-header"><h2>My assignments</h2></div>
    ${table(["Competition", "Category", "Round", "Status", ""], [
      ["Metro Ballroom Open", "Senior Latin", "Elimination", status("Submitted", "synced"), `<button class="button small" data-go="recall">Open</button>`],
      ["Metro Ballroom Open", "Senior Latin", "Final", status("Open", "open"), `<button class="button small primary" data-go="final-ranking">Judge</button>`],
      ["Metro Ballroom Open", "Under-21 Standard", "Four components", status("Scheduled", "pending"), `<button class="button small" data-go="components">Open</button>`]
    ])}</div>`;
}

function renderAssigned() {
  return pageHeader("Assigned Competition", "Metro Ballroom Open 2026",
    `<span>${status("Round open", "open")}</span>`) +
    `<div class="grid grid-2"><div class="card"><div class="card-header"><h2>Senior Latin Final</h2></div><div class="card-body">
      <div class="form-grid">${field("Round", "Final")}${field("Dances", "5 dances")}${field("Judge", "Maria Santos")}${field("Judge number", "1")}</div>
      <div class="action-row" style="margin-top:16px"><button class="button primary" data-go="final-ranking">Open ranking sheet</button><button class="button" data-go="components">Open components</button></div>
    </div></div>
    <div class="card"><div class="card-header"><h2>Round instructions</h2></div><div class="card-body" style="font-size:12px;line-height:1.7">
      <strong>Skating System</strong><br>Rank each finalist from 1 to 12. Submit only after every starting number has one unique rank.
    </div></div></div>`;
}

function renderRecall() {
  const rows = coupleRows.map((row, i) => [
    row[0], row[1], row[2],
    `<button class="recall-box ${i < 3 ? "checked" : ""}" aria-label="Toggle recall">${i < 3 ? "X" : ""}</button>`
  ]);
  return pageHeader("Elimination Recall Sheet", "Judge 1 · Senior Latin · Elimination",
    `<button class="button primary" data-action="submit">Submit recall marks</button>`) +
    `<div class="card"><div class="card-header"><h2>Recall marking</h2>${status("Draft", "pending")}</div>
    <div class="score-grid">${table(["No.", "Couple", "Club", "Recall"], rows)}</div>
    <div class="card-body action-row"><button class="button" data-action="draft">Save draft</button><button class="button danger" data-action="clear">Clear all</button></div></div>`;
}

function renderFinalRanking() {
  const rows = coupleRows.concat([["105", "Noah & Lily", "Blue Moon", "Latin", ""]]).map((row, i) => [
    row[0], row[1], row[2],
    `<input class="rank-cell" type="number" min="1" max="5" value="${i + 1}" aria-label="Rank ${row[1]}">`,
    `<input class="rank-cell" type="number" min="1" max="5" value="${i + 1}" aria-label="Cha Cha rank">`,
    `<input class="rank-cell" type="number" min="1" max="5" value="${i + 1}" aria-label="Samba rank">`
  ]);
  return pageHeader("Final Ranking Sheet", "Judge 1 · Senior Latin · Final",
    `<button class="button primary" data-action="submit">Submit final ranking</button>`) +
    `<div class="card"><div class="card-header"><h2>Traditional rank sheet</h2>${status("Draft", "pending")}</div>
    <div class="score-grid">${table(["No.", "Couple", "Club", "Final", "Cha Cha", "Samba"], rows)}</div>
    <div class="card-body action-row"><button class="button" data-action="draft">Save draft</button><button class="button danger" data-action="clear">Clear ranks</button></div></div>`;
}

function renderComponents() {
  const rows = coupleRows.map(row =>
    [row[0], row[1], ...["TQ", "MM", "PS", "CP"].map(label =>
      `<input class="score-input" type="number" min="1" max="10" value="${Math.floor(Math.random() * 3) + 7}" aria-label="${label} score">`)]);
  return pageHeader("Four-Component Judging Sheet", "Judge 1 · Adult Latin · Cha Cha",
    `<button class="button primary" data-action="submit">Submit scores</button>`) +
    `<div class="tabs"><button class="tab active">Cha Cha</button><button class="tab">Samba</button><button class="tab">Rumba</button><button class="tab">Paso Doble</button><button class="tab">Jive</button></div>
    <div class="card"><div class="card-header"><h2>TQ · MM · PS · CP</h2>${status("Draft", "pending")}</div>
    <div class="score-grid">${table(["No.", "Couple", "TQ", "MM", "PS", "CP"], rows)}</div>
    <div class="card-body"><strong style="font-size:11px">Score guide:</strong><span style="font-size:11px;color:var(--muted)"> TQ 1–10 · MM 1–10 · PS 1–10 · CP 1–10</span></div></div>`;
}

function renderConfirmation() {
  return pageHeader("Submission Confirmation", "Your marks have been received",
    `<button class="button" data-go="judge-dashboard">Back to dashboard</button>`) +
    `<div class="card" style="max-width:620px;margin:auto"><div class="card-body" style="text-align:center;padding:32px 16px">
      <div style="width:64px;height:64px;margin:auto;display:grid;place-items:center;border-radius:50%;background:#def3ea;color:var(--green);font-size:28px">✓</div>
      <h2 style="margin:14px 0 6px;font-size:18px">Submission confirmed</h2>
      <p style="margin:0;color:var(--muted);font-size:12px">Senior Latin · Final Ranking<br>Submitted 12:10 PM · Server receipt verified</p>
      <button class="button primary" style="margin-top:18px" data-go="judge-dashboard">Return to assigned rounds</button>
    </div></div>`;
}

function renderOfflineStatus() {
  return pageHeader("Offline Submission Status", "Pending submissions on this device",
    `<button class="button primary" data-action="sync">Sync now</button>`) +
    `<div class="card"><div class="card-header"><h2>IndexedDB queue</h2>${status("Connected", "active")}</div>
    ${table(["Submission", "Round", "Local time", "Status", ""], [
      ["Final ranking", "Senior Latin Final", "12:04", status("Synced", "synced"), ""],
      ["Recall marks", "Adult Latin Recall", "11:58", status("Pending", "pending"), `<button class="button small">Retry</button>`],
      ["TQ/MM/PS/CP", "Cha Cha", "11:42", status("Saved locally", "pending"), `<button class="button small">Retry</button>`]
    ])}</div>`;
}

function renderResults() {
  return pageHeader("Competition Results", "Official published results",
    `<button class="button" data-action="share">Share</button>`) +
    `<div class="tabs"><button class="tab active">Senior Latin</button><button class="tab">Under-21 Latin</button><button class="tab">Adult Standard</button></div>
    <div class="card"><div class="card-header"><h2>Senior Latin · Final</h2>${status("Published", "active")}</div>
    ${table(["Place", "Bib", "Couple", "Club"], [
      ["1", "110", "Noah & Lily", "Blue Moon"],
      ["2", "101", "Daniel & Sofia", "Metro Elite"],
      ["3", "104", "Leo & Ava", "Royal Ballroom"],
      ["4", "102", "Marcus & Elena", "North Dance"]
    ])}</div>`;
}

function renderQualified() {
  return pageHeader("Qualified Couples", "Senior Latin · Elimination",
    `<button class="button" data-action="export">Export list</button>`) +
    `<div class="card"><div class="card-header"><h2>12 qualified couples</h2>${status("Published", "active")}</div>
    ${table(["Bib", "Couple", "Club", "Recall marks"], [
      ["101", "Daniel & Sofia", "Metro Elite", "5 / 5"],
      ["102", "Marcus & Elena", "North Dance", "5 / 5"],
      ["104", "Leo & Ava", "Royal Ballroom", "4 / 5"],
      ["105", "Noah & Lily", "Blue Moon", "4 / 5"]
    ])}</div>`;
}

function renderRankings() {
  return pageHeader("Final Rankings", "Metro Ballroom Open 2026",
    `<button class="button" data-action="print">Print</button>`) +
    `<div class="card"><div class="card-header"><h2>Official final ranking</h2>${status("Verified", "active")}</div>
    ${table(["Rank", "Couple", "Club", "Placements"], [
      ["1", "Noah & Lily", "Blue Moon", "1, 1, 1, 2, 1"],
      ["2", "Daniel & Sofia", "Metro Elite", "2, 2, 1, 1, 2"],
      ["3", "Leo & Ava", "Royal Ballroom", "3, 3, 3, 2, 3"],
      ["4", "Marcus & Elena", "North Dance", "4, 4, 4, 5, 4"]
    ])}</div>`;
}

function renderRecords() {
  return pageHeader("Athlete Performance Records", "Search and public performance history") +
    `<div class="card"><div class="card-header"><h2>Search athletes</h2></div><div class="card-body">
      <div class="form-grid">${field("Athlete name", "Daniel Santos")}${field("Registration number", "DS-2024-0182")}</div>
      <button class="button primary" style="margin-top:12px" data-action="search">Search records</button>
    </div></div>
    <div class="card" style="margin-top:12px"><div class="card-header"><h2>Daniel Santos · Performance passport</h2>${status("Verified", "active")}</div>
    ${table(["Date", "Competition", "Category", "Result"], [
      ["Dec 2026", "Metro Ballroom Open", "Senior Latin", "1st"],
      ["Jul 2026", "National Championships", "Senior Latin", "Qualified"],
      ["Mar 2026", "Island Classic", "Senior Latin", "3rd"]
    ])}</div>`;
}

const renderers = {
  dashboard: renderDashboard,
  competition: renderCompetition,
  "dance-config": renderDanceConfig,
  "round-config": renderRoundConfig,
  couples: renderCouples,
  judges: renderJudges,
  passport: renderPassport,
  qr: renderQr,
  sync: renderSync,
  "judge-dashboard": renderJudgeDashboard,
  assigned: renderAssigned,
  recall: renderRecall,
  "final-ranking": renderFinalRanking,
  components: renderComponents,
  confirmation: renderConfirmation,
  "offline-status": renderOfflineStatus,
  results: renderResults,
  qualified: renderQualified,
  rankings: renderRankings,
  records: renderRecords
};

function render() {
  renderNavigation();
  const active = navByRole[currentRole].find(item => item[0] === currentScreen);
  const title = active ? active[1] : "DanceScore";
  document.getElementById("topbarTitle").textContent = title;
  document.getElementById("topbarSubtitle").textContent =
    currentRole === "viewer" ? "Public competition information" : "Metro Ballroom Open 2026";
  document.getElementById("page").innerHTML = (renderers[currentScreen] || renderDashboard)();
  const firebaseState = window.DanceScoreFirebase;
  const offlineBanner = document.getElementById("offlineBanner");
  if (firebaseState && !firebaseState.configured) {
    offlineBanner.textContent =
      firebaseState.error || "Firebase is not configured.";
    offlineBanner.hidden = false;
  } else if (!navigator.onLine) {
    offlineBanner.hidden = false;
  }
  location.hash = `/${currentRole}/${currentScreen}`;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

async function saveSubmissionLocally(submissionType) {
  const clientSubmissionId = `${crypto.randomUUID()}-${submissionType}`;
  await window.DanceScoreOffline.putSubmission({
    clientSubmissionId,
    submissionType,
    competitionId: "metro-ballroom-open",
    roundId: "senior-latin-final",
    status: "pending",
    payload: {},
    queuedAt: new Date().toISOString(),
    attemptCount: 0
  });
  return clientSubmissionId;
}

async function executeCompetitionAction(action) {
  const service = window.DanceScoreCompetition;
  try {
    if (action === "save" || action === "create") {
      if (!window.DanceScoreFirebase.configured) {
        throw new Error(window.DanceScoreFirebase.error);
      }
      await service.createCompetition({
        name: "Metro Ballroom Open 2026",
        slug: "metro-ballroom-open-2026",
        competitionDate: firebase.firestore.Timestamp.fromDate(new Date("2026-12-10T09:00:00")),
        endDate: firebase.firestore.Timestamp.fromDate(new Date("2026-12-12T18:00:00")),
        venueName: "Metro Convention Hall",
        timezone: "Asia/Manila",
        danceStyleIds: ["latin", "standard"],
        visibility: "draft",
        status: "draft",
        allowQrCheckIn: true,
        offlineScoringEnabled: true
      });
      showToast("Competition saved to Firebase");
    } else if (action === "add") {
      showToast("Couple form is ready for athlete data");
    } else if (action === "assign") {
      showToast("Choose a judge before assigning");
    } else if (action === "scan") {
      showToast("QR scanner requires browser camera permission");
    } else if (action === "sync") {
      showToast("Synchronization started");
    }
  } catch (error) {
    showToast(error.message || "The action could not be completed.");
  }
}

async function submitCurrentJudgeSheet() {
  if (!window.DanceScoreFirebase.configured) {
    await saveSubmissionLocally(
      currentScreen === "recall" ? "recall" :
      currentScreen === "components" ? "component" : "ranking"
    );
    showToast("Firebase is not configured. Submission is saved locally.");
    return;
  }

  const competitionId = "metro-ballroom-open";
  const roundId = currentScreen === "recall"
    ? "senior-latin-elimination"
    : "senior-latin-final";

  try {
    if (currentScreen === "recall") {
      const marks = [];
      document.querySelectorAll("#page tbody tr").forEach(row => {
        const recallBox = row.querySelector(".recall-box");
        marks.push({
          roundCoupleId: row.children[0].textContent.trim(),
          startingNumber: row.children[0].textContent.trim(),
          recalled: Boolean(recallBox && recallBox.classList.contains("checked"))
        });
      });
      await window.DanceScoreJudge.submitRecallMarks({
        competitionId,
        roundId,
        marks
      });
    } else if (currentScreen === "final-ranking") {
      const rankings = [];
      document.querySelectorAll("#page tbody tr").forEach(row => {
        const rankInput = row.querySelector(".rank-cell");
        rankings.push({
          roundCoupleId: row.children[0].textContent.trim(),
          startingNumber: row.children[0].textContent.trim(),
          rank: rankInput ? Number(rankInput.value) : 0
        });
      });
      await window.DanceScoreJudge.submitFinalRanking({
        competitionId,
        roundId,
        rankings
      });
    } else if (currentScreen === "components") {
      const scores = [];
      document.querySelectorAll("#page tbody tr").forEach(row => {
        const inputs = row.querySelectorAll(".score-input");
        scores.push({
          roundCoupleId: row.children[0].textContent.trim(),
          startingNumber: row.children[0].textContent.trim(),
          TQ: Number(inputs[0]?.value || 0),
          MM: Number(inputs[1]?.value || 0),
          PS: Number(inputs[2]?.value || 0),
          CP: Number(inputs[3]?.value || 0)
        });
      });
      await window.DanceScoreJudge.submitComponentScores({
        competitionId,
        roundId,
        danceId: "chaCha",
        scores
      });
    }
    showToast("Submission confirmed and received.");
  } catch (error) {
    await saveSubmissionLocally(
      currentScreen === "recall" ? "recall" :
      currentScreen === "components" ? "component" : "ranking"
    );
    showToast(`Submission saved locally: ${error.message}`);
  }
}

function setRole(role) {
  currentRole = role;
  currentScreen = navByRole[role][0][0];
  closeSidebar();
  render();
}

function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("open");
}

document.addEventListener("click", event => {
  const roleButton = event.target.closest(".role-button");
  if (roleButton) setRole(roleButton.dataset.role);

  const navButton = event.target.closest(".nav-link");
  if (navButton) {
    currentScreen = navButton.dataset.screen;
    closeSidebar();
    render();
  }

  const goButton = event.target.closest("[data-go]");
  if (goButton) {
    currentScreen = goButton.dataset.go;
    render();
  }

  const actionButton = event.target.closest("[data-action]");
  if (actionButton) {
    const action = actionButton.dataset.action;
    if (action === "submit") {
      submitCurrentJudgeSheet();
    }
    else if (action === "draft") {
      saveSubmissionLocally("judge_draft")
        .then(() => showToast("Draft saved locally"))
        .catch(error => showToast(error.message));
    }
    else if (action === "sync") {
      if (window.DanceScoreFirebase.configured) {
        window.DanceScoreJudge.syncPendingSubmissions()
          .then(result => showToast(`Sync complete: ${result.synced} sent, ${result.remaining} pending`))
          .catch(error => showToast(error.message));
      } else {
        showToast("Firebase is not configured. Sync is unavailable.");
      }
    }
    else if (action === "clear") showToast("Marks cleared");
    else if (action === "scan") showToast("Camera scanner opened");
    else if (["save", "create", "add", "assign"].includes(action)) {
      executeCompetitionAction(action);
    }
    else showToast("Action completed");
  }

  const recallBox = event.target.closest(".recall-box");
  if (recallBox) {
    recallBox.classList.toggle("checked");
    recallBox.textContent = recallBox.classList.contains("checked") ? "X" : "";
  }

  const toggle = event.target.closest(".toggle");
  if (toggle) toggle.classList.toggle("on");
});

document.getElementById("menuButton").addEventListener("click", () => {
  document.getElementById("sidebar").classList.add("open");
  document.getElementById("sidebarOverlay").classList.add("open");
});
document.getElementById("sidebarOverlay").addEventListener("click", closeSidebar);

window.addEventListener("offline", () => {
  document.getElementById("offlineBanner").hidden = false;
});
window.addEventListener("online", () => {
  document.getElementById("offlineBanner").hidden = true;
});

function readRoute() {
  const parts = location.hash.replace(/^#\/?/, "").split("/");
  if (parts.length === 2 && navByRole[parts[0]]) {
    currentRole = parts[0];
    if (navByRole[currentRole].some(item => item[0] === parts[1])) currentScreen = parts[1];
  }
}

readRoute();
render();
