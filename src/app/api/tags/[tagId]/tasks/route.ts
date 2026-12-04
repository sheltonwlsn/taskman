import { connection, type NextRequest } from "next/server";
import { listTasksByTag, tagTask } from "@/presentation/tag/http/tags";

/**
 * A tag's tasks (FR-07, FR-08; TD-15 A, TD-16 A). Contract: docs/specs/openapi.yaml.
 * `tagId` is passed on as Next.js hands it over. HTTP-only parsing lives in
 * presentation/tag/http/; this file only delegates.
 */

export async function GET(request: NextRequest, ctx: RouteContext<"/api/tags/[tagId]/tasks">) {
  await connection();
  const { tagId } = await ctx.params;
  return listTasksByTag(request.nextUrl.searchParams, tagId);
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/tags/[tagId]/tasks">) {
  const { tagId } = await ctx.params;
  return tagTask(request, tagId);
}
