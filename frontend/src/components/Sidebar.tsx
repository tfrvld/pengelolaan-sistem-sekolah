import type { UserAkun, ViewId } from "../types";

interface MenuItem {
  id: ViewId;
  label: string;
  icon: string;
  visibleFor: "all" | "Guru" | "Admin";
}

const MENU_ITEMS: MenuItem[] = [
  { id: "home", label: "Dashboard", icon: "fa-th-large", visibleFor: "all" },
  { id: "absenmasuk", label: "Absen Masuk", icon: "fa-qrcode", visibleFor: "Guru" },
  { id: "absen", label: "Absensi", icon: "fa-calendar-check", visibleFor: "Guru" },
  { id: "nilai", label: "Penilaian", icon: "fa-graduation-cap", visibleFor: "Guru" },
  { id: "agenda", label: "Agenda", icon: "fa-book-reader", visibleFor: "Guru" },
  { id: "wali", label: "Guru Wali", icon: "fa-user-friends", visibleFor: "Guru" },
  { id: "rpp", label: "Modul Ajar", icon: "fa-robot", visibleFor: "Guru" },
  { id: "siswa", label: "Data Siswa", icon: "fa-users", visibleFor: "Admin" },
  { id: "admin", label: "Pengaturan", icon: "fa-sliders-h", visibleFor: "Admin" },
  { id: "akun-guru", label: "Akun Guru", icon: "fa-user-cog", visibleFor: "Admin" },
  { id: "kelas-mapel", label: "Kelas & Mapel", icon: "fa-chalkboard-teacher", visibleFor: "Admin" },
  { id: "audit", label: "Audit Log", icon: "fa-clipboard-list", visibleFor: "Admin" },
];

interface SidebarProps {
  curUser: UserAkun;
  activeView: ViewId;
  onNavigate: (id: ViewId) => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function Sidebar({
  curUser,
  activeView,
  onNavigate,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const visibleItems = MENU_ITEMS.filter(
    (item) => item.visibleFor === "all" || item.visibleFor === curUser.role
  );

  return (
    <>
      <div
        id="sidebar-overlay"
        className={mobileOpen ? "active" : ""}
        onClick={onCloseMobile}
      ></div>

      <nav id="sidebar" className={mobileOpen ? "active" : ""}>
        <div className="sidebar-header">
          <div className="brand-text">ADMINISTRASI GURU</div>
        </div>

        <div className="profile-section">
          <div className="profile-box">
            <div className="avatar-circle">{curUser.nama.charAt(0)}</div>
            <div className="profile-info">
              <div className="profile-name">{curUser.nama}</div>
              <div className="profile-role">{curUser.role}</div>
            </div>
          </div>
        </div>

        <ul className="sb-menu">
          {visibleItems.map((item) => (
            <li key={item.id}>
              <a
                className={activeView === item.id ? "active" : ""}
                onClick={() => onNavigate(item.id)}
                style={{ cursor: "pointer" }}
              >
                <i className={`fas ${item.icon}`}></i> {item.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="sidebar-footer">
          <a onClick={onLogout} className="btn btn-danger w-100 btn-sm fw-bold" style={{ cursor: "pointer" }}>
            <i className="fas fa-sign-out-alt me-2"></i> Keluar
          </a>
        </div>
      </nav>
    </>
  );
}
