"use server";

import { refresh } from "next/cache";
import type { CreateTagInput } from "@/application/tag/create-tag";
import type { TagTaskInput } from "@/application/tag/tag-task";
import { getContainer } from "@/composition/container";
import { toErrorPayload, type ActionResult } from "../shared/errors";
import { getRequestContext } from "../shared/request-context";
import { toTaskView, type TaskView } from "../task/task-view";
import { toTagView, type TagView } from "./tag-view";

/** FR-05. Thin adapter: context -> use case -> view model. The use case validates (D-12). */
export async function createTagAction(input: CreateTagInput): Promise<ActionResult<TagView>> {
  try {
    const ctx = await getRequestContext();
    const tag = await getContainer().createTag(ctx, input);
    refresh();
    return { ok: true, data: toTagView(tag) };
  } catch (error) {
    return { ok: false, error: toErrorPayload(error) };
  }
}

/**
 * FR-07. The title travels in the action's body, so every title works (as for
 * TD-15). `refresh()` re-renders the current view, so an open tag view shows
 * the newly tagged task (TECH-SPEC §14.6).
 */
export async function tagTaskAction(input: TagTaskInput): Promise<ActionResult<TaskView>> {
  try {
    const ctx = await getRequestContext();
    const task = await getContainer().tagTask(ctx, input);
    refresh();
    return { ok: true, data: toTaskView(task) };
  } catch (error) {
    return { ok: false, error: toErrorPayload(error) };
  }
}
