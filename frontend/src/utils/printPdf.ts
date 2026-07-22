import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export function printLaporanPDF(
  elementId: string,
  namaLaporan: string,
  namaSekolah: string,
  orientasi: "p" | "l" = "l"
): void {
  const container = document.getElementById(elementId);
  if (!container) return;
  const table = container.querySelector("table");
  if (!table) return;

  const doc = new jsPDF(orientasi, "mm", "a4");
  doc.setFontSize(14);
  doc.text(namaSekolah || "Sekolah", 14, 15);
  doc.setFontSize(10);
  doc.text(`Laporan: ${namaLaporan}`, 14, 22);

  autoTable(doc, {
    html: table,
    startY: 32,
    theme: "grid",
    styles: { fontSize: 8 },
  });

  doc.save(`${namaLaporan}.pdf`);
}
