import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import PortalShell from "@/components/portal/PortalShell";

export const dynamic = "force-dynamic";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  if (!user) redirect("/login");
  if (user.role !== "CLIENT") redirect("/dashboard");

  return (
    <PortalShell user={{ name: user.name, email: user.email }}>
      {children}
    </PortalShell>
  );
}