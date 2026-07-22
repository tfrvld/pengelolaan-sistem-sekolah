import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { curUser } = useAuth();

  return (
    <div
      className="card-u bg-primary text-white border-0"
      style={{ background: "linear-gradient(120deg, #6366f1, #8b5cf6)" }}
    >
      <div className="card-b position-relative">
        <h4 className="fw-bold mb-2">Halo, {curUser?.nama}!</h4>
        <p className="mb-0 fs-6" style={{ opacity: 0.9 }}>
          Selamat datang di Sistem Administrasi Guru.
        </p>
        <i
          className="fas fa-chalkboard-teacher position-absolute"
          style={{ right: 20, bottom: -10, fontSize: "6rem", opacity: 0.15 }}
        ></i>
      </div>
    </div>
  );
}
