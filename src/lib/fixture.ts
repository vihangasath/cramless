import extracted from "../../fixtures/uom-b23s5-dec2026.extracted.json";
import profileFixture from "../../fixtures/profile-it-student.json";
import { ModuleSchema, ProfileSchema, type Exam, type Module, type Profile } from "@/schemas";
import { hhmmToMin, toIso } from "@/engine/time";

export interface FixtureInput { profile: Profile; modules: Module[]; exams: Exam[]; now: string }

/** The UoM B23S5 timetable filtered to the example IT student (docs/13 §3). */
export function fixtureInput(overrides: Partial<Profile> = {}): FixtureInput {
  const profile = ProfileSchema.parse({ ...profileFixture.profile, ...overrides });
  const modules = profileFixture.modules.map((m) => ModuleSchema.parse(m));
  const exams: Exam[] = [];
  for (const m of modules) {
    const row = extracted.rows.find((r) => r.courseCode === m.code);
    if (!row || !row.date || !row.startTime || !row.endTime) continue;
    exams.push({
      id: `e-${m.id}`, moduleId: m.id, source: "extracted", confidence: row.confidence,
      start: toIso(row.date, hhmmToMin(row.startTime), profile.timezone),
      end: toIso(row.date, hhmmToMin(row.endTime), profile.timezone),
    });
  }
  return { profile, modules, exams, now: toIso(profile.planStart, 8 * 60, profile.timezone) };
}
