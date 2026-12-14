// Hace una pregunta al RAG usando el almacén que elija createSearch().
//   npm run preguntar -- "¿Cuánto tarda una retirada por Bizum?"
import { config } from "../src/config.ts";
import { printRanking } from "../src/format.ts";
import { answerQuestion } from "../src/rag.ts";
import { closePools, createSearch } from "../src/search/index.ts";

const pregunta = process.argv[2] ?? "¿Cuánto tarda una retirada por Bizum?";
const search = await createSearch();

const { respuesta, chunks } = await answerQuestion(search, pregunta, 3);
console.log(`Almacén: ${config.databaseUrl ? "pgvector" : "memoria"}`);
console.log(`Pregunta: ${pregunta}`);
printRanking("Chunks recuperados:", chunks);
console.log(`\nRespuesta:\n${respuesta}`);

await closePools();
