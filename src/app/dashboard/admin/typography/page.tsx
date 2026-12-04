import { redirect } from "next/navigation";

export default function AdminTypographyPage() {
    redirect("/dashboard/admin/design-system?tab=typography");
}
