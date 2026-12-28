import { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

type Kehadiran = {
  tanggal: string;
  kelas: string;
  mapel: string;
  status: string;
};
type Nilai = {
  tanggal?: string;
  waktu?: { toDate?: () => Date };
  kelas: string;
  mapel: string;
  nilai: number;
};
type Siswa = { kelas: string };
type Ringkasan = { absensi: Kehadiran[]; nilai: Nilai[]; siswa: Siswa[] };

const BULAN = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
});
const DAFTAR_BULAN = Array.from({ length: 12 }, (_, bulan) =>
  new Intl.DateTimeFormat("id-ID", { month: "long" }).format(new Date(2026, bulan, 1)),
);

function formatTanggal(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function BarChart({ points }: { points: { label: string; value: number }[] }) {
  const width = 640;
  const height = 210;
  const left = 35;
  const right = 12;
  const top = 14;
  const bottom = 30;
  const chartHeight = height - top - bottom;
  const slot = (width - left - right) / Math.max(points.length, 1);
  const barWidth = Math.min(30, slot * 0.58);
  return (
    <svg
      className="dashboard-chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Grafik persentase kehadiran per hari"
    >
      {[0, 50, 100].map((tick) => {
        const y = top + chartHeight * (1 - tick / 100);
        return (
          <g key={tick}>
            <line
              x1={left}
              x2={width - right}
              y1={y}
              y2={y}
              stroke="#e8edf5"
              strokeDasharray={tick === 0 ? undefined : "4 5"}
            />
            <text
              x={left - 8}
              y={y + 4}
              textAnchor="end"
              fill="#94a3b8"
              fontSize="10"
            >
              {tick}%
            </text>
          </g>
        );
      })}
      {points.map((point, index) => {
        const x = left + index * slot + (slot - barWidth) / 2;
        const barHeight = (chartHeight * point.value) / 100;
        return (
          <g key={`${point.label}-${index}`}>
            <rect
              x={x}
              y={top + chartHeight - barHeight}
              width={barWidth}
              height={barHeight}
              rx="6"
              fill={point.value >= 75 ? "#6366f1" : "#a5b4fc"}
            >
              <title>
                {point.label}: {point.value}%
              </title>
            </rect>
            <text
              x={x + barWidth / 2}
              y={height - 9}
              textAnchor="middle"
              fill="#64748b"
              fontSize="10"
            >
              {point.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Dashboard() {
  const { curUser } = useAuth();
  const [data, setData] = useState<Ringkasan>({
    absensi: [],
    nilai: [],
    siswa: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tahunSekarang] = useState(() => new Date().getFullYear());
  const [bulanTerpilih, setBulanTerpilih] = useState(() => new Date().getMonth());
  const [tahunTerpilih, setTahunTerpilih] = useState(() => new Date().getFullYear());
  const periodeTerpilih = BULAN.format(new Date(tahunTerpilih, bulanTerpilih, 1));

  useEffect(() => {
    let aktif = true;
    async function muatData() {
      setLoading(true);
      setError("");
      try {
        const [absensiSnap, nilaiSnap, siswaSnap] = await Promise.all([
          getDocs(collection(db, "absensi")),
          getDocs(collection(db, "nilai")),
          getDocs(collection(db, "siswa")),
        ]);
        if (!aktif) return;
        setData({
          absensi: absensiSnap.docs.map((d) => d.data() as Kehadiran),
          nilai: nilaiSnap.docs.map((d) => d.data() as Nilai),
          siswa: siswaSnap.docs.map((d) => d.data() as Siswa),
        });
      } catch {
        if (aktif)
          setError(
            "Data dashboard belum dapat dimuat. Periksa koneksi lalu muat ulang halaman.",
          );
      } finally {
        if (aktif) setLoading(false);
      }
    }
    void muatData();
    return () => {
      aktif = false;
    };
  }, []);

  const ringkasan = useMemo(() => {
    const kelasGuru =
      curUser?.role === "Guru" ? new Set(curUser.kelasAmpuan ?? []) : null;
    const daftarMapel = Array.isArray(curUser?.mapelAmpuan)
      ? curUser.mapelAmpuan
      : curUser?.mapelAmpuan
        ? [curUser.mapelAmpuan]
        : [];
    const cocok = (row: { kelas: string; mapel?: string }) =>
      (!kelasGuru || kelasGuru.has(row.kelas)) &&
      (curUser?.role !== "Guru" ||
        !row.mapel ||
        daftarMapel.includes(row.mapel));
    const hariPertama = formatTanggal(
      new Date(tahunTerpilih, bulanTerpilih, 1),
    );
    const hariTerakhir = formatTanggal(
      new Date(tahunTerpilih, bulanTerpilih + 1, 0),
    );
    const absensiTersaring = data.absensi.filter(cocok);
    const absensi = absensiTersaring.filter(
      (row) => row.tanggal >= hariPertama && row.tanggal <= hariTerakhir,
    );
    const nilai = data.nilai.filter((row) => cocok(row));
    const siswa = data.siswa.filter(
      (row) => !kelasGuru || kelasGuru.has(row.kelas),
    );

    const perHari = new Map<string, { hadir: number; total: number }>();
    absensi.forEach((row) => {
      const point = perHari.get(row.tanggal) ?? { hadir: 0, total: 0 };
      point.total += 1;
      if (row.status === "Hadir" || row.status === "Telat") point.hadir += 1;
      perHari.set(row.tanggal, point);
    });
    const tren = Array.from(perHari.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([tanggal, point]) => ({
        label: new Date(`${tanggal}T00:00:00`).getDate().toString(),
        value: point.total ? Math.round((point.hadir / point.total) * 100) : 0,
      }));
    const jumlahHadir = absensi.filter(
      (row) => row.status === "Hadir" || row.status === "Telat",
    ).length;
    const nilaiValid = nilai
      .map((row) => Number(row.nilai))
      .filter((n) => Number.isFinite(n));
    const rataNilai = nilaiValid.length
      ? nilaiValid.reduce((a, b) => a + b, 0) / nilaiValid.length
      : null;
    const tuntas = nilaiValid.filter((n) => n >= 75).length;
    return {
      siswa: siswa.length,
      kehadiran: absensi.length
        ? Math.round((jumlahHadir / absensi.length) * 100)
        : null,
      rataNilai: rataNilai === null ? null : Math.round(rataNilai * 10) / 10,
      tuntas: nilaiValid.length
        ? Math.round((tuntas / nilaiValid.length) * 100)
        : null,
      tren,
      tahunTersedia: [...new Set([
        tahunSekarang,
        tahunTerpilih,
        ...absensiTersaring.map((row) => Number(row.tanggal.slice(0, 4))).filter(Number.isFinite),
      ])].sort((a, b) => b - a),
      jumlahPertemuan: new Set(
        absensi.map((a) => `${a.tanggal}|${a.kelas}|${a.mapel}`),
      ).size,
      jumlahNilai: nilaiValid.length,
    };
  }, [curUser, data, tahunSekarang, bulanTerpilih, tahunTerpilih]);

  const statCards = [
    {
      label: "Siswa terpantau",
      value: ringkasan.siswa.toLocaleString("id-ID"),
      icon: "fa-user-graduate",
      color: "#6366f1",
      note: "Sesuai cakupan kelas",
    },
    {
      label: "Kehadiran periode dipilih",
      value: ringkasan.kehadiran === null ? "—" : `${ringkasan.kehadiran}%`,
      icon: "fa-calendar-check",
      color: "#10b981",
      note: `${ringkasan.jumlahPertemuan} pertemuan tercatat`,
    },
    {
      label: "Rata-rata nilai",
      value:
        ringkasan.rataNilai === null
          ? "—"
          : ringkasan.rataNilai.toLocaleString("id-ID"),
      icon: "fa-graduation-cap",
      color: "#f59e0b",
      note: `${ringkasan.jumlahNilai} nilai tersimpan`,
    },
    {
      label: "Nilai ≥ 75",
      value: ringkasan.tuntas === null ? "—" : `${ringkasan.tuntas}%`,
      icon: "fa-award",
      color: "#ec4899",
      note: "Dari nilai yang tersedia",
    },
  ];

  return (
    <div className="dashboard-page">
      <div className="card-u dashboard-welcome">
        <div className="dashboard-welcome-copy">
          <span className="dashboard-eyebrow">
            DASHBOARD • {periodeTerpilih.toLocaleUpperCase("id-ID")}
          </span>
          <h3>Halo, {curUser?.nama}!</h3>
          <p>Pantau kehadiran dan perkembangan belajar dalam satu ringkasan.</p>
        </div>
        <div className="dashboard-welcome-icon">
          <i className="fas fa-chalkboard-teacher" />
        </div>
      </div>

      {error && (
        <div className="alert alert-warning py-2" role="alert">
          {error}
        </div>
      )}

      <div className="row g-3 mb-3">
        {statCards.map((item) => (
          <div className="col-6 col-xl-3" key={item.label}>
            <div className="dashboard-stat card-u">
              <div
                className="dashboard-stat-icon"
                style={{ color: item.color, background: `${item.color}15` }}
              >
                <i className={`fas ${item.icon}`} />
              </div>
              <div className="dashboard-stat-label">{item.label}</div>
              <div className="dashboard-stat-value">
                {loading ? "…" : item.value}
              </div>
              <div className="dashboard-stat-note">{item.note}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-12 col-xl-8">
          <section className="card-u dashboard-panel h-100">
            <div className="dashboard-panel-head">
              <div>
                <h5>Tren kehadiran</h5>
                <p>Persentase hadir dan telat dari absensi mapel</p>
              </div>
              <div className="dashboard-period-selectors" aria-label="Pilih periode grafik">
                <select className="form-select form-select-sm" aria-label="Pilih bulan" value={bulanTerpilih} onChange={(e) => setBulanTerpilih(Number(e.target.value))}>
                  {DAFTAR_BULAN.map((bulan, index) => <option value={index} key={bulan}>{bulan}</option>)}
                </select>
                <select className="form-select form-select-sm" aria-label="Pilih tahun" value={tahunTerpilih} onChange={(e) => setTahunTerpilih(Number(e.target.value))}>
                  {ringkasan.tahunTersedia.map((tahun) => <option value={tahun} key={tahun}>{tahun}</option>)}
                </select>
              </div>
            </div>
            <div className="dashboard-chart-wrap">
              {loading ? (
                <div className="dashboard-empty">Memuat data absensi…</div>
              ) : ringkasan.tren.length ? (
                <BarChart points={ringkasan.tren} />
              ) : (
                <div className="dashboard-empty">
                  <i className="fas fa-chart-column mb-2" />
                  <span>Tidak ada catatan absensi pada periode ini.</span>
                </div>
              )}
            </div>
            <div className="dashboard-legend">
              <span>
                <i /> Kehadiran per tanggal
              </span>
              <small>Angka di bawah grafik menunjukkan tanggal</small>
            </div>
          </section>
        </div>
        <div className="col-12 col-xl-4">
          <section className="card-u dashboard-panel h-100">
            <div className="dashboard-panel-head">
              <div>
                <h5>Ringkasan penilaian</h5>
                <p>Rekap dari nilai yang sudah tersimpan</p>
              </div>
              <span className="dashboard-grade-icon">
                <i className="fas fa-award" />
              </span>
            </div>
            {loading ? (
              <div className="dashboard-empty">Memuat data nilai…</div>
            ) : ringkasan.rataNilai === null ? (
              <div className="dashboard-empty">
                <i className="fas fa-book-open mb-2" />
                <span>Belum ada nilai yang dapat diringkas.</span>
              </div>
            ) : (
              <div className="dashboard-grade-content">
                <div className="dashboard-grade-score">
                  {ringkasan.rataNilai.toLocaleString("id-ID")}
                  <small>/ 100</small>
                </div>
                <div className="dashboard-grade-caption">
                  Rata-rata nilai seluruh penilaian
                </div>
                <div className="dashboard-progress-label">
                  <span>Nilai mencapai 75</span>
                  <strong>{ringkasan.tuntas}%</strong>
                </div>
                <div
                  className="progress dashboard-progress"
                  role="progressbar"
                  aria-valuenow={ringkasan.tuntas ?? 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="progress-bar"
                    style={{ width: `${ringkasan.tuntas}%` }}
                  />
                </div>
                <div className="dashboard-grade-footer">
                  <span>
                    <i className="fas fa-file-alt me-2" />
                    Nilai tercatat
                  </span>
                  <strong>{ringkasan.jumlahNilai}</strong>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
      <style>{`
        .dashboard-page { max-width: 1500px; margin: 0 auto; }
        .dashboard-welcome { min-height: 150px; padding: 25px 30px; display:flex; align-items:center; justify-content:space-between; color:#fff; border:0; background:linear-gradient(115deg,#4f46e5 0%,#6366f1 58%,#8b5cf6 100%); }
        .dashboard-welcome-copy { position:relative; z-index:1; }
        .dashboard-eyebrow { display:inline-block; font-size:.68rem; font-weight:800; letter-spacing:1.1px; opacity:.78; margin-bottom:9px; }
        .dashboard-welcome h3 { font-weight:800; margin:0 0 7px; font-size:1.55rem; }
        .dashboard-welcome p { margin:0; color:rgba(255,255,255,.82); font-size:.88rem; }
        .dashboard-welcome-icon { width:100px; height:100px; border-radius:28px; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,.13); color:rgba(255,255,255,.85); font-size:3rem; transform:rotate(7deg); }
        .dashboard-stat { background:#fff; padding:18px; margin:0; min-height:164px; }
        .dashboard-stat-icon { width:38px; height:38px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:1rem; margin-bottom:13px; }
        .dashboard-stat-label { color:#64748b; font-size:.76rem; font-weight:600; }
        .dashboard-stat-value { color:#0f172a; font-size:1.65rem; line-height:1.25; font-weight:800; margin:3px 0; }
        .dashboard-stat-note { color:#94a3b8; font-size:.68rem; }
        .dashboard-panel { padding:20px 22px; margin:0; background:#fff; }
        .dashboard-panel-head { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; }
        .dashboard-panel-head h5 { margin:0 0 4px; font-size:.98rem; font-weight:800; color:#1e293b; }
        .dashboard-panel-head p { color:#94a3b8; margin:0; font-size:.72rem; }
        .dashboard-badge { white-space:nowrap; border-radius:8px; background:#eef2ff; color:#6366f1; padding:7px 9px; font-size:.65rem; font-weight:700; }
        .dashboard-period-selectors { display:flex; gap:7px; }
        .dashboard-period-selectors .form-select { min-width:112px; width:auto; padding:6px 26px 6px 9px; font-size:.7rem; border-radius:8px; }
        .dashboard-chart-wrap { min-height:235px; display:flex; align-items:center; justify-content:center; margin-top:8px; }
        .dashboard-chart { display:block; width:100%; max-height:235px; overflow:visible; }
        .dashboard-empty { display:flex; flex-direction:column; justify-content:center; align-items:center; min-height:190px; color:#94a3b8; text-align:center; font-size:.8rem; padding:20px; }
        .dashboard-empty i { font-size:1.5rem; color:#cbd5e1; }
        .dashboard-legend { border-top:1px solid #f1f5f9; padding-top:12px; display:flex; justify-content:space-between; align-items:center; color:#64748b; font-size:.68rem; }
        .dashboard-legend span { display:flex; align-items:center; gap:7px; }.dashboard-legend i { width:9px; height:9px; background:#6366f1; border-radius:3px; }
        .dashboard-legend small { color:#94a3b8; font-size:.65rem; }
        .dashboard-grade-icon { width:35px; height:35px; border-radius:11px; display:flex; align-items:center; justify-content:center; background:#fff7ed; color:#f59e0b; }
        .dashboard-grade-content { padding:22px 2px 0; }
        .dashboard-grade-score { color:#1e293b; font-size:2.8rem; line-height:1; font-weight:800; letter-spacing:-1.5px; }
        .dashboard-grade-score small { color:#94a3b8; font-size:.86rem; font-weight:600; letter-spacing:0; margin-left:5px; }
        .dashboard-grade-caption { color:#94a3b8; font-size:.72rem; margin:8px 0 25px; }
        .dashboard-progress-label { display:flex; justify-content:space-between; color:#64748b; font-size:.73rem; margin-bottom:8px; }
        .dashboard-progress-label strong { color:#1e293b; }.dashboard-progress { height:8px; border-radius:10px; background:#f1f5f9; }.dashboard-progress .progress-bar { border-radius:10px; background:linear-gradient(90deg,#fbbf24,#f59e0b); }
        .dashboard-grade-footer { display:flex; justify-content:space-between; align-items:center; color:#94a3b8; font-size:.72rem; border-top:1px solid #f1f5f9; margin-top:24px; padding-top:14px; }.dashboard-grade-footer strong { color:#334155; }
        @media(max-width:575px) { .dashboard-welcome { padding:22px; min-height:130px; }.dashboard-welcome h3 { font-size:1.3rem; }.dashboard-welcome p { max-width:235px; font-size:.78rem; }.dashboard-welcome-icon { width:65px; height:65px; font-size:2rem; border-radius:20px; }.dashboard-stat { padding:14px; min-height:151px; }.dashboard-stat-value { font-size:1.4rem; }.dashboard-panel { padding:17px 14px; }.dashboard-panel-head { flex-direction:column; }.dashboard-period-selectors { width:100%; }.dashboard-period-selectors .form-select { flex:1; min-width:0; } }
      `}</style>
    </div>
  );
}
