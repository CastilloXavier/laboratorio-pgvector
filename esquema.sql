-- Esquema de la base de datos vectorial.
-- Se puede ejecutar varias veces sin error gracias a IF NOT EXISTS.

-- 1. Activar la extensión pgvector (añade el tipo "vector" y los operadores <=>, <->, <#>).
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Tabla de chunks. Con un documento por chunk, el id del chunk es el id del documento.
--    - contenido: el texto del documento.
--    - metadatos: titulo, fuente y fecha en JSONB (se filtra con metadatos->>'fecha').
--    - embedding: 1024 dimensiones, lo que devuelve el modelo "embed" del curso.
CREATE TABLE IF NOT EXISTS chunks (
  id         TEXT PRIMARY KEY,
  contenido  TEXT NOT NULL,
  metadatos  JSONB NOT NULL DEFAULT '{}'::jsonb,
  embedding  VECTOR(1024) NOT NULL
);

-- 3. Índice HNSW para búsqueda aproximada por distancia coseno.
--    vector_cosine_ops hace que el índice sirva para ORDER BY embedding <=> $1.
CREATE INDEX IF NOT EXISTS chunks_embedding_hnsw
  ON chunks USING hnsw (embedding vector_cosine_ops);
