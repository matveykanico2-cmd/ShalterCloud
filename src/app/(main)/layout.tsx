import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppProvider } from "@/components/app-context";
import { Shell } from "@/components/shell";
import type { Me } from "@/lib/types";

// Every page in this group needs a logged-in user.
export default async function MainLayout({ children }: { children: ReactNode }) {
  const { currentUser } = await import("@/lib/server/auth");
  const user = await currentUser();
  if (!user) redirect("/accounts/login");
  const me: Me = {
    id: user.id,
    username: user.username,
    name: user.name,
    avatar: user.avatar,
    verified: !!user.verified,
    email: user.email,
    phone: user.phone,
    emailVerified: !!user.email_verified,
    phoneVerified: !!user.phone_verified,
    bio: user.bio,
    website: user.website,
    isPrivate: !!user.is_private,
  };
  return (
    <AppProvider initialMe={me}>
      <Shell>{children}</Shell>
    </AppProvider>
  );
}
