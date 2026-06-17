// Uniform API error mapper. Wrap a route handler with `withErrorBoundary` to:
//   - map ZodError → 400 VALIDATION
//   - map Prisma P2002 → 409 DUPLICATE (or pass a `mapP2002` for entity-specific codes)
//   - log + map anything else → 500 INTERNAL

import { NextResponse } from "next/server";
import { ZodError } from "zod";

type RouteContext<P> = { params: P };
type RouteHandler<P> = (req: Request, ctx: RouteContext<P>) => Promise<Response>;

export function withErrorBoundary<P = unknown>(
  handler: RouteHandler<P>,
  opts?: { mapP2002?: (meta: { target: string[] }) => { code: string; message?: string } | null }
): RouteHandler<P> {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (e: unknown) {
      if (e instanceof ZodError) {
        return NextResponse.json(
          { code: "VALIDATION", details: e.flatten() },
          { status: 400 }
        );
      }
      const anyE = e as { code?: string; meta?: { target?: string[] }; message?: string };
      if (anyE?.code === "P2002") {
        const mapped = opts?.mapP2002?.({ target: anyE.meta?.target ?? [] });
        if (mapped) {
          return NextResponse.json({ code: mapped.code, message: mapped.message }, { status: 409 });
        }
        return NextResponse.json({ code: "DUPLICATE", message: "记录已存在" }, { status: 409 });
      }
      console.error("[api error]", e);
      return NextResponse.json(
        { code: "INTERNAL", message: "服务器错误" },
        { status: 500 }
      );
    }
  };
}
