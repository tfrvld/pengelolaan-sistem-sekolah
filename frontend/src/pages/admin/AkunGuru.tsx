import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getKelas } from "../../services/kelasService";
import { getMapel } from "../../services/mapelService";
import { getUsersAktif, tambahGuru, perbaruiGuru, resetPasswordGuru } from "../../services/userService";
import type { KelasDoc, MapelDoc, UserAkun } from "../../types";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export default function AkunGuru() {
  const [kelas, setKelas] = useState<KelasDoc[]>([]);
  const [mapel, setMapel] = useState<MapelDoc[]>([]);
  const [guru, setGuru] = useState<UserAkun[]>([]);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [mapelAmpuan, setMapelAmpuan] = useState<string[]>([]);
  const [kelasAmpuan, setKelasAmpuan] = useState<string[]>([]);

  async function muatGuru() { setGuru((await getUsersAktif()).filter(u => u.role === "Guru")); }
  useEffect(() => { getKelas().then(setKelas); getMapel().then(setMapel); void muatGuru(); }, []);

  async function buatAkun() {
    if (!nama.trim() || !email.trim() || mapelAmpuan.length === 0 || kelasAmpuan.length === 0) {
      await Swal.fire("Data belum lengkap", "Isi nama, email, lalu pilih minimal satu mapel dan satu kelas.", "warning"); return;
    }
    try {
      await tambahGuru(nama.trim(), email.trim(), mapelAmpuan, kelasAmpuan);
      setNama(""); setEmail(""); setMapelAmpuan([]); setKelasAmpuan([]);
      await muatGuru();
      await Swal.fire("Akun dibuat", "Akun guru siap digunakan dengan password awal.", "success");
    } catch (err) {
      const kode = (err as { code?: string }).code;
      await Swal.fire("Gagal membuat akun", kode === "auth/email-already-in-use" ? "Email sudah digunakan akun lain." : (err as Error).message, "error");
    }
  }

  async function kelolaAkun(user: UserAkun) {
    const html = `<p class="small text-muted">Email login: ${escapeHtml(user.email || "Belum tercatat")}</p>
      <label class="form-label text-start w-100 fw-bold">Mapel ampuan</label><div class="text-start border rounded p-2 mb-3" style="max-height:150px;overflow:auto">${mapel.map(m => `<label class="d-flex align-items-center gap-2 p-2 border-bottom"><input type="checkbox" class="form-check-input m-0 guru-mapel-check" value="${escapeHtml(m.nama)}" ${user.mapelAmpuan.includes(m.nama) ? "checked" : ""}><span>${escapeHtml(m.nama)}</span></label>`).join("") || "<small class='text-muted'>Belum ada mapel.</small>"}</div>
      <label class="form-label text-start w-100 fw-bold">Kelas ampuan</label><div class="text-start border rounded p-2 mb-3" style="max-height:210px;overflow:auto"><div class="row g-1">${kelas.map(k => `<div class="col-6"><label class="d-flex align-items-center gap-2 p-2 border rounded h-100"><input type="checkbox" class="form-check-input m-0 guru-kelas-check" value="${escapeHtml(k.nama)}" ${(user.kelasAmpuan || []).includes(k.nama) ? "checked" : ""}><span>${escapeHtml(k.nama)}</span></label></div>`).join("") || "<small class='text-muted'>Belum ada kelas.</small>"}</div></div>
      <label class="form-label text-start w-100 mt-2">Status akun</label><select id="guru-status" class="swal2-select"><option value="Aktif" ${user.status === "Aktif" ? "selected" : ""}>Aktif</option><option value="Nonaktif" ${user.status === "Nonaktif" ? "selected" : ""}>Nonaktif</option></select>`;
    const result = await Swal.fire({ title: `Kelola ${user.nama}`, html, showCancelButton: true, confirmButtonText: "Simpan", cancelButtonText: "Batal", preConfirm: () => {
      const selectedKelas = Array.from(document.querySelectorAll<HTMLInputElement>(".guru-kelas-check:checked"), input => input.value);
      const selectedMapel = Array.from(document.querySelectorAll<HTMLInputElement>(".guru-mapel-check:checked"), input => input.value);
      if (selectedMapel.length === 0 || selectedKelas.length === 0) { Swal.showValidationMessage("Pilih minimal satu mapel dan satu kelas."); return; }
      return { mapelAmpuan: selectedMapel, kelasAmpuan: selectedKelas, status: (document.getElementById("guru-status") as HTMLSelectElement).value as "Aktif" | "Nonaktif" };
    }});
    if (!result.isConfirmed || !result.value) return;
    try { await perbaruiGuru(user.id, result.value); await muatGuru(); await Swal.fire("Tersimpan", "Data akun guru diperbarui.", "success"); }
    catch (err) { await Swal.fire("Gagal", (err as Error).message, "error"); }
  }

  async function resetPassword(user: UserAkun) {
    if (!user.email) { await Swal.fire("Email tidak tersedia", "Akun ini belum memiliki email untuk menerima tautan reset.", "warning"); return; }
    const ok = await Swal.fire({ title: "Kirim tautan reset password?", text: `Tautan dikirim ke ${user.email}.`, icon: "question", showCancelButton: true, confirmButtonText: "Kirim" });
    if (!ok.isConfirmed) return;
    try { await resetPasswordGuru(user.email); await Swal.fire("Terkirim", "Tautan reset password sudah dikirim.", "success"); }
    catch (err) { await Swal.fire("Gagal", (err as Error).message, "error"); }
  }

  return <div>
    <div className="card-u"><div className="card-h"><i className="fas fa-user-plus me-2" />Buat Akun Guru</div><div className="card-b">
      <div className="row g-3">
        <div className="col-12 col-lg-4"><div className="mb-3"><label className="small fw-bold">Nama</label><input className="form-control" value={nama} onChange={e => setNama(e.target.value)} /></div><div><label className="small fw-bold">Email login</label><input type="email" className="form-control" value={email} onChange={e => setEmail(e.target.value)} /></div></div>
        <div className="col-12 col-lg-4"><label className="small fw-bold d-flex justify-content-between mb-2">Mapel ampuan <span className="badge bg-primary">{mapelAmpuan.length} dipilih</span></label><div className="border rounded p-2" style={{ maxHeight: 190, overflowY: "auto" }}>{mapel.length ? <div className="row g-1">{mapel.map(m => <div className="col-6" key={m.id}><label className={`d-flex align-items-center gap-2 p-2 border rounded h-100 ${mapelAmpuan.includes(m.nama) ? "bg-primary-subtle border-primary" : "bg-white"}`}><input type="checkbox" className="form-check-input m-0" checked={mapelAmpuan.includes(m.nama)} onChange={e => setMapelAmpuan(current => e.target.checked ? [...current, m.nama] : current.filter(v => v !== m.nama))} /><span className="small">{m.nama}</span></label></div>)}</div> : <small className="text-muted">Tambahkan mapel melalui menu Kelas &amp; Mapel.</small>}</div></div>
        <div className="col-12 col-lg-4"><label className="small fw-bold d-flex justify-content-between mb-2">Kelas ampuan <span className="badge bg-success">{kelasAmpuan.length} dipilih</span></label><div className="border rounded p-2" style={{ maxHeight: 190, overflowY: "auto" }}>{kelas.length ? <div className="row g-1">{kelas.map(k => <div className="col-6" key={k.id}><label className={`d-flex align-items-center gap-2 p-2 border rounded h-100 ${kelasAmpuan.includes(k.nama) ? "bg-success-subtle border-success" : "bg-white"}`}><input type="checkbox" className="form-check-input m-0" checked={kelasAmpuan.includes(k.nama)} onChange={e => setKelasAmpuan(current => e.target.checked ? [...current, k.nama] : current.filter(v => v !== k.nama))} /><span className="small">{k.nama}</span></label></div>)}</div> : <small className="text-muted">Tambahkan kelas melalui menu Kelas &amp; Mapel.</small>}</div></div>
        <div className="col-12"><button onClick={buatAkun} className="btn btn-warning text-white w-100"><i className="fas fa-user-plus me-2" />Buat Akun Guru</button><small className="text-muted d-block mt-2">Password awal akun baru: sekolah123. Guru diminta menggantinya saat login pertama.</small></div>
      </div>
    </div></div>
    <div className="card-u"><div className="card-h"><i className="fas fa-users-cog me-2" />Daftar Akun Guru</div><div className="card-b"><div className="table-responsive"><table className="table table-hover align-middle"><thead><tr><th>Nama</th><th>Email login</th><th>Mapel</th><th>Kelas</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
      {guru.map(user => <tr key={user.id}><td>{user.nama}</td><td>{user.email || "—"}</td><td>{user.mapelAmpuan.join(", ") || "—"}</td><td>{(user.kelasAmpuan || []).join(", ") || "Belum diatur"}</td><td><span className={`badge ${user.status === "Aktif" ? "bg-success" : "bg-secondary"}`}>{user.status}</span></td><td><div className="d-flex gap-2"><button title="Reset password" onClick={() => resetPassword(user)} className="btn btn-sm btn-outline-primary"><i className="fas fa-key" /></button><button title="Kelola akun" onClick={() => kelolaAkun(user)} className="btn btn-sm btn-outline-secondary"><i className="fas fa-edit" /></button></div></td></tr>)}
      {guru.length === 0 && <tr><td colSpan={6} className="text-center text-muted">Belum ada akun guru.</td></tr>}
    </tbody></table></div></div></div>
  </div>;
}
