import { redirect } from "next/navigation";
import { requireAdminPage } from "@/server/session";

export default async function AdminPage() {
  await requireAdminPage("/admin");
  redirect("/admin/users");
}
