const LINKS = {
  dashboard: "https://support-health-dashboard.vercel.app",
  api: "https://api-response-lab.vercel.app",
  logs: "https://log-error-troubleshooter.vercel.app",
  guide: "https://support-health-guide.vercel.app",
};

const STOP = new Set("a an the to of for and or on in is my how do i what does why are we can you it this that from with be our me your was were not please where".split(" "));
const STORAGE_KEY = "northline-tickets";
const CHIPS = [
  "How is the health score calculated?",
  "What does a 429 mean?",
  "Why are open tickets left out of the average?",
  "How do I invite a teammate?",
  "Where do I download an invoice?",
  "Can you reset Priya's password?",
  "Can you refund last month's invoice?",
  "What is the weather in Jaipur?",
];

let articles = [];
let statusFilter = "";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function tokens(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((word) => word && !STOP.has(word) && (word.length > 1 || /\d/.test(word)));
}

function scoreArticle(queryTokens, article) {
  if (!queryTokens.length) return 0;
  const title = article.title.toLowerCase();
  const body = article.body.toLowerCase();
  const keys = new Set(article.keywords);
  let total = 0;
  queryTokens.forEach((word) => {
    if (keys.has(word)) total += 3;
    else if (title.includes(word)) total += 2;
    else if (body.includes(word)) total += 1;
  });
  return total / queryTokens.length;
}

function bestMatch(question) {
  const queryTokens = tokens(question);
  const ranked = articles
    .map((article) => ({ article, score: scoreArticle(queryTokens, article) }))
    .sort((a, b) => b.score - a.score);
  return { queryTokens, top: ranked[0] || { score: 0, article: null } };
}

function loadTickets() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTickets(tickets) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
}

function renderScores(question) {
  const mount = document.querySelector("#scores");
  mount.replaceChildren();
  const cleaned = (question || "").trim();
  if (!cleaned) {
    mount.append(el("p", "section-note", "Ask a question to draw a bar for every article."));
    return;
  }
  const queryTokens = tokens(cleaned);
  const ranked = articles
    .map((article) => ({ article, score: scoreArticle(queryTokens, article) }))
    .sort((a, b) => b.score - a.score);
  ranked.forEach(({ article, score }) => {
    const row = el("div", "bar-row");
    const track = el("span", "track");
    const fill = el("span", `fill${score >= 2 ? "" : score >= 1 ? " low" : " miss"}`);
    fill.style.width = `${Math.min(100, (score / 3) * 100)}%`;
    const mark = el("span", "mark");
    mark.style.left = `${(2 / 3) * 100}%`;
    mark.title = "Answer line at 2";
    track.append(fill, mark);
    row.append(el("span", null, article.title), track, el("span", "score-num", score.toFixed(2)));
    mount.append(row);
  });
}

function renderTickets() {
  const mount = document.querySelector("#tickets");
  const bars = document.querySelector("#status-bars");
  const tickets = loadTickets();
  const statuses = ["Open", "Waiting on customer", "Resolved"];
  const max = Math.max(1, ...statuses.map((status) => tickets.filter((ticket) => ticket.status === status).length));
  bars.replaceChildren();
  statuses.forEach((status) => {
    const count = tickets.filter((ticket) => ticket.status === status).length;
    const button = el("button", "bar-btn");
    button.type = "button";
    button.setAttribute("aria-pressed", statusFilter === status ? "true" : "false");
    const track = el("span", "track");
    const fill = el("span", "fill");
    fill.style.width = `${(count / max) * 100}%`;
    track.append(fill);
    button.append(el("span", null, status), track, el("span", "score-num", String(count)));
    button.addEventListener("click", () => {
      statusFilter = statusFilter === status ? "" : status;
      renderTickets();
    });
    bars.append(button);
  });
  mount.replaceChildren();
  const shown = tickets.filter((ticket) => !statusFilter || ticket.status === statusFilter);
  if (!shown.length) {
    mount.append(el("p", null, tickets.length ? "No tickets in this status." : "No tickets yet. Ask something the articles do not cover."));
    return;
  }
  shown.forEach((ticket) => {
    const card = el("article", "ticket");
    const top = el("div", "ticket-top");
    top.append(el("strong", null, ticket.id));
    const select = document.createElement("select");
    select.setAttribute("aria-label", `Status for ${ticket.id}`);
    ["Open", "Waiting on customer", "Resolved"].forEach((status) => {
      const option = el("option", null, status);
      option.value = status;
      if (status === ticket.status) option.selected = true;
      select.append(option);
    });
    select.addEventListener("change", () => {
      const next = loadTickets().map((item) => item.id === ticket.id ? { ...item, status: select.value } : item);
      saveTickets(next);
      renderTickets();
    });
    top.append(select);
    card.append(top, el("p", null, ticket.question));
    mount.append(card);
  });
}

function createTicket(question) {
  const tickets = loadTickets();
  const existing = tickets.find((item) => item.question === question && item.status !== "Resolved");
  if (existing) return existing;
  const ticket = {
    id: `N-${String(tickets.length + 1).padStart(3, "0")}`,
    question,
    status: "Open",
    created: new Date().toISOString(),
  };
  tickets.unshift(ticket);
  saveTickets(tickets);
  renderTickets();
  return ticket;
}

function showAnswer(question) {
  const mount = document.querySelector("#answer");
  mount.replaceChildren();
  renderScores(question);
  const { top } = bestMatch(question);
  if (top.article && top.score >= 2) {
    const box = el("div", "answer");
    box.append(el("p", "kicker", "From the knowledge base"));
    box.append(el("h2", null, top.article.title));
    box.append(el("p", null, top.article.body));
    mount.append(box);
    return;
  }
  const box = el("div", "unsure");
  box.append(el("p", "kicker", "No confident article"));
  const ticket = createTicket(question);
  let text = `I don't have an article that answers that, so I opened ${ticket.id} instead of guessing. A person can take it from here.`;
  if (top.article && top.score >= 1) {
    text = `I'm not confident enough to treat "${top.article.title}" as the answer. I opened ${ticket.id} so a person can take it. You can still read that article below.`;
    box.append(el("p", null, text));
    box.append(el("h2", null, top.article.title));
    box.append(el("p", null, top.article.body));
  } else {
    box.append(el("p", null, text));
  }
  mount.append(box);
}

function ask(question) {
  const cleaned = question.trim();
  if (!cleaned) return;
  document.querySelector("#question").value = cleaned;
  showAnswer(cleaned);
}

function related() {
  const mount = document.querySelector("#related");
  [
    ["Support health dashboard", LINKS.dashboard],
    ["API error lab", LINKS.api],
    ["Log troubleshooter", LINKS.logs],
    ["Getting-started guide", LINKS.guide],
  ].forEach(([label, href], index) => {
    if (index) mount.append(document.createTextNode(" · "));
    const link = el("a", null, label);
    link.href = href;
    mount.append(link);
  });
}

async function main() {
  related();
  const response = await fetch("kb.json");
  if (!response.ok) {
    document.querySelector("#answer").append(el("p", null, "The knowledge base did not load. Run python -m http.server 8080 in this folder."));
    return;
  }
  articles = await response.json();
  const chips = document.querySelector("#chips");
  CHIPS.forEach((question) => {
    const button = el("button", null, question);
    button.type = "button";
    button.addEventListener("click", () => ask(question));
    chips.append(button);
  });
  document.querySelector("#ask").addEventListener("submit", (event) => {
    event.preventDefault();
    ask(document.querySelector("#question").value);
  });
  renderScores("");
  renderTickets();
}

main();
