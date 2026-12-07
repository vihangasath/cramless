---
name: study-science
description: Use when adding or changing session types, scheduling defaults (block lengths, breaks, daily caps, review intervals, revision days), session tips, check-in questions, motivation/streak features, or any UI copy that makes claims about how to study.
---

# Study science skill

Source of truth: `docs/05-STUDY-SCIENCE.md` (evidence table, engine rules R1–R14, UI rules U1–U10, playbook).

## When changing a default or rule
1. Find the principle it serves in §1 of the doc and its evidence strength.
2. If evidence is **strong** (spacing, retrieval practice, sleep, planning fallacy, implementation intentions),
   don't weaken the rule without an explicit user/product decision recorded in `docs/DECISIONS.md`.
3. If evidence is **weak/heuristic** (Pomodoro lengths, 90-minute cycles), make it a user preference, not a rule.
4. Update the rule table (R/U ids) and the engine constants together.

## Session cards must
- Contain one concrete, active action (retrieval, problems, explaining) — never "study X" or "reread notes".
- Rotate technique tips from the playbook for the session type.
- Offer "Just start 10 minutes" for avoided sessions.

## Copy rules for science claims
- "Research suggests…" + link to `/about#science`. No grade promises. No "scientifically proven to double…".
- Kind, non-judgmental language for missed work (self-forgiveness reduces future procrastination).

## Motivation features
- Streaks: count study days, auto-freeze on rest/sick days, no loss/guilt messaging.
- No leaderboards by default. Celebrations are small and skippable; off with reduced motion.

## Quick self-check before merging
- [ ] Does this make cramming more likely? (If yes, rethink.)
- [ ] Does it protect sleep and breaks?
- [ ] Is the student told *what to do*, not just *what subject*?
- [ ] Would a stressed student feel judged by this copy?
