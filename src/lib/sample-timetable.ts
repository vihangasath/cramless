import { addDays } from "@/engine/time";
import { ExtractionResultSchema, type ExtractionResult } from "@/schemas";

function nextNonSunday(base: string, offsetDays: number): string {
  let d = addDays(base, offsetDays);
  if (new Date(`${d}T00:00:00Z`).getUTCDay() === 0) d = addDays(d, 1);
  return d;
}

/** Generic multi-programme sample timetable for the interactive walkthrough (no personal data). */
export function buildSampleTimetable(today: string): ExtractionResult {
  const rows: ExtractionResult["rows"] = [
    {
      date: nextNonSunday(today, 18),
      startTime: "09:00",
      endTime: "12:00",
      courseCode: "CS201",
      courseName: "Data Structures & Algorithms",
      programmes: [
        { name: "BSc Computer Science", studentCount: 140 },
        { name: "BSc Data Science", studentCount: 95 },
      ],
      venue: "Main Hall A",
      confidence: 0.99,
      issues: [],
    },
    {
      date: nextNonSunday(today, 20),
      startTime: "09:00",
      endTime: "12:00",
      courseCode: "MA104",
      courseName: "Linear Algebra",
      programmes: [
        { name: "BSc Computer Science", studentCount: 140 },
        { name: "BEng Electrical & Electronic", studentCount: 110 },
        { name: "BSc Data Science", studentCount: 95 },
      ],
      venue: "North Auditorium",
      confidence: 0.98,
      issues: [],
    },
    {
      date: nextNonSunday(today, 22),
      startTime: "13:30",
      endTime: "16:30",
      courseCode: "EE105",
      courseName: "Circuit Analysis",
      programmes: [{ name: "BEng Electrical & Electronic", studentCount: 110 }],
      venue: "Engineering Block B",
      confidence: 0.98,
      issues: [],
    },
    {
      date: nextNonSunday(today, 24),
      startTime: "09:00",
      endTime: "12:00",
      courseCode: "CS210",
      courseName: "Database Systems",
      programmes: [
        { name: "BSc Computer Science", studentCount: 138 },
        { name: "BSc Data Science", studentCount: 92 },
      ],
      venue: "Main Hall A",
      confidence: 0.99,
      issues: [],
    },
    {
      date: nextNonSunday(today, 27),
      startTime: "09:00",
      endTime: "12:00",
      courseCode: "ST202",
      courseName: "Probability & Statistics",
      programmes: [
        { name: "BSc Data Science", studentCount: 95 },
        { name: "BSc Computer Science", studentCount: 130 },
      ],
      venue: "Main Hall B",
      confidence: 0.97,
      issues: [],
    },
    {
      date: nextNonSunday(today, 29),
      startTime: "13:30",
      endTime: "16:30",
      courseCode: "EC101",
      courseName: "Principles of Economics",
      programmes: [
        { name: "BSc Computer Science", studentCount: 24 },
        { name: "BSc Data Science", studentCount: 18 },
      ],
      venue: "Lecture Theatre 3",
      confidence: 0.96,
      issues: [],
    },
    {
      date: nextNonSunday(today, 31),
      startTime: "09:00",
      endTime: "12:00",
      courseCode: "EE204",
      courseName: "Signals & Systems",
      programmes: [{ name: "BEng Electrical & Electronic", studentCount: 108 }],
      venue: "Engineering Block B",
      confidence: 0.97,
      issues: [],
    },
    {
      date: nextNonSunday(today, 33),
      startTime: "09:00",
      endTime: "12:00",
      courseCode: "CS305",
      courseName: "Operating Systems",
      programmes: [{ name: "BSc Computer Science", studentCount: 136 }],
      venue: "Main Hall A",
      confidence: 0.99,
      issues: [],
    },
    {
      date: nextNonSunday(today, 35),
      startTime: "13:30",
      endTime: "16:30",
      courseCode: "SE220",
      courseName: "Software Engineering",
      programmes: [{ name: "BSc Computer Science", studentCount: 135 }],
      venue: "South Hall",
      confidence: 0.98,
      issues: [],
    },
    {
      date: nextNonSunday(today, 37),
      startTime: "09:00",
      endTime: "12:00",
      courseCode: "DS301",
      courseName: "Machine Learning Foundations",
      programmes: [
        { name: "BSc Data Science", studentCount: 94 },
        { name: "BSc Computer Science", studentCount: 28 },
      ],
      venue: "North Auditorium",
      confidence: 0.97,
      issues: [],
    },
  ];

  return ExtractionResultSchema.parse({
    documentTitle: "Spring Semester Final Examination Timetable",
    institution: "Sample University",
    examPeriodLabel: "Spring Finals",
    programmes: ["BSc Computer Science", "BSc Data Science", "BEng Electrical & Electronic"],
    dateFormatDetected: "iso",
    timezoneGuess: null,
    rows,
    warnings: [],
  });
}
