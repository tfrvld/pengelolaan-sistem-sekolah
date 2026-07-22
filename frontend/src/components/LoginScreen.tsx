import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getUsersAktif } from "../services/userService";
import { useAuth } from "../context/AuthContext";
import type { UserAkun } from "../types";

export default function LoginScreen() {
  const [users, setUsers] = useState<UserAkun[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const { login } = useAuth();

  useEffect(() => {
    getUsersAktif()
      .then((data) => {
        setUsers(data);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        Swal.fire("Gagal Memuat", err.message, "error");
      });
  }, []);

  function handleLogin() {
    if (!selectedId) {
      Swal.fire("Error", "Pilih User terlebih dahulu", "error");
      return;
    }
    const user = users.find((u) => u.id === selectedId);
    if (user) login(user);
  }

  return (
    <div id="login-screen">
      <div className="login-box">
        <div className="mb-4">
          <i className="fas fa-shapes fa-3x text-white mb-3" style={{ opacity: 0.9 }}></i>
          <h3 className="text-white fw-bold">SISTEM GURU</h3>
          <p className="text-white-50 small">Sistem Administrasi Terpadu</p>
        </div>
        <select
          className="form-select form-select-lg mb-4 text-center rounded-pill fw-bold text-secondary"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          <option value="">{loading ? "Memuat Data..." : "Pilih User..."}</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nama}
            </option>
          ))}
        </select>
        <button
          onClick={handleLogin}
          className="btn btn-warning w-100 btn-lg rounded-pill fw-bold text-white shadow"
          style={{ background: "linear-gradient(45deg, #f59e0b, #d97706)", border: "none" }}
        >
          MASUK APLIKASI
        </button>
      </div>
    </div>
  );
}
