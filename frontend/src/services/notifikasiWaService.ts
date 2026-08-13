const WORKER_URL = import.meta.env.VITE_WA_WORKER_URL;
const APP_SECRET = import.meta.env.VITE_WA_APP_SECRET;

/**
 * Kirim notifikasi WhatsApp lewat Cloudflare Worker (yang meneruskan ke Fonnte).
 * Sengaja TIDAK melempar error kalau gagal - notifikasi WA itu "pelengkap",
 * bukan boleh sampai bikin proses absensi utama ikut gagal/batal.
 */
export async function kirimNotifikasiWA(nomorOrtu: string, pesan: string): Promise<void> {
  if (!WORKER_URL || !APP_SECRET) {
    console.warn("Notifikasi WA belum dikonfigurasi (VITE_WA_WORKER_URL / VITE_WA_APP_SECRET kosong di .env)");
    return;
  }
  if (!nomorOrtu) return;

  try {
    const res = await fetch(WORKER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-App-Secret": APP_SECRET,
      },
      body: JSON.stringify({ target: nomorOrtu, message: pesan }),
    });
    if (!res.ok) {
      console.error("Worker WA merespons gagal:", await res.text());
    }
  } catch (err) {
    console.error("Gagal kirim notifikasi WA:", err);
  }
}

export function buatPesanAbsenMasuk(
  namaSiswa: string,
  status: "Tepat Waktu" | "Terlambat" | "Tidak Hadir",
  jam: string,
  namaSekolah: string
): string {
  const sekolah = namaSekolah || "Sekolah";

  if (status === "Tidak Hadir") {
    return `Yth. Orang Tua/Wali dari *${namaSiswa}*,\n\nAnanda tercatat *Tidak Hadir* di sekolah hari ini.\n\n- ${sekolah}`;
  }

  return `Yth. Orang Tua/Wali dari *${namaSiswa}*,\n\nAnanda tercatat hadir di sekolah pukul *${jam}* (${status}).\n\n- ${sekolah}`;
}
