import { connection, type NextRequest } from "next/server";
import { createTag, listTags } from "@/presentation/tag/http/tags";

/**
 * Tags collection (FR-05, FR-06). Contract: docs/specs/openapi.yaml. HTTP-only
 * parsing lives in presentation/tag/http/; this file only delegates.
 */

export async function GET(request: NextRequest) {
  await connection();
  return listTags(request.nextUrl.searchParams);
}

export async function POST(request: Request) {
  return createTag(request);
}
