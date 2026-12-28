import { useState } from "react";
import Swal from "sweetalert2";
import { useAuth } from "../context/AuthContext";
import { gantiPasswordWajib, PASSWORD_DEFAULT } from "../services/authService";

export default function GantiPasswordWajib() {
  const { curUser, logout, tandaiPasswordSudahDiganti } = useAuth();
  const [passwordBaru, setPasswordBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (passwordBaru.length < 8) {
      Swal.fire("Terlalu Pendek", "Password minimal 8 karakter.", "warning");
      return;
    }
    if (!/[A-Za-z]/.test(passwordBaru) || !/\d/.test(passwordBaru)) {
      Swal.fire("Password Lemah", "Password harus mengandung kombinasi huruf dan angka.", "warning");
      return;
    }
    if (passwordBaru.toLowerCase() === PASSWORD_DEFAULT.toLowerCase()) {
      Swal.fire("Tidak Boleh Sama", "Password baru tidak boleh sama dengan password awal.", "warning");
      return;
    }
    if (passwordBaru !== konfirmasi) {
      Swal.fire("Tidak Cocok", "Konfirmasi password tidak sama dengan password baru.", "warning");
      return;
    }

    setLoading(true);
    try {
      await gantiPasswordWajib(curUser!.id, passwordBaru);
      tandaiPasswordSudahDiganti();
      Swal.fire("Berhasil", "Password berhasil diganti.", "success");
    } catch (err) {
      const kode = (err as { code?: string }).code;
      const pesan =
        kode === "auth/requires-recent-login"
          ? "Sesi login sudah terlalu lama. Silakan keluar dan login ulang, lalu coba lagi."
          : (err as Error).message;
      Swal.fire("Gagal", pesan, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div id="login-screen">
      <div className="login-box">
        <div className="mb-4">
          <i className="fas fa-key fa-3x text-warning mb-3"></i>
          <h4 className="text-white fw-bold">Ganti Password</h4>
          <p className="text-white-50 small">
            Ini login pertama Anda, {curUser?.nama}. Buat password baru sebelum melanjutkan.
          </p>
        </div>

        <input
          type="password"
          className="form-control mb-3 text-center rounded-pill"
          placeholder="Password Baru (min. 8 karakter, huruf & angka)"
          autoComplete="new-password"
          value={passwordBaru}
          disabled={loading}
          onChange={(e) => setPasswordBaru(e.target.value)}
        />
        <input
          type="password"
          className="form-control mb-3 text-center rounded-pill"
          placeholder="Konfirmasi Password Baru"
          autoComplete="new-password"
          value={konfirmasi}
          disabled={loading}
          onChange={(e) => setKonfirmasi(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
        />

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="btn btn-warning w-100 btn-lg rounded-pill fw-bold text-white shadow mb-3"
          style={{ background: "linear-gradient(45deg, #f59e0b, #d97706)", border: "none" }}
        >
          {loading ? "Menyimpan..." : "SIMPAN PASSWORD BARU"}
        </button>

        <button onClick={logout} className="btn btn-link text-white-50 btn-sm text-decoration-none">
          Batal, keluar
        </button>
      </div>
    </div>
  );
}
