import type { Metadata } from "next";
import AdminClient from "./AdminClient";

export const metadata: Metadata = {
  title: "Admin — ARUVI",
  description: "ARUVI demo admin panel. Browser-local demo data only; the PIN is not security.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminClient />;
}
