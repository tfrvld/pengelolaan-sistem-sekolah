const DOMAIN_SINTETIS = "sdn.106817";

export function buatEmailDariNama(nama: string): string {
  const slug = nama
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, ".");
  return `${slug}@${DOMAIN_SINTETIS}`;
}
