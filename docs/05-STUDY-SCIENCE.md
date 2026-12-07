# 05 — Study Science → Product Rules

Every scheduling default and many UI features come from learning science. This table is the contract between
"psychology" and "code". Evidence strength is stated honestly — don't oversell weak evidence in the UI.

## 1. Evidence summary

| Principle | Evidence strength | What it says | Key source |
|---|---|---|---|
| **Distributed (spaced) practice** | Strong | Spreading study over days beats massing it (cramming) for retention | Dunlosky et al. 2013 (rated *high utility*); Cepeda et al. 2006 meta-analysis |
| **Practice testing / retrieval** | Strong | Self-testing (recall, past papers) beats rereading | Dunlosky et al. 2013 (*high utility*); Roediger & Karpicke 2006 |
| **Interleaving** | Moderate | Mixing problem types/subjects improves discrimination & transfer, esp. maths | Dunlosky et al. 2013 (*moderate*); Rohrer & Taylor 2007 |
| **Elaboration / self-explanation** | Moderate | Explaining "why/how" deepens understanding | Dunlosky et al. 2013 (*moderate*) |
| Rereading / highlighting / summarising | Low | Feels productive, weak results | Dunlosky et al. 2013 (*low utility*) |
| **Sleep & memory consolidation** | Strong | Sleep after learning consolidates memory; all-nighters hurt exam performance | Walker; Diekelmann & Born 2010 |
| **Planning fallacy** | Strong | People underestimate task time even with experience | Buehler, Griffin & Ross 1994 |
| **Implementation intentions** | Strong | "When X at time T, I will do Y" increases follow-through | Gollwitzer & Sheeran 2006 |
| **Chronotype / time-of-day** | Moderate | Analytical performance peaks at your preferred time of day | synchrony effect literature (May, Hasher) |
| Post-lunch dip | Moderate | Circadian alertness dip early afternoon | circadian research |
| Pomodoro / 90-min "ultradian" blocks | Weak / heuristic | Breaks help sustain attention; exact lengths are conventions, not laws | offer as user choice |
| **Self-compassion after lapses** | Moderate | Self-forgiveness reduces procrastination on the next attempt | Wohl, Pychyl & Bennett 2010 |
| **Test anxiety & expressive writing** | Moderate | Writing worries before an exam can improve performance in anxious students | Ramirez & Beilock 2011 |
| Goal gradient / visible progress | Moderate | Motivation rises as goal looks closer; progress bars help | Kivetz et al. 2006 |
| Zeigarnik / "start small" | Weak–moderate | Starting a task makes returning easier; lower the activation energy | use as UX nudge only |

## 2. Rules implemented by the engine

| ID | Rule | Principle | Where |
|---|---|---|---|
| R1 | Each module studied on many separate days (≥ 3; target ≥ 40% of available days before its deadline) | Spacing | allocate §6 spacingBonus, invariant 6 |
| R2 | Reviews at +1, +3, +7 days after each learn block | Spacing + retrieval | sessions §7 |
| R3 | Practice share grows as the exam nears; mock exam 2–4 days before | Retrieval / transfer-appropriate processing | sessions §7 |
| R4 | 2–3 different modules per day; never > 2 consecutive same-module blocks | Interleaving + fatigue | allocate, place H3 |
| R5 | Hardest material in personal peak hours; reviews in dips | Chronotype | place §8 |
| R6 | Breaks after every block; long break every 3 blocks; meals protected | Attention, fatigue | place H4 |
| R7 | ≥ 7 h sleep window; no heavy study in last hour; early night before exams | Sleep consolidation | place H5, reserve §4 |
| R8 | 10–15% buffer every day | Planning fallacy | time model §1 |
| R9 | Final-revision window before every exam; no new material on exam morning | Retrieval, anxiety | reserve §4 |
| R10 | Post-exam rest block | Recovery, avoid burnout | reserve §4 |
| R11 | Weekly half rest day before the exam period (optional) | Sustainability | time model §1 |
| R12 | Same clock times day to day where possible | Habit formation | place S6 |
| R13 | Math/programming get practice from day one | Skill acquisition needs doing | sessions §7 |
| R14 | Under time pressure, switch low-priority modules to high-yield practice | Retrieval on what's tested | sessions §7, triage |

