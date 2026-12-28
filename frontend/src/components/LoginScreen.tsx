import { useState } from "react";
import Swal from "sweetalert2";
import { FirebaseError } from "firebase/app";
import { useAuth } from "../context/AuthContext";

function pesanError(err: unknown): string {
  if (err instanceof FirebaseError) {
    switch (err.code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return "Email/nama atau password salah.";
      case "auth/too-many-requests":
        return "Terlalu banyak percobaan gagal. Coba lagi beberapa saat lagi.";
      case "auth/network-request-failed":
        return "Gagal terhubung ke server. Cek koneksi internet.";
      case "auth/user-disabled":
        return "Akun ini dinonaktifkan. Hubungi Admin.";
      default:
        return "Terjadi kesalahan saat login. Coba lagi.";
    }
  }
  return "Terjadi kesalahan yang tidak diketahui.";
}

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  async function handleLogin() {
    if (!identifier.trim() || !password) {
      Swal.fire(
        "Lengkapi Data",
        "Isi email atau nama dan password terlebih dahulu.",
        "warning",
      );
      return;
    }

    setLoading(true);
    try {
      await login(identifier.trim(), password);
    } catch (err) {
      Swal.fire("Gagal Masuk", pesanError(err), "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div id="login-screen">
      <div className="login-box">
        <div className="mb-4">
          <i
            className="fas fa-shapes fa-3x text-white mb-3"
            style={{ opacity: 0.9 }}
          ></i>
          <h3 className="text-white fw-bold">SISTEM GURU</h3>
          <p className="text-white-50 small">Sistem Administrasi Terpadu</p>
        </div>

        <input
          className="form-control mb-3 text-center rounded-pill"
          placeholder="Email atau nama"
          autoComplete="username"
          value={identifier}
          disabled={loading}
          onChange={(e) => setIdentifier(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          autoFocus
        />

        <div className="position-relative mb-3 d-flex justify-content-between">
          <div></div>
          <input
            type={showPassword ? "text" : "password"}
            className="form-control text-center rounded-pill"
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            disabled={loading}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="btn btn-sm position-absolute"
            style={{
              right: 6,
              top: 0,
              background: "none",
              border: "none",
              color: "gray",
            }}
            tabIndex={-1}
          >
            <i
              className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`}
            ></i>
          </button>
        </div>

        <button
          onClick={handleLogin}
          disabled={loading}
          className="btn btn-warning w-100 btn-lg rounded-pill fw-bold text-white shadow"
          style={{
            background: "linear-gradient(45deg, #f59e0b, #d97706)",
            border: "none",
          }}
        >
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2"></span>
              Memproses...
            </>
          ) : (
            "MASUK APLIKASI"
          )}
        </button>
      </div>
    </div>
  );
}
