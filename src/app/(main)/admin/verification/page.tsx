"use client";

import { useApi, api } from "@/lib/client";
import { PrimaryButton, Spinner } from "@/components/ui";

type Request = { id: number; user_id: number; username: string; name: string; email: string; reason: string; status: string; created_at: number };

export default function VerificationAdminPage() {
  const { data, error, loading, reload } = useApi<{ requests: Request[] }>("/api/admin/verification");
  const decide = async (requestId: number, action: "approve" | "reject") => {
    await api("/api/admin/verification", { method: "PATCH", body: { requestId, action } });
    reload();
  };
  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;
  if (error) return <div className="mx-auto max-w-xl px-4 py-16 text-center text-danger">{error}</div>;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-8">
      <h1 className="text-2xl font-bold">Verification requests</h1>
      <p className="mt-1 text-sm text-muted">Review identity and authenticity requests before the verified badge is applied.</p>
      <div className="mt-6 space-y-3">
        {!data?.requests.length && <p className="rounded-xl bg-secondary p-6 text-center text-muted">No pending requests.</p>}
        {data?.requests.map((request) => (
          <article key={request.id} className="rounded-xl bg-secondary p-4">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1"><h2 className="font-semibold">@{request.username}</h2><p className="text-sm text-muted">{request.name} · {request.email}</p></div>
              <span className="text-xs text-muted">{new Date(request.created_at).toLocaleString()}</span>
            </div>
            {request.reason && <p className="mt-3 whitespace-pre-wrap text-sm">{request.reason}</p>}
            <div className="mt-4 flex gap-2"><PrimaryButton onClick={() => decide(request.id, "approve")}>Approve</PrimaryButton><button type="button" onClick={() => decide(request.id, "reject")} className="rounded-xl border border-danger px-4 py-2 text-sm font-semibold text-danger">Reject</button></div>
          </article>
        ))}
      </div>
    </div>
  );
}
