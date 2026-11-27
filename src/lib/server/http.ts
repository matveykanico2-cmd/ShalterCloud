import "server-only";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Handler<C> = (req: Request, ctx: C) => Promise<unknown>;

/** Wraps a route handler: returns its value as JSON and turns thrown HttpErrors into error responses. */
export function route<C>(fn: Handler<C>) {
  return async (req: Request, ctx: C) => {
    try {
      const origin = req.headers.get("origin");
      if (origin && ![new URL(req.url).origin, "null"].includes(origin) && !["GET", "HEAD", "OPTIONS"].includes(req.method)) throw new HttpError(403, "Cross-site request blocked.");
      const result = await fn(req, ctx);
      if (result instanceof Response) return result;
      return Response.json(result ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      // Never dump request bodies, cookies or provider payloads into logs.
      console.error("Request failed:", e instanceof Error ? e.message : "Unknown error");
      return Response.json({ error: "Something went wrong." }, { status: 500 });
    }
  };
}

export function intParam(value: string | null | undefined, name = "id") {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, `Invalid ${name}.`);
  return n;
}

export function requestClientKey(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim();
  return forwarded || req.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function jsonBody<T>(req: Request): Promise<Partial<T>> {
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > 1_048_576) throw new HttpError(413, "JSON body is too large.");
  try {
    const value = await req.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new HttpError(400, "A JSON object is required.");
    return value as Partial<T>;
  } catch {
    throw new HttpError(400, "Invalid JSON body.");
  }
}
