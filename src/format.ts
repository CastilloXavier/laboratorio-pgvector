// Utilidades para imprimir resultados en la terminal (las usan los scripts).
import type { SearchResult } from "./types.ts";

export function formatRanking(resultados: SearchResult[]): string[] {
  return resultados.map(
    (r, i) => `${i + 1}. ${r.similitud.toFixed(4)}  ${r.id}  ${r.fecha}  ${r.titulo}`,
  );
}

export function printRanking(titulo: string, resultados: SearchResult[]): void {
  console.log(`\n${titulo}`);
  for (const linea of formatRanking(resultados)) console.log("  " + linea);
}

export function header(texto: string): void {
  console.log(`\n${"=".repeat(70)}\n${texto}\n${"=".repeat(70)}`);
}
