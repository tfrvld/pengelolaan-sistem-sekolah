import { useEffect, useState } from "react";
import { getConfig } from "../services/configService";

export function useNamaSekolah(): string {
  const [namaSekolah, setNamaSekolah] = useState("");

  useEffect(() => {
    getConfig().then((c) => setNamaSekolah(c.namaSekolah));
  }, []);

  return namaSekolah;
}
