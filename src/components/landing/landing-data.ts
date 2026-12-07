import { site } from "@/config/site";

export const NAV_LINKS = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Why it works", href: "/#why-cramless" },
  { label: "Study science", href: "/#study-science" },
  { label: "Modules", href: "/#modules" },
  { label: "Compare", href: "/#compare" },
  { label: "FAQ", href: "/#faq" },
  { label: "Privacy", href: "/privacy" },
] as const;

export const GUARANTEES = [
  { title: "Deterministic Engine", sub: "Same inputs → same plan" },
  { title: "Spaced & Interleaved", sub: "Reviews at +1, +3, +7 days" },
  { title: "Honest EDF Triage", sub: "Zero silent module drops" },
  { title: "100% Local-First", sub: "Stored on your device" },
] as const;

export const PROBLEM_ITEMS = [
  "Guess how many hours each module will take.",
  "Over-study the subjects you already enjoy.",
  "Leave tough modules until the night before.",
  "Forget spaced reviews and timed past papers.",
  "Miss a single day — abandon the whole sheet.",
] as const;

export const SOLUTION_ITEMS = [
  `${site.name} reads your PDF, photo, or pasted timetable, lets you confirm every row, and estimates workload from module type, size, coverage, and difficulty.`,
  "Our deterministic engine spaces reviews, protects sleep, balances priorities, and replans in one tap.",
] as const;

export const JOURNEY_STEPS = [
  {
    step: 1,
    title: "Upload or paste your timetable",
    description:
      "Drop a PDF, screenshot, photo, or pasted table. Pick your degree programme from multi-programme timetables and confirm every date, time, and clash.",
    badge: "Step 1 · Timetable intake",
    active: false,
    preview: {
      rows: [
        { code: "CS201", name: "Data Structures & Algorithms", date: "12 May · 09:00", conf: "99%" },
        { code: "MA104", name: "Linear Algebra", date: "14 May · 09:00", conf: "98%" },
        { code: "CS210", name: "Database Systems", date: "17 May · 13:30", conf: "97%" },
      ],
    },
  },
  {
    step: 2,
    title: "Describe each module in 30 seconds",
    description:
      "Set credits, module type, lecture or slide count, 0–10 syllabus coverage, difficulty, past papers available, and your target stance (Ace, Solid, Pass, or Drop if needed).",
    badge: "Step 2 · Workload & stance",
    active: false,
    preview: {
      moduleCode: "CS201",
      moduleName: "Data Structures & Algorithms",
      coverage: "3 / 10 covered",
      difficulty: "6 / 10",
      stance: "Solid (1.0×)",
      estimate: "≈ 20.25 h needed",
    },
  },
  {
    step: 3,
    title: "Share your hours, sleep & energy",
    description:
      "Set wake/sleep bounds (at least 7 hours protected), chronotype peak hours, block style (25/5, 50/10, or 90/20), meals, commitments, and pre-exam crunch limits.",
    badge: "Step 3 · Availability & rhythm",
    active: false,
    preview: {
      wake: "06:30 → 23:00",
      style: "50 / 10 Deep Focus",
      crunch: "10 h max (7 d before exam)",
      buffer: "12% daily buffer protected",
    },
  },
  {
    step: 4,
    title: "Generate your deterministic plan",
    description:
      "In under 300 ms, the 10-stage engine allocates learn, practice, +1/+3/+7 spaced reviews, timed mocks, final revision days, and 2-hour post-exam rest—with 'Why this?' on every block.",
    badge: "Step 4 · Deterministic engine",
    active: true,
    preview: {
      host: "ENGINE v1.0 · EDF-VERIFIED",
      lines: [
        { time: "08:30", label: "CS201 · LEARN", meta: "Peak focus · 90m" },
        { time: "10:20", label: "MA104 · PRACTICE", meta: "Math day-1 · 90m" },
        { time: "14:00", label: "CS210 · REVIEW +3d", meta: "Spaced dip · 45m" },
      ],
      progress: "100% INVARIANTS PASSED",
    },
  },
  {
    step: 5,
    title: "Check in & replan with one tap",
    description:
      "Mark sessions done, partial, or skipped—or tap 'I'm unwell today'. Completed work stays frozen while the engine reshuffles the rest and shows a clear diff with Undo.",
    badge: "Step 5 · Daily check-ins",
    active: false,
    preview: {
      summary: "3 moved · 1 added · 0 silent drops",
      changes: [
        "Learn · MA104 moved Tue 10:20 → Wed 08:30",
        "Review · CS201 added Thu 16:00 (used buffer)",
      ],
    },
  },
] as const;

