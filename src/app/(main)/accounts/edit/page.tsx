"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/client";
import type { Me } from "@/lib/types";
import { useApp } from "@/components/app-context";
import { Avatar, OptionsMenu, PrimaryButton } from "@/components/ui";

function vapidKeyToBytes(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const raw = atob(`${value}${padding}`.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((character) => character.charCodeAt(0)));
}

export default function EditProfilePage() {
  const { me, setMe, toast } = useApp();
  const router = useRouter();
  const [form, setForm] = useState({ name: me.name, username: me.username, website: me.website, bio: me.bio, email: me.email, isPrivate: me.isPrivate });
  const [saving, setSaving] = useState(false);
  const [photoMenu, setPhotoMenu] = useState(false);
  const [sessions, setSessions] = useState<SessionView[]>([]);
  const [followRequests, setFollowRequests] = useState<FollowRequestView[]>([]);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [changingPassword, setChangingPassword] = useState(false);
  const [switchAccount, setSwitchAccount] = useState({ login: "", password: "" });
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [verificationToken, setVerificationToken] = useState("");
  const [verificationChannel, setVerificationChannel] = useState<"email" | "phone">("email");
  const [verificationReason, setVerificationReason] = useState("");
  const [verificationRequest, setVerificationRequest] = useState<{ status: string } | null>(null);
  const [closeFriends, setCloseFriends] = useState<{ id: number; username: string; name: string; avatar: string | null }[]>([]);
  const [closeFriendUsername, setCloseFriendUsername] = useState("");
  const [contactInput, setContactInput] = useState("");
  const [contactSync, setContactSync] = useState<{ consented: boolean; contactsCount: number; matches: { id: number; username: string; name: string; avatar: string | null }[] }>({ consented: false, contactsCount: 0, matches: [] });
  const [invite, setInvite] = useState({ destination: "", channel: "email" as "email" | "phone" });
  const [inviteUrl, setInviteUrl] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorSecret, setTwoFactorSecret] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [pushEndpoints, setPushEndpoints] = useState<string[]>([]);
  const [pushBusy, setPushBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api<{ sessions: SessionView[] }>("/api/auth/sessions")
      .then((result) => setSessions(result.sessions))
      .catch(() => undefined);
    api<{ requests: FollowRequestView[] }>(`/api/users/${me.username}/follow-requests`)
      .then((result) => setFollowRequests(result.requests))
      .catch(() => undefined);
    api<{ enabled: boolean; secret: string | null }>("/api/auth/2fa/setup")
      .then((result) => { setTwoFactorEnabled(result.enabled); setTwoFactorSecret(result.secret); })
      .catch(() => undefined);
    api<{ request: { status: string } | null }>("/api/me/verification")
      .then((result) => setVerificationRequest(result.request))
      .catch(() => undefined);
    api<{ users: typeof closeFriends }>("/api/me/close-friends")
      .then((result) => setCloseFriends(result.users))
      .catch(() => undefined);
    api<typeof contactSync>("/api/me/contacts")
      .then(setContactSync)
      .catch(() => undefined);
    api<{ endpoints: string[] }>("/api/push/endpoints")
      .then((result) => setPushEndpoints(result.endpoints))
      .catch(() => undefined);
  }, [me.username]);

  const changed = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== me[k]);

  const send = async (fd: FormData) => {
    const { user } = await api<{ user: Me }>("/api/me", { method: "PATCH", body: fd });
    setMe(user);
    return user;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, typeof v === "boolean" ? (v ? "1" : "0") : v));
      const user = await send(fd);
      toast("Profile saved.");
      if (user.username !== me.username) router.replace(`/${user.username}`);
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const enablePush = async () => {
    setPushBusy(true);
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || typeof Notification === "undefined") throw new Error("This browser does not support push notifications.");
      if (!window.isSecureContext) throw new Error("Push notifications require HTTPS.");
      const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Notification permission was not granted.");
      const { publicKey } = await api<{ publicKey: string }>("/api/push/vapid-public-key");
      if (!publicKey) throw new Error("Push is not configured on this server yet.");
      const registration = await navigator.serviceWorker.register("/sw.js");
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKeyToBytes(publicKey) });
      await api("/api/push/subscribe", { method: "POST", body: { subscription: subscription.toJSON() } });
      setPushEndpoints([subscription.endpoint]);
      toast("Push notifications enabled.");
    } catch (err) { toast((err as Error).message); }
    finally { setPushBusy(false); }
  };

  const disablePush = async () => {
    setPushBusy(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      await api("/api/push/unsubscribe", { method: "POST", body: { endpoint: subscription?.endpoint } });
      await subscription?.unsubscribe();
      setPushEndpoints([]);
      toast("Push notifications disabled.");
    } catch (err) { toast((err as Error).message); }
    finally { setPushBusy(false); }
  };

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("avatar", file);
    try {
      await send(fd);
      toast("Profile photo added.");
    } catch (err) {
      toast((err as Error).message);
    }
  };

  const revokeSession = async (id: string) => {
    try {
      await api("/api/auth/sessions", { method: "DELETE", body: { id } });
      setSessions((current) => current.filter((session) => session.id !== id));
      toast("Session revoked.");
    } catch (err) {
      toast((err as Error).message);
    }
  };

  const revokeOthers = async () => {
    try {
      await api("/api/auth/sessions", { method: "DELETE", body: { all: true } });
      setSessions((current) => current.filter((session) => session.isCurrent));
      toast("Other sessions revoked.");
    } catch (err) {
      toast((err as Error).message);
    }
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setChangingPassword(true);
    try {
      await api("/api/auth/password/change", { method: "POST", body: passwords });
      setPasswords({ currentPassword: "", newPassword: "" });
      setSessions((current) => current.filter((session) => session.isCurrent));
      toast("Password changed. Other sessions were signed out.");
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setChangingPassword(false);
    }
  };

  const switchToAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    setSwitchingAccount(true);
    try {
      const result = await api<{ requiresTwoFactor?: boolean }>("/api/auth/switch", { method: "POST", body: switchAccount });
      if (result.requiresTwoFactor) {
        toast("This account requires two-factor authentication. Sign in from the login screen to finish switching.");
        router.push("/accounts/login");
        return;
      }
      window.location.replace("/");
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setSwitchingAccount(false);
    }
  };

  const requestVerification = async (channel = verificationChannel) => {
    try {
      setVerificationChannel(channel);
      const result = await api<{ devToken?: string }>("/api/auth/verification/request", { method: "POST", body: { channel } });
      if (result.devToken) setVerificationToken(result.devToken);
      toast(result.devToken ? "Development token loaded below." : "Verification message sent.");
    } catch (err) { toast((err as Error).message); }
  };

  const confirmVerification = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const result = await api<{ channel: "email" | "phone" }>("/api/auth/verification/confirm", { method: "POST", body: { token: verificationToken } });
      setMe({ ...me, emailVerified: result.channel === "email" ? true : me.emailVerified, phoneVerified: result.channel === "phone" ? true : me.phoneVerified });
      setVerificationToken("");
      toast(`${result.channel === "email" ? "Email" : "Phone"} verified.`);
    } catch (err) { toast((err as Error).message); }
  };

  const requestProfileVerification = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const result = await api<{ status: string }>("/api/me/verification", { method: "POST", body: { reason: verificationReason } });
      setVerificationRequest(result);
      setVerificationReason("");
      toast("Verification request submitted.");
    } catch (err) { toast((err as Error).message); }
  };

  const addCloseFriend = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await api("/api/me/close-friends", { method: "POST", body: { username: closeFriendUsername } });
      const result = await api<{ users: typeof closeFriends }>("/api/me/close-friends");
      setCloseFriends(result.users);
      setCloseFriendUsername("");
      toast("Added to close friends.");
    } catch (err) { toast((err as Error).message); }
  };

  const removeCloseFriend = async (username: string) => {
    try {
      await api("/api/me/close-friends", { method: "DELETE", body: { username } });
      setCloseFriends((users) => users.filter((user) => user.username !== username));
    } catch (err) { toast((err as Error).message); }
  };

  const syncContacts = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const result = await api<typeof contactSync>("/api/me/contacts", { method: "POST", body: { consent: true, contacts: contactInput.split(/[\n,;]+/).map((value) => value.trim()).filter(Boolean) } });
      setContactSync(result);
      toast(`Synced ${result.contactsCount} contacts.`);
    } catch (err) { toast((err as Error).message); }
  };

  const revokeContactSync = async () => {
    try { setContactSync(await api<typeof contactSync>("/api/me/contacts", { method: "DELETE" })); toast("Contact sync revoked."); }
    catch (err) { toast((err as Error).message); }
  };

  const createInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const result = await api<{ invite: { url: string } }>("/api/invites", { method: "POST", body: invite });
      setInviteUrl(`${window.location.origin}${result.invite.url}`);
      toast("Invite link created.");
    } catch (err) { toast((err as Error).message); }
  };

  const decideFollowRequest = async (requesterId: number, action: "accept" | "reject") => {
    try {
      await api(`/api/users/${me.username}/follow-requests`, { method: "PATCH", body: { requesterId, action } });
      setFollowRequests((current) => current.filter((request) => request.id !== requesterId));
      toast(action === "accept" ? "Follow request accepted." : "Follow request rejected.");
    } catch (err) {
      toast((err as Error).message);
    }
  };

  const setupTwoFactor = async () => {
    try {
      const result = await api<{ secret: string }>("/api/auth/2fa/setup", { method: "POST" });
      setTwoFactorSecret(result.secret);
      toast("Secret created. Add it to your authenticator app.");
    } catch (err) { toast((err as Error).message); }
  };

  const enableTwoFactor = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const result = await api<{ backupCodes: string[] }>("/api/auth/2fa/enable", { method: "POST", body: { code: twoFactorCode } });
      setTwoFactorEnabled(true);
      setBackupCodes(result.backupCodes);
      setTwoFactorCode("");
      toast("Two-factor authentication enabled.");
    } catch (err) { toast((err as Error).message); }
  };

  const disableTwoFactor = async () => {
    try {
      await api("/api/auth/2fa/disable", { method: "POST", body: { code: twoFactorCode } });
      setTwoFactorEnabled(false);
      setTwoFactorSecret(null);
      toast("Two-factor authentication disabled.");
    } catch (err) { toast((err as Error).message); }
  };

  const deactivate = async () => {
    if (!window.confirm("Deactivate your account? You can restore it by logging in again.")) return;
    try {
      await api("/api/me", { method: "POST" });
      window.location.replace("/accounts/login");
    } catch (err) {
      toast((err as Error).message);
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm("Permanently delete your account and all content? This cannot be undone.")) return;
    try {
      await api("/api/me", { method: "DELETE" });
      window.location.replace("/accounts/login");
    } catch (err) {
      toast((err as Error).message);
    }
  };

  const field = (key: Exclude<keyof typeof form, "isPrivate">, label: string, help?: string, multiline = false) => (
    <label className="block">
      <span className="mb-2 block text-base font-bold">{label}</span>
      {multiline ? (
        <div className="relative">
          <textarea
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value.slice(0, 150) })}
            rows={3}
            className="w-full resize-none rounded-xl border border-border bg-transparent px-4 py-3 outline-none focus:border-fg/50"
          />
          <span className="absolute bottom-3 right-4 text-xs text-muted">{form[key].length} / 150</span>
        </div>
      ) : (
        <input
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          className="w-full rounded-xl border border-border bg-transparent px-4 py-3 outline-none focus:border-fg/50"
        />
      )}
      {help && <span className="mt-1 block text-xs text-muted">{help}</span>}
    </label>
  );

  return (
    <div className="mx-auto max-w-[700px] px-4 pb-10 md:px-8 md:pt-9">
      <header className="-mx-4 mb-4 flex h-11 items-center border-b border-separator px-2 md:hidden">
        <button onClick={() => router.back()} aria-label="Back">
          <ChevronLeft size={28} />
        </button>
        <h1 className="flex-1 pr-7 text-center text-base font-semibold">Edit profile</h1>
      </header>
      <h1 className="mb-8 hidden text-xl font-bold md:block">Edit profile</h1>

      <div className="mb-8 flex items-center gap-4 rounded-2xl bg-secondary p-4">
        <Avatar src={me.avatar} size={56} />
        <div className="min-w-0 flex-1">
          <div className="font-bold">{me.username}</div>
          <div className="truncate text-muted">{me.name}</div>
        </div>
        <PrimaryButton onClick={() => (me.avatar ? setPhotoMenu(true) : fileInput.current?.click())}>Change photo</PrimaryButton>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            uploadPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      <form onSubmit={save} className="space-y-6">
        {field("name", "Name", "Help people discover your account by using the name you're known by.")}
        {field("username", "Username")}
        {field("website", "Website")}
        {field("bio", "Bio", undefined, true)}
        {field("email", "Email", "Only you can see this.")}
        <label className="flex items-center justify-between rounded-xl bg-secondary px-4 py-3">
          <span>
            <span className="block font-semibold">Private account</span>
            <span className="text-sm text-muted">Only approved followers can see your posts.</span>
          </span>
          <input type="checkbox" checked={form.isPrivate} onChange={(e) => setForm({ ...form, isPrivate: e.target.checked })} />
        </label>
        <div className="flex justify-end">
          <PrimaryButton disabled={!changed || saving} className="w-full px-12 py-3 md:w-auto">
            {saving ? "Saving..." : "Submit"}
          </PrimaryButton>
        </div>
      </form>

      <section className="mt-12 border-t border-separator pt-8">
        <h2 className="text-lg font-bold">Push notifications</h2>
        <p className="mt-1 text-sm text-muted">Allow Shalter Cloud to notify this device about messages, activity and security events.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {pushEndpoints.length > 0 ? <button type="button" disabled={pushBusy} onClick={disablePush} className="rounded-xl bg-secondary px-4 py-3 text-sm font-semibold">{pushBusy ? "Updating..." : "Disable on this device"}</button> : <PrimaryButton type="button" disabled={pushBusy} onClick={enablePush}>{pushBusy ? "Enabling..." : "Enable push notifications"}</PrimaryButton>}
          <span className="text-sm text-muted">{pushEndpoints.length > 0 ? "This device is subscribed." : "Not enabled on this device."}</span>
        </div>
      </section>

      <section className="mt-12 border-t border-separator pt-8">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">Active sessions</h2>
            <p className="mt-1 text-sm text-muted">Review where your Shalter Cloud account is signed in.</p>
          </div>
          {sessions.some((session) => !session.isCurrent) && (
            <button type="button" onClick={revokeOthers} className="text-sm font-semibold text-danger">
              Log out others
            </button>
          )}
        </div>
        <div className="space-y-2">
          {sessions.map((session) => (
            <div key={session.id} className="flex items-center gap-3 rounded-xl bg-secondary px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">
                  {session.isCurrent ? "This device" : session.userAgent || "Unknown device"}
                </div>
                <div className="truncate text-xs text-muted">
                  {session.ipAddress || "Unknown location"} · Last active {new Date(session.lastSeenAt).toLocaleString()}
                </div>
              </div>
              <button type="button" onClick={() => revokeSession(session.id)} className="text-sm font-semibold text-link">
                Revoke
              </button>
            </div>
          ))}
          {sessions.length === 0 && <p className="text-sm text-muted">No active sessions found.</p>}
        </div>
      </section>

      {followRequests.length > 0 && (
        <section className="mt-8 border-t border-separator pt-8">
          <h2 className="text-lg font-bold">Follow requests</h2>
          <div className="mt-3 space-y-2">
            {followRequests.map((request) => (
              <div key={request.id} className="flex items-center gap-3 rounded-xl bg-secondary px-4 py-3">
                <Avatar src={request.avatar} size={36} />
                <div className="min-w-0 flex-1"><div className="font-semibold">{request.username}</div><div className="truncate text-sm text-muted">{request.name}</div></div>
                <button type="button" onClick={() => decideFollowRequest(request.id, "reject")} className="text-sm font-semibold text-muted">Reject</button>
                <PrimaryButton onClick={() => decideFollowRequest(request.id, "accept")} className="px-3 py-1.5 text-sm">Accept</PrimaryButton>
              </div>
            ))}
          </div>
        </section>
      )}

      <Link href="/accounts/archive" className="mt-8 block rounded-xl bg-secondary px-4 py-4 text-sm font-semibold hover:bg-secondary-hover">
        Open post archive
      </Link>

      <form onSubmit={changePassword} className="mt-8 space-y-4 border-t border-separator pt-8">
        <div>
          <h2 className="text-lg font-bold">Change password</h2>
          <p className="mt-1 text-sm text-muted">Use 8–128 characters. Other sessions will be signed out.</p>
        </div>
        <input
          type="password"
          value={passwords.currentPassword}
          onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
          placeholder="Current password"
          autoComplete="current-password"
          className="w-full rounded-xl border border-border bg-transparent px-4 py-3 outline-none focus:border-fg/50"
        />
        <input
          type="password"
          value={passwords.newPassword}
          onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
          placeholder="New password"
          autoComplete="new-password"
          className="w-full rounded-xl border border-border bg-transparent px-4 py-3 outline-none focus:border-fg/50"
        />
        <PrimaryButton disabled={changingPassword || passwords.currentPassword.length < 8 || passwords.newPassword.length < 8}>
          {changingPassword ? "Changing..." : "Change password"}
        </PrimaryButton>
      </form>

      <form onSubmit={switchToAccount} className="mt-8 space-y-4 border-t border-separator pt-8">
        <div>
          <h2 className="text-lg font-bold">Switch account</h2>
          <p className="mt-1 text-sm text-muted">Re-enter the other account&apos;s credentials to switch securely. This session remains available for the next switch.</p>
        </div>
        <input
          value={switchAccount.login}
          onChange={(e) => setSwitchAccount({ ...switchAccount, login: e.target.value })}
          placeholder="Username, email, or phone"
          autoComplete="username"
          className="w-full rounded-xl border border-border bg-transparent px-4 py-3 outline-none focus:border-fg/50"
        />
        <input
          type="password"
          value={switchAccount.password}
          onChange={(e) => setSwitchAccount({ ...switchAccount, password: e.target.value })}
          placeholder="Password"
          autoComplete="current-password"
          className="w-full rounded-xl border border-border bg-transparent px-4 py-3 outline-none focus:border-fg/50"
        />
        <PrimaryButton disabled={switchingAccount || !switchAccount.login || switchAccount.password.length < 8}>
          {switchingAccount ? "Switching..." : "Switch account"}
        </PrimaryButton>
      </form>

      <section className="mt-10 border-t border-separator pt-8">
        <h2 className="text-lg font-bold">Contact verification</h2>
        <p className="mt-1 text-sm text-muted">Verified contacts help protect your account and enable recovery.</p>
        <div className="mt-3 space-y-3">
          <label className="flex items-center justify-between rounded-xl bg-secondary px-4 py-3 text-sm">
            <span>Email · {me.emailVerified ? "verified" : "not verified"}</span>
            {!me.emailVerified && <button type="button" onClick={() => requestVerification("email")} className="font-semibold text-link">Send code</button>}
          </label>
          <label className="flex items-center justify-between rounded-xl bg-secondary px-4 py-3 text-sm">
            <span>Phone · {me.phone ? (me.phoneVerified ? "verified" : "not verified") : "not added"}</span>
            {me.phone && !me.phoneVerified && <button type="button" onClick={() => requestVerification("phone")} className="font-semibold text-link">Send code</button>}
          </label>
          {verificationToken && (
            <form onSubmit={confirmVerification} className="flex gap-2">
              <input value={verificationToken} onChange={(e) => setVerificationToken(e.target.value)} placeholder="Verification token" className="min-w-0 flex-1 rounded-xl border border-border bg-transparent px-4 py-3 outline-none" />
              <PrimaryButton>Confirm</PrimaryButton>
            </form>
          )}
        </div>
      </section>

      <section className="mt-10 border-t border-separator pt-8">
        <h2 className="text-lg font-bold">Account verification</h2>
        <p className="mt-1 text-sm text-muted">Verified accounts are reviewed by Shalter Cloud administrators.</p>
        {me.verified ? <p className="mt-3 rounded-xl bg-secondary px-4 py-3 text-sm font-semibold">Your account is verified.</p> : verificationRequest?.status === "pending" ? (
          <p className="mt-3 rounded-xl bg-secondary px-4 py-3 text-sm">Your verification request is pending review.</p>
        ) : (
          <form onSubmit={requestProfileVerification} className="mt-3 space-y-3">
            <textarea value={verificationReason} onChange={(e) => setVerificationReason(e.target.value.slice(0, 1000))} placeholder="Tell us why this account should be verified" rows={3} className="w-full resize-none rounded-xl border border-border bg-transparent px-4 py-3 outline-none" />
            <PrimaryButton disabled={!verificationReason.trim()}>Request verification</PrimaryButton>
          </form>
        )}
      </section>

      <section className="mt-10 border-t border-separator pt-8">
        <h2 className="text-lg font-bold">Close friends</h2>
        <p className="mt-1 text-sm text-muted">Only you can see this list. Use it for close-friends stories and future audience controls.</p>
        <form onSubmit={addCloseFriend} className="mt-3 flex gap-2">
          <input value={closeFriendUsername} onChange={(e) => setCloseFriendUsername(e.target.value)} placeholder="Username" className="min-w-0 flex-1 rounded-xl border border-border bg-transparent px-4 py-3 outline-none" />
          <PrimaryButton disabled={!closeFriendUsername.trim()}>Add</PrimaryButton>
        </form>
        <div className="mt-3 space-y-2">{closeFriends.map((friend) => <div key={friend.id} className="flex items-center rounded-xl bg-secondary px-4 py-3 text-sm"><span className="flex-1 font-semibold">@{friend.username}</span><button type="button" onClick={() => removeCloseFriend(friend.username)} className="font-semibold text-danger">Remove</button></div>)}</div>
      </section>

      <section className="mt-10 border-t border-separator pt-8">
        <h2 className="text-lg font-bold">Account control</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" onClick={deactivate} className="rounded-xl bg-secondary px-4 py-3 text-sm font-semibold">Deactivate account</button>
          <button type="button" onClick={deleteAccount} className="rounded-xl border border-danger px-4 py-3 text-sm font-semibold text-danger">Delete account</button>
        </div>
      </section>

      <section className="mt-10 border-t border-separator pt-8">
        <h2 className="text-lg font-bold">Find friends and invite</h2>
        <p className="mt-1 text-sm text-muted">Contacts are hashed locally on the server and used only after your explicit consent.</p>
        <form onSubmit={syncContacts} className="mt-3 space-y-3">
          <textarea value={contactInput} onChange={(e) => setContactInput(e.target.value)} placeholder="Email or phone, one per line" rows={3} className="w-full resize-none rounded-xl border border-border bg-transparent px-4 py-3 outline-none" />
          <div className="flex flex-wrap gap-2"><PrimaryButton disabled={!contactInput.trim()}>Sync contacts with consent</PrimaryButton>{contactSync.consented && <button type="button" onClick={revokeContactSync} className="rounded-xl bg-secondary px-4 py-3 text-sm font-semibold">Revoke consent</button>}</div>
        </form>
        {contactSync.consented && <p className="mt-3 text-sm text-muted">{contactSync.contactsCount} synced · {contactSync.matches.length} Shalter Cloud matches</p>}
        {contactSync.matches.length > 0 && <div className="mt-2 space-y-2">{contactSync.matches.map((match) => <Link key={match.id} href={`/${match.username}`} className="block rounded-xl bg-secondary px-4 py-3 text-sm font-semibold">@{match.username} · {match.name}</Link>)}</div>}
        <form onSubmit={createInvite} className="mt-5 space-y-3">
          <div className="flex gap-2"><select value={invite.channel} onChange={(e) => setInvite({ ...invite, channel: e.target.value as "email" | "phone" })} className="rounded-xl border border-border bg-transparent px-3 py-3"><option value="email">Email</option><option value="phone">Phone</option></select><input value={invite.destination} onChange={(e) => setInvite({ ...invite, destination: e.target.value })} placeholder="Destination" className="min-w-0 flex-1 rounded-xl border border-border bg-transparent px-4 py-3 outline-none" /></div>
          <PrimaryButton disabled={!invite.destination.trim()}>Create invite link</PrimaryButton>
        </form>
        {inviteUrl && <input readOnly value={inviteUrl} onFocus={(e) => e.currentTarget.select()} className="mt-3 w-full rounded-xl border border-border bg-transparent px-4 py-3 text-sm" />}
      </section>

      <section className="mt-10 border-t border-separator pt-8">
        <h2 className="text-lg font-bold">Two-factor authentication</h2>
        {twoFactorEnabled ? (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-muted">Your account is protected with an authenticator app.</p>
            <input value={twoFactorCode} onChange={(e) => setTwoFactorCode(e.target.value)} placeholder="Authenticator code" className="w-full rounded-xl border border-border bg-transparent px-4 py-3 outline-none" />
            <button type="button" onClick={disableTwoFactor} className="rounded-xl border border-danger px-4 py-3 text-sm font-semibold text-danger">Disable 2FA</button>
            {backupCodes.length > 0 && <div className="rounded-xl bg-secondary p-4 text-sm"><div className="font-semibold">Save these backup codes</div><code className="mt-2 block break-words">{backupCodes.join(" · ")}</code></div>}
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {!twoFactorSecret ? <button type="button" onClick={setupTwoFactor} className="rounded-xl bg-secondary px-4 py-3 text-sm font-semibold">Set up authenticator</button> : (
              <form onSubmit={enableTwoFactor} className="space-y-3">
                <p className="text-sm text-muted">Add this secret to your authenticator app:</p>
                <code className="block break-all rounded-xl bg-secondary p-4 text-sm">{twoFactorSecret}</code>
                <input value={twoFactorCode} onChange={(e) => setTwoFactorCode(e.target.value)} placeholder="6-digit code" className="w-full rounded-xl border border-border bg-transparent px-4 py-3 outline-none" />
                <PrimaryButton disabled={twoFactorCode.length !== 6}>Enable 2FA</PrimaryButton>
              </form>
            )}
          </div>
        )}
      </section>

      {photoMenu && (
        <OptionsMenu
          onClose={() => setPhotoMenu(false)}
          options={[
            { label: "Upload Photo", bold: true, onClick: () => (setPhotoMenu(false), fileInput.current?.click()) },
            {
              label: "Remove Current Photo",
              danger: true,
              onClick: async () => {
                setPhotoMenu(false);
                const fd = new FormData();
                fd.append("removeAvatar", "1");
                await send(fd);
                toast("Profile photo removed.");
              },
            },
          ]}
        />
      )}
    </div>
  );
}

type SessionView = {
  id: string;
  createdAt: number;
  lastSeenAt: number;
  userAgent: string;
  ipAddress: string;
  isCurrent: boolean;
};

type FollowRequestView = { id: number; username: string; name: string; avatar: string | null; created_at: number };
