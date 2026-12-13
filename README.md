# Northline Desk FAQ

Support bots cause trouble when they invent an answer. This one answers only from a small knowledge base. If the match is weak, it opens a ticket instead.

**Live:** https://support-faq-desk.vercel.app

Northline Desk is fictional. The articles use the same health-score and status-code rules as the other two projects, so a reader can ask the bot about the dashboard.

## What you can try

The chips under the box are the demo script.

- "How is the health score calculated?" returns the article. It does not paraphrase into a new claim.
- "What does a 429 mean?" and "Can you reset Priya's password?" also hit articles. The password article says we cannot see or set the password.
- "Can you refund last month's invoice?" is close to the invoice article and not close enough. The page says it is not confident, shows the nearest article, and opens a ticket.
- "What is the weather in Jaipur?" has no article. It opens a ticket and does not guess.

Tickets stay in `localStorage` on this browser. Change the status to Waiting on customer or Resolved. Nothing is emailed. Asking the same unanswered question again reuses the open ticket.

## Setup

```bash
python -m http.server 8080
```

Open http://localhost:8080. The page loads `kb.json`. A double-clicked HTML file cannot.

## How a match is chosen

Words like "what" and "the" are dropped. Each remaining word scores 3 on a keyword, 2 in the title, or 1 in the body. The average has to reach 2 before the article is treated as the answer. Between 1 and 2, the nearest article is shown and a ticket is still opened. Below 1, only the ticket is opened.

There is no language model and no API key. A paraphrase that shares no words with the article will miss, which is why the ticket exists.

## Issues I hit and how I solved them

- **A refund question almost became an invoice answer.** "Invoice" is in that question, so the score lands around 1.25. That is below the line for an answer and above the line for "show the nearest article." The invoice article itself says a refund needs a ticket.
- **A password reset is a known policy, not an unknown.** The bot answers with the article that refuses to set a password. Falling through to a ticket would have hidden a rule we already wrote down.
- **Clicking a chip twice created two tickets.** An open ticket with the same question is reused.

## What I would improve

- Add the article id to the ticket so an agent opens the same page the customer saw.
- Stem words so "calculated" and "calculation" are not two different tokens. Today both are keywords, which is the manual version of that fix.

## Stack

HTML, CSS, and JavaScript. The knowledge base is `kb.json`.