export const SESSION_COLLAGE = [
  {
    type: "learn",
    title: "Learn blocks",
    description:
      "First-pass coverage scaled by lecture, slide, or page count, your 0–10 coverage slider, and module difficulty—placed in your peak hours.",
  },
  {
    type: "practice",
    title: "Practice blocks",
    description:
      "Active problem solving and past papers. Scheduled from day one for math & programming modules and ramped up as exams approach.",
  },
  {
    type: "review",
    title: "Spaced reviews",
    description:
      "Automatically scheduled at +1, +3, and +7 days after every learn block for blank-page recall and flashcard retrieval without rereading.",
  },
  {
    type: "mock",
    title: "Timed mocks",
    description:
      "Full exam-duration timed simulations scheduled 2–4 days before Ace and Solid exams whenever past papers are available.",
  },
  {
    type: "final",
    title: "Final revision & rest",
    description:
      "Full final-revision day (or post-exam evening up to 4 h for back-to-back papers), light morning review for afternoon exams, plus 2 h post-exam rest.",
  },
] as const;

export const MODULE_TYPES = [
  {
    key: "theory",
    name: "Theory",
    rates: "1.0 h/lec · 15% practice · 15% review",
    description:
      "Structured concept skimming, closed-note elaboration, and spaced recall for lecture-dense courses.",
    tone: "subtle",
  },
  {
    key: "math",
    name: "Math & Proofs",
    rates: "1.6 h/lec · 35% practice · 15% review",
    description:
      "Highest practice ratio with problem solving scheduled from day one and interleaved question types.",
    tone: "accent",
  },
  {
    key: "programming",
    name: "Programming",
    rates: "1.4 h/lec · 30% practice · 12% review",
    description:
      "Hands-on coding drills and past-paper implementation placed alongside active concept recall.",
    tone: "ink",
  },
  {
    key: "mixed",
    name: "Mixed",
    rates: "1.3 h/lec · 25% practice · 15% review",
    description:
      "Balanced Learn, Practice, and spaced Review blocks for hybrid technical courses like AI.",
    tone: "subtle",
  },
  {
    key: "memorization",
    name: "Memorization",
    rates: "1.1 h/lec · 20% practice · 20% review",
    description:
      "Elevated +1/+3/+7 spaced-review share and blank-page recall cues for terminology-heavy modules.",
    tone: "accent",
  },
  {
    key: "practical",
    name: "Practical & Lab",
    rates: "1.2 h/lec · 25% practice · 12% review",
    description:
      "Applied lab walkthroughs, case drills, and timed practical exam preparation.",
    tone: "ink",
  },
] as const;

export const COMPARISON_ROWS = [
  {
    attr: "Timetable intake",
    cramless: "Reads PDFs, scans, screenshots, pasted tables, or manual rows",
    other: "Manual date entry or brittle copy-paste",
  },
  {
    attr: "Scheduling math",
    cramless: "Deterministic 10-stage TypeScript engine (same input → same plan)",
    other: "Hallucinated LLM hours that rarely add up",
  },
  {
    attr: "Module weighting",
    cramless: "Balances credits, content size, difficulty, coverage & personal stance",
    other: "Treats every course with generic equal blocks",
  },
  {
    attr: "Memory science",
    cramless: "+1/+3/+7 spaced reviews, interleaving, timed mocks & sleep protection",
    other: "Linear cramming right before exam dates",
  },
  {
    attr: "When time is tight",
    cramless: "Explicit EDF triage with stance floors and clear user options",
    other: "Silently omits topics or schedules 16-hour days",
  },
  {
    attr: "Falling behind",
    cramless: "One-tap replan freezing completed work, with diff preview & Undo",
    other: "Abandon the schedule and rebuild from scratch",
  },
  {
    attr: "Daily execution",
    cramless: "Focus timer (25/5, 50/10, 90/20), concrete goals & .ics export",
    other: 'Static table with vague "Study module" labels',
  },
  {
    attr: "Privacy & accounts",
    cramless: "Runs locally in IndexedDB with zero accounts or trackers",
    other: "Sign-up walls, cloud data retention, or ads",
  },
] as const;

export const SCIENCE_CITATIONS = [
  {
    id: "spacing",
    short: "Spacing (+1/+3/+7d)",
    quote:
      "“Spreading study across separate days consistently outperforms massed cramming for long-term exam retention.”",
    author: "Dunlosky et al. (2013) · Cepeda et al. (2006)",
    role: "High-utility distributed practice · Enforced via +1/+3/+7 day reviews",
    initials: "DS",
  },
  {
    id: "retrieval",
    short: "Active Recall & Mocks",
    quote:
      "“Self-testing through past papers and blank-page recall produces far stronger transfer than rereading notes.”",
    author: "Roediger & Karpicke (2006) · Dunlosky et al. (2013)",
    role: "Practice testing · Ramps up near exams + timed mocks 2–4 days prior",
    initials: "RT",
  },
  {
    id: "interleaving",
    short: "Interleaving & Sleep",
    quote:
      "“Alternating 2–3 subjects per day improves discrimination, while 7+ hours of sleep consolidates what you learned.”",
    author: "Rohrer & Taylor (2007) · Diekelmann & Born (2010)",
    role: "Max 2 consecutive blocks per module · Protected sleep & wind-down",
    initials: "IS",
  },
  {
    id: "compassion",
    short: "Buffers & Self-Compassion",
    quote:
      "“Self-forgiveness after missed sessions reduces future procrastination, and daily buffers absorb the planning fallacy.”",
    author: "Buehler et al. (1994) · Wohl, Pychyl & Bennett (2010)",
    role: "12% daily planning buffer · Gentle streak freezes · One-tap replan",
    initials: "SC",
  },
] as const;

