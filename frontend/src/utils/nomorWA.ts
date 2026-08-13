/**
 * Normalisasi nomor HP Indonesia ke format standar untuk WhatsApp API: 628xxxxxxxxxx
 * Menerima input bebas: 08xx, +628xx, 628xx, dengan/tanpa spasi atau strip.
 * Return null kalau setelah dibersihkan polanya tidak valid.
 */
export function normalisasiNomorWA(input: string): string | null {
  const bersih = input.replace(/[^\d+]/g, "");

  let digit = bersih;
  if (digit.startsWith("+")) digit = digit.slice(1);

  if (digit.startsWith("0")) {
    digit = "62" + digit.slice(1);
  } else if (digit.startsWith("8")) {
    digit = "62" + digit;
  }

  if (!/^628\d{7,12}$/.test(digit)) {
    return null;
  }

  return digit;
}
