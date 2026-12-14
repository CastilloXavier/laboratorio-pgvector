// Comprobación 4: la pregunta de las dos versiones, sin filtro y con filtro de fecha.
//   npm run versiones                 -> filtro desde 2026-01-01
//   npm run versiones -- 2025-01-01   -> otra fecha mínima
import { config } from "../src/config.ts";
import { header, printRanking } from "../src/format.ts";
import { answerQuestion } from "../src/rag.ts";
import { closePools, createPgSearch, createPgSearchSince } from "../src/search/index.ts";

if (!config.databaseUrl) throw new Error("Falta DATABASE_URL en el .env");
const pregunta = "¿Cuánto es el bono de bienvenida y cuántas veces tengo que apostarlo?";
const fechaMinima = process.argv[2] ?? "2026-01-01";

const variantes = [
  { etiqueta: "SIN filtro", search: createPgSearch(config.databaseUrl) },
  { etiqueta: `CON filtro fecha >= ${fechaMinima}`, search: createPgSearchSince(config.databaseUrl, fechaMinima) },
];

for (const { etiqueta, search } of variantes) {
  header(etiqueta);
  const { respuesta, chunks } = await answerQuestion(search, pregunta, 3);
  console.log(`Pregunta: ${pregunta}`);
  printRanking("Chunks recuperados:", chunks);
  console.log(`\nRespuesta:\n${respuesta}`);
}

await closePools();
