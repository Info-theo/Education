import AdminPageClient from "./page-client";

export const metadata = {
  title: "Administration · Ressources pédagogiques",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPageClient />;
}
