import type { Block, CheckIn, Exam, Module, Profile } from "@/schemas";

export interface Interval { s: number; e: number }

export interface EngineInput {
  profile: Profile;
  modules: Module[];
  exams: Exam[];
  checkIns?: CheckIn[];
  closedDates?: string[];
  /** current instant (ISO with offset). The engine never calls `new Date()`. */
  now: string;
  /** replan only: generate from this local date/minute; earlier days come from `frozen`. */
  from?: { date: string; minute: number };
  /** replan only: hours already completed per module (reduces need). */
  creditHours?: Record<string, number>;
  /** replan only: extra review hours requested per module (low understanding). */
  extraHours?: Record<string, number>;
  /** replan only: blocks that must not change (past, locked, done). */
  frozen?: Block[];
}

export interface ExamInfo {
  examId: string;
  moduleId: string;
  date: string;
  startMin: number;
  endMin: number;
  hours: number;
}

export interface DayInfo {
  idx: number;
  date: string;
  weekday: number;
  winS: number;
  winE: number;
  busy: Interval[];
  exams: ExamInfo[];
  capH: number;
  crunch: boolean;
  rest: boolean;
  closed: boolean;
}

export class EngineInputError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = "EngineInputError";
  }
}
