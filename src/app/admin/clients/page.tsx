import { asc } from "drizzle-orm";
import { withRetry } from "@/lib/db";
import { clientLogos } from "@/lib/db/schema";
import { ClientsManager } from "@/components/admin/clients-manager";

export const metadata = { title: "Admin | Client Logos" };
export const dynamic = "force-dynamic";

export default async function AdminClientsPage() {
  const rows = await withRetry((db) =>
    db.select().from(clientLogos).orderBy(asc(clientLogos.sortOrder), asc(clientLogos.name))
  );
  return <ClientsManager initialClients={rows} />;
}
