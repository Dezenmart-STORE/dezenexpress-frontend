import AdminPage from "@/components/dashboard/AdminPage";
import AdminGate from "@/components/dashboard/AdminGate";

export default function Page() {
  return (
    <AdminGate>
      <AdminPage />
    </AdminGate>
  );
}
