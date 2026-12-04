import { describe, expect, it } from "vitest";
import {
  PRIORITY_RANK,
  STATUS_RANK,
  compareByDueDateNullsLast,
  compareBySeverity,
  compareByStatusPendingFirst,
  compareByTitleKey,
  isOverdue,
} from "./ordering";
import { createTask, type Priority, type Task } from "./task";

const NOW = new Date("2026-12-04T12:00:00.000Z");

const task = (overrides: Partial<Task> = {}): Task => ({
  ...createTask({ title: "t", priority: "LOW" }),
  ...overrides,
});

describe("FR-04 / D-03: isOverdue", () => {
  it("is false when the due date equals now", () => {
    expect(isOverdue(task({ dueDate: new Date(NOW.getTime()) }), NOW)).toBe(false);
  });

  it("is true when the due date is 1 ms before now", () => {
    expect(isOverdue(task({ dueDate: new Date(NOW.getTime() - 1) }), NOW)).toBe(true);
  });

  it("is false when the due date is after now", () => {
    expect(isOverdue(task({ dueDate: new Date(NOW.getTime() + 1) }), NOW)).toBe(false);
  });

  it("is false for a task with no due date", () => {
    expect(isOverdue(task({ dueDate: null }), NOW)).toBe(false);
  });

  it("is false for a COMPLETE task, even when its due date has passed", () => {
    const past = new Date(NOW.getTime() - 1);
    expect(isOverdue(task({ dueDate: past, status: "COMPLETE" }), NOW)).toBe(false);
  });
});

describe("NFR-04 / TD-01: compareBySeverity", () => {
  it("sorts all three priorities HIGH, MEDIUM, LOW: MEDIUM before LOW, which alphabetical order gets wrong", () => {
    const priorities: Priority[] = ["LOW", "HIGH", "MEDIUM", "LOW", "MEDIUM", "HIGH"];
    const sorted = priorities.map((priority) => task({ priority })).sort(compareBySeverity);

    expect(sorted.map((t) => t.priority)).toEqual(["HIGH", "HIGH", "MEDIUM", "MEDIUM", "LOW", "LOW"]);
    expect(compareBySeverity(task({ priority: "MEDIUM" }), task({ priority: "LOW" }))).toBeLessThan(0);
  });

  it("treats equal priorities as a tie", () => {
    expect(compareBySeverity(task({ priority: "HIGH" }), task({ priority: "HIGH" }))).toBe(0);
  });

  it("ranks every priority explicitly, most severe first", () => {
    expect(PRIORITY_RANK.HIGH).toBeLessThan(PRIORITY_RANK.MEDIUM);
    expect(PRIORITY_RANK.MEDIUM).toBeLessThan(PRIORITY_RANK.LOW);
  });
});

describe("D-04: compareByDueDateNullsLast", () => {
  it("sorts earliest due date first and tasks with no due date last", () => {
    const tasks = [
      task({ title: "none", dueDate: null }),
      task({ title: "late", dueDate: new Date("2026-12-31T00:00:00Z") }),
      task({ title: "early", dueDate: new Date("2026-01-01T00:00:00Z") }),
      task({ title: "middle", dueDate: new Date("2026-06-01T00:00:00Z") }),
    ];

    expect(tasks.sort(compareByDueDateNullsLast).map((t) => t.title)).toEqual([
      "early",
      "middle",
      "late",
      "none",
    ]);
  });

  it("treats two tasks with no due date, or the same instant, as a tie", () => {
    expect(compareByDueDateNullsLast(task({ dueDate: null }), task({ dueDate: null }))).toBe(0);
    expect(
      compareByDueDateNullsLast(
        task({ dueDate: new Date("2026-12-03T18:00:00+01:00") }),
        task({ dueDate: new Date("2026-12-03T17:00:00Z") }),
      ),
    ).toBe(0);
  });
});

describe("D-04 / D-10 / TD-02: compareByTitleKey (pinned for provisional D-01 / OQ-01)", () => {
  // PINNED: this order follows the current toTaskKey (trim + lowercase) compared
  // by UTF-16 code unit. If OQ-01 changes toTaskKey, update this test in the same change.
  it("orders titles by code unit of toTaskKey: case-insensitive, trimmed, not locale-aware", () => {
    const titles = ["éclair", "banana", "Item 2", "  Apple", "Zebra", "apple pie", "Item 10", "Cherry"];

    expect([...titles].map((title) => task({ title })).sort(compareByTitleKey).map((t) => t.title)).toEqual([
      "  Apple",
      "apple pie",
      "banana",
      "Cherry",
      "Item 10",
      "Item 2",
      "Zebra",
      "éclair",
    ]);
  });

  it("treats titles with the same task key as a tie", () => {
    expect(compareByTitleKey(task({ title: "Buy milk" }), task({ title: " BUY MILK " }))).toBe(0);
  });
});

describe("FR-08 / D-16: compareByStatusPendingFirst", () => {
  it("puts PENDING before COMPLETE", () => {
    const tasks = [
      task({ title: "done 1", status: "COMPLETE" }),
      task({ title: "open 1", status: "PENDING" }),
      task({ title: "done 2", status: "COMPLETE" }),
      task({ title: "open 2", status: "PENDING" }),
    ];

    expect(tasks.sort(compareByStatusPendingFirst).map((t) => t.title)).toEqual([
      "open 1",
      "open 2",
      "done 1",
      "done 2",
    ]);
    expect(compareByStatusPendingFirst(task({ status: "PENDING" }), task({ status: "COMPLETE" }))).toBeLessThan(0);
  });

  it("treats equal statuses as a tie, so later comparators decide", () => {
    expect(compareByStatusPendingFirst(task({ status: "COMPLETE" }), task({ status: "COMPLETE" }))).toBe(0);
  });

  it("ranks every status explicitly, PENDING first", () => {
    expect(STATUS_RANK.PENDING).toBeLessThan(STATUS_RANK.COMPLETE);
  });
});
