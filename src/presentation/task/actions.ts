"use server";

import { refresh } from "next/cache";
import type { CompleteTaskInput } from "@/application/task/complete-task";
import type { CreateTaskInput } from "@/application/task/create-task";
import { getContainer } from "@/composition/container";
import { toErrorPayload, type ActionResult } from "../shared/errors";
import { getRequestContext } from "../shared/request-context";
import { toTaskView, type TaskView } from "./task-view";

/** Thin adapter: context -> use case -> view model. No business logic here. */
export async function createTaskAction(
  input: CreateTaskInput,
): Promise<ActionResult<TaskView>> {
  try {
    const ctx = await getRequestContext();
    const task = await getContainer().createTask(ctx, input);
    refresh();
    return { ok: true, data: toTaskView(task) };
  } catch (error) {
    return { ok: false, error: toErrorPayload(error) };
  }
}

/**
 * FR-02. The title travels in the action's body, so every title works here,
 * including those the HTTP path can't address (TECH-SPEC §8.1).
 */
export async function completeTaskAction(
  input: CompleteTaskInput,
): Promise<ActionResult<TaskView>> {
  try {
    const ctx = await getRequestContext();
    const task = await getContainer().completeTask(ctx, input);
    refresh();
    return { ok: true, data: toTaskView(task) };
  } catch (error) {
    return { ok: false, error: toErrorPayload(error) };
  }
}
