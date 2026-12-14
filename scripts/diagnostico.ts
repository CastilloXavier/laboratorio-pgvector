// Comprobación 5: diagnóstico del sistema completo, paso a paso.
// Cada línea es OK o FALLO, para ver de un vistazo dónde está el problema.
import { config } from "../src/config.ts";
import { loadDocuments } from "../src/corpus.ts";
import { embed } from "../src/embeddings.ts";
import { header } from "../src/format.ts";
import { closePools, createMemorySearch, createPgSearch, getPool } from "../src/search/index.ts";

let fallos = 0;
function check(ok: boolean, texto: string) {
  console.log(`${ok ? "  OK   " : "  FALLO"}  ${texto}`);
  if (!ok) fallos++;
}

header("1. Configuración");
check(!!process.env.OPENAI_API_KEY, "OPENAI_API_KEY definida");
check(!!process.env.OPENAI_BASE_URL, `OPENAI_BASE_URL = ${process.env.OPENAI_BASE_URL}`);
check(!!config.databaseUrl, `DATABASE_URL definida (createSearch usará ${config.databaseUrl ? "pgvector" : "memoria"})`);
console.log(`         modelo = ${config.modelo} · modelo de embeddings = ${config.modeloEmbedding}`);

header("2. Embeddings");
const v = await embed("prueba de diagnóstico");
const norma = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
check(v.length > 0, `dimensión del vector: ${v.length}`);
check(v.every(Number.isFinite), "todos los valores son números finitos (encoding_format: float)");
console.log(`         norma del vector: ${norma.toFixed(4)}`);

header("3. Corpus");
const docs = loadDocuments();
check(docs.length >= 8 && docs.length <= 12, `${docs.length} documentos (entre 8 y 12)`);
check(new Set(docs.map((d) => d.id)).size === docs.length, "ids únicos");
check(docs.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.fecha)), "fechas con formato AAAA-MM-DD");

if (config.databaseUrl) {
  header("4. Base de datos");
  const pool = getPool(config.databaseUrl);
  const ext = await pool.query("SELECT extversion FROM pg_extension WHERE extname = 'vector'");
  check(ext.rowCount === 1, `extensión vector instalada (versión ${ext.rows[0]?.extversion ?? "-"})`);
  const dim = await pool.query(
    "SELECT atttypmod AS dim FROM pg_attribute WHERE attrelid = 'chunks'::regclass AND attname = 'embedding'",
  );
  const dimColumna = dim.rows[0]?.dim;
  check(dimColumna === v.length, `dimensión de la columna (${dimColumna}) = dimensión del modelo (${v.length})`);
  const idx = await pool.query(
    "SELECT indexdef FROM pg_indexes WHERE tablename = 'chunks' AND indexdef ILIKE '%hnsw%vector_cosine_ops%'",
  );
  check(idx.rowCount === 1, "índice HNSW con vector_cosine_ops");
  const filas = await pool.query("SELECT count(*)::int AS n, count(DISTINCT id)::int AS d FROM chunks");
  check(filas.rows[0].n >= docs.length, `${filas.rows[0].n} filas en chunks (corpus: ${docs.length})`);
  check(filas.rows[0].n === filas.rows[0].d, "sin ids duplicados");
  const plan = await pool.query(
    `EXPLAIN SELECT id FROM chunks ORDER BY embedding <=> $1::vector LIMIT 3`,
    [JSON.stringify(v)],
  );
  const planTexto = plan.rows.map((r) => r["QUERY PLAN"]).join(" ");
  console.log(`         plan de la consulta: ${planTexto.includes("hnsw") ? "usa el índice HNSW" : "escaneo secuencial (normal con pocas filas)"}`);

  header("5. Memoria vs pgvector");
  const pregunta = "¿Me devolvéis el dinero si suspenden el partido?";
  const [rm, rp] = await Promise.all([
    (await createMemorySearch())(pregunta, 3),
    createPgSearch(config.databaseUrl)(pregunta, 3),
  ]);
  check(rm.every((r, i) => r.id === rp[i]?.id), `mismo top 3: ${rm.map((r) => r.id).join(", ")}`);
  const dif = Math.max(...rm.map((r, i) => Math.abs(r.similitud - rp[i].similitud)));
  // Los vectores de pgvector se calcularon al indexar y los de memoria se recalculan ahora:
  // el servicio de embeddings no es 100 % determinista, así que se admite una diferencia pequeña.
  check(dif < 1e-2, `similitudes prácticamente iguales (diferencia máxima ${dif.toExponential(2)}, tolerancia 1e-2)`);
  check(rm[0].id === "doc-05", `la pregunta coloquial encuentra el documento formal (top 1: ${rm[0].id})`);
}

header(fallos === 0 ? "Todo correcto" : `${fallos} comprobación(es) fallida(s)`);
await closePools();
process.exitCode = fallos === 0 ? 0 : 1;