export const FAQ_CATEGORIES = [
  "All",
  "Scheduling Engine",
  "Timetable Upload",
  "Falling Behind & Replan",
  "Privacy & Export",
] as const;

export type FaqCategory = (typeof FAQ_CATEGORIES)[number];

export const FAQ_ITEMS: ReadonlyArray<{ category: Exclude<FaqCategory, "All">; q: string; a: string }> = [
  {
    category: "Scheduling Engine",
    q: "Is the study schedule generated by AI?",
    a: "No. AI is used only when you upload a messy PDF or photo timetable so we can read the rows. The study schedule itself is built by a pure, deterministic TypeScript engine running locally in a Web Worker—so the same inputs always produce the same plan, and every block can explain exactly why it was placed there.",
  },
  {
    category: "Scheduling Engine",
    q: "How does it estimate how many hours each module needs?",
    a: "The engine combines your module type (theory, math, programming, mixed, memorization, or practical), lecture/slide/page counts, your 0–10 coverage rating, difficulty 0–10, and past-paper count to calculate learn, practice, review, and mock hours. If size isn't entered, it safely falls back to credits × 6 hours and marks the estimate clearly.",
  },
  {
    category: "Scheduling Engine",
    q: "What happens if there isn't enough time before my exams?",
    a: "An Earliest-Deadline-First prefix check identifies any deficit honestly before planning. Under triage, modules with the lowest priority weight per hour (credits × stance) trim down toward their protected floor (Ace keeps 100%, Solid 85%, Pass 55%, Drop-if-needed 0%)—and we always show you options to add crunch hours or adjust goals rather than dropping topics silently.",
  },
  {
    category: "Scheduling Engine",
    q: "How are study-science rules built into every day?",
    a: "Learn blocks trigger spaced reviews at +1, +3, and +7 days. Days mix 2–3 modules (never more than 2 consecutive blocks of the same course), place harder work in your chronotype's peak energy hours, reserve 12% daily buffer for overruns, schedule timed mocks 2–4 days before Ace/Solid exams, and protect final-revision days and 2 hours of post-exam rest.",
  },
  {
    category: "Timetable Upload",
    q: "Which timetable formats can I upload or enter?",
    a: "You can upload a digital or scanned PDF, drop or paste a PNG/JPG/WEBP screenshot, paste rows directly from a spreadsheet or table text, or type your exams manually in an editable table.",
  },
  {
    category: "Timetable Upload",
    q: "My university timetable lists multiple degree programmes. Will that work?",
    a: "Yes. Multi-programme timetables are detected automatically during extraction. You choose your degree programme (or view all rows) and tick only the modules and electives you are actually taking before moving on.",
  },
  {
    category: "Timetable Upload",
    q: "What if extraction misreads a date, time, or course code?",
    a: "Nothing is locked in blindly. Every extracted row appears in an editable review table where low-confidence cells are highlighted in amber, DD/MM vs MM/DD date ambiguities prompt you to confirm, and overlapping exam clashes are flagged before scheduling.",
  },
  {
    category: "Falling Behind & Replan",
    q: "What happens if I miss a session or fall behind?",
    a: "Mark any block as partial or skipped—or tap 'I'm unwell today'. One-tap replanning keeps all completed blocks frozen, consumes your 12% daily buffer first, and opens a clear diff sheet showing what moved or changed before you apply it, with Undo always available.",
  },
  {
    category: "Falling Behind & Replan",
    q: "Can I study longer hours right before exams?",
    a: "Yes. You set both a normal daily hour cap and a crunch-mode daily cap (along with how many days before an exam crunch kicks in). Even in crunch mode, at least 7 hours of sleep, meals, wind-down time, and breaks between blocks remain protected.",
  },
  {
    category: "Falling Behind & Replan",
    q: "Does the streak punish me if I take a rest day?",
    a: "Never. Streaks automatically freeze on scheduled rest days or unwell days, and never reset with guilt copy or red alarm banners.",
  },
  {
    category: "Privacy & Export",
    q: "Do I need an account, and where is my study plan stored?",
    a: "No account is required. Your exams, module settings, generated schedule, and check-ins are stored locally on your device using IndexedDB.",
  },
  {
    category: "Privacy & Export",
    q: "Is my uploaded timetable stored on a server, and can I export my plan?",
    a: "Uploaded timetable files are processed in memory only when AI extraction is used and are never written to logs or persisted; manual and pasted tables send nothing at all. You can export your schedule anytime as an .ics calendar file (Google/Apple Calendar) or full plan JSON.",
  },
];
