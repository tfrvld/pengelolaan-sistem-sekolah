import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import Sidebar from "./Sidebar";
import type { ViewId } from "../types";

import Dashboard from "../pages/Dashboard";
import AbsenMasuk from "../pages/AbsenMasuk";
import Absensi from "../pages/Absensi";
import Nilai from "../pages/Nilai";
import Agenda from "../pages/Agenda";
import Wali from "../pages/Wali";
import ModulAjar from "../pages/ModulAjar";
import DataSiswa from "../pages/admin/DataSiswa";
import Pengaturan from "../pages/admin/Pengaturan";
import AuditLog from "../pages/admin/AuditLog";
import AkunGuru from "../pages/admin/AkunGuru";
import KelasMapel from "../pages/admin/KelasMapel";

const PAGES: Record<ViewId, () => React.JSX.Element> = {
  home: Dashboard,
  absenmasuk: AbsenMasuk,
  absen: Absensi,
  nilai: Nilai,
  agenda: Agenda,
  wali: Wali,
  rpp: ModulAjar,
  siswa: DataSiswa,
  admin: Pengaturan,
  audit: AuditLog,
  "akun-guru": AkunGuru,
  "kelas-mapel": KelasMapel,
};

const PAGE_TITLES: Record<ViewId, string> = {
  home: "Dashboard",
  absenmasuk: "Absen Masuk",
  absen: "Absensi",
  nilai: "Penilaian",
  agenda: "Agenda",
  wali: "Guru Wali",
  rpp: "Modul Ajar",
  siswa: "Data Siswa",
  admin: "Pengaturan",
  audit: "Audit Log",
  "akun-guru": "Akun Guru",
  "kelas-mapel": "Kelas & Mapel",
};

export default function Layout() {
  const { curUser, logout } = useAuth();
  const [activeView, setActiveView] = useState<ViewId>("home");
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!curUser) return null;

  function handleNavigate(id: ViewId) {
    setActiveView(id);
    setMobileOpen(false);
  }

  const ActivePage = PAGES[activeView];

  return (
    <div className="wrapper" style={{ display: "flex", width: "100%" }}>
      <Sidebar
        curUser={curUser}
        activeView={activeView}
        onNavigate={handleNavigate}
        onLogout={logout}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div id="content">
        <div className="d-flex justify-content-between align-items-center mb-4 d-lg-none no-print">
          <button
            className="btn btn-white shadow-sm border"
            onClick={() => setMobileOpen(true)}
          >
            <i className="fas fa-bars text-primary"></i>
          </button>
          <h5 className="fw-bold m-0 text-primary">{PAGE_TITLES[activeView].toUpperCase()}</h5>
        </div>

        <ActivePage />
      </div>
    </div>
  );
}