## 3. Rules implemented by the UI

| ID | Feature | Principle |
|---|---|---|
| U1 | Every session shows **one concrete action**: "Do Q1–Q3 from the 2024 paper", "Explain search algorithms aloud without notes" — never "Study AI" | Implementation intentions, retrieval |
| U2 | Session cards suggest an *active* technique per session type (see §4) | Retrieval, elaboration |
| U3 | Check-in asks "How did it go?" (1–5), not "Did you fail?" | Self-compassion |
| U4 | Missed sessions → "No problem — want me to fit this in?" (one tap replan). No red, no streak shaming | Self-forgiveness reduces future procrastination |
| U5 | Progress rings per module & overall "syllabus covered" bar | Goal gradient |
| U6 | "Just start 10 minutes" button on a session you're avoiding | Lower activation energy |
| U7 | Night-before-exam screen: 10-min worry-writing prompt (optional) + checklist (ID, pens, calculator, venue, time) + "sleep is part of the plan" | Test anxiety, sleep |
| U8 | Streaks are **gentle**: counts study days, auto-freeze on sick/rest days, never resets visibly to 0 with guilt copy | Motivation without shame |
| U9 | "Why this plan?" explanations on every block | Trust, autonomy |
| U10 | Plan health shown as a calm gauge with options, not alarms | Reduce anxiety, support agency |

## 4. Session-type playbook (shown on session cards)

| Type | Suggested techniques (rotate) | Avoid |
|---|---|---|
| **learn** | Skim headings first (2 min) → study one section → close notes & write what you remember → check gaps. Explain it to an imaginary friend. Make 3–5 flashcard questions at the end. | Passive rereading, highlighting everything |
| **practice** | Do problems *without* looking at solutions first; mark and redo wrong ones; mix question types | Watching solutions only |
| **review** | Blank-page recall (write everything you remember about topic X), flashcards, answer your own questions | Rereading notes as "review" |
| **mock** | Timed, exam conditions, real exam time of day; mark it after; log weak topics | Pausing, open notes |
| **final-revision** | Morning: mixed recall across all topics. Afternoon: weak topics from mocks. Evening: one-page summary skim, pack bag, sleep by usual time | Learning brand-new topics late at night |
| **buffer** | Catch up on a skipped block, or rest guilt-free | — |

## 5. Copy guidance for science claims

- Say "research suggests" / "studies show", link to `/about#science` with sources.
- Never promise grades. Never call a technique "scientifically proven to double your marks".
- Pomodoro/90-min: present as "pick what works for you".

## 6. References

- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest*, 14(1), 4–58.
- Cepeda, N. J., et al. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin*, 132(3).
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning. *Psychological Science*, 17(3).
- Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning. *Instructional Science*, 35.
- Diekelmann, S., & Born, J. (2010). The memory function of sleep. *Nature Reviews Neuroscience*, 11.
- Buehler, R., Griffin, D., & Ross, M. (1994). Exploring the "planning fallacy". *JPSP*, 67(3).
- Gollwitzer, P. M., & Sheeran, P. (2006). Implementation intentions and goal achievement: A meta-analysis. *Advances in Experimental Social Psychology*, 38.
- Wohl, M. J. A., Pychyl, T. A., & Bennett, S. H. (2010). I forgive myself, now I can study. *Personality and Individual Differences*, 48(7).
- Ramirez, G., & Beilock, S. L. (2011). Writing about testing worries boosts exam performance in the classroom. *Science*, 331.
- Kivetz, R., Urminsky, O., & Zheng, Y. (2006). The goal-gradient hypothesis resurrected. *Journal of Marketing Research*, 43(1).
