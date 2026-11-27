"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function ApiDocsPage() {
  const [spec, setSpec] = useState<unknown>(null);
  useEffect(() => { fetch("/api/openapi").then((r) => r.json()).then(setSpec); }, []);
  return <main className="mx-auto min-h-screen max-w-5xl px-4 py-10"><h1 className="text-2xl font-bold">Shalter Cloud API</h1><p className="mt-2 text-muted">OpenAPI 3.0 specification for the REST API.</p><Link className="mt-3 inline-block text-link underline" href="/api/openapi">Download JSON</Link><pre className="mt-6 overflow-auto rounded-2xl bg-elevated p-4 text-xs">{spec ? JSON.stringify(spec, null, 2) : "Loading..."}</pre></main>;
}
