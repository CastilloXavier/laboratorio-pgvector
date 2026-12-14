// Comprobación 1: el ranking de memoria y el de pgvector, uno junto al otro.
//   npm run comparar -- "¿me devolvéis el dinero si suspenden el partido?"
import { config } from "../src/config.ts";
import { formatRanking, header } from "../src/format.ts";
import { closePools, createMemorySearch, createPgSearch } from "../src/search/index.ts";

const pregunta = process.argv[2] ?? "¿Me devolvéis el dinero si suspenden el partido?";
const k = 5;
if (!config.databaseUrl) throw new Error("Falta DATABASE_URL en el .env");

const memoria = await createMemorySearch();
const pgvector = createPgSearch(config.databaseUrl);
const [rm, rp] = await Promise.all([memoria(pregunta, k), pgvector(pregunta, k)]);

header(`Pregunta: ${pregunta}`);
const izq = formatRanking(rm);
const der = formatRanking(rp);
const ancho = Math.max(...izq.map((l) => l.length), 10) + 4;
console.log("MEMORIA".padEnd(ancho) + "PGVECTOR");
for (let i = 0; i < k; i++) console.log((izq[i] ?? "").padEnd(ancho) + (der[i] ?? ""));

const mismoOrden = rm.every((r, i) => r.id === rp[i]?.id);
const difMax = Math.max(...rm.map((r) => Math.abs(r.similitud - (rp.find((p) => p.id === r.id)?.similitud ?? NaN))));
console.log(`\nMismo orden: ${mismoOrden ? "sí" : "no"} · diferencia máxima de similitud: ${difMax.toExponential(2)}`);

await closePools();
