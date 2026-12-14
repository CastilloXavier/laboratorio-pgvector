# Laboratorio pgvector: un RAG, dos almacenes

RAG sobre **bet4bet**, una casa de apuestas inventada. El mismo código responde preguntas buscando en memoria o en Postgres con pgvector: el RAG solo recibe una función `search(pregunta, k)` y no sabe en qué almacén busca.

## Requisitos

- Node.js 20 o superior
- Docker
- Un `.env` creado a partir de `.env.example`, con tu clave del curso

## Cómo ejecutarlo

```bash
npm install
cp .env.example .env          # y pon tu OPENAI_API_KEY
npm run db                    # docker compose up -d --wait  (Postgres en localhost:5433)
npm run indexar               # crea el esquema e indexa el corpus (12 filas)
npm run preguntar -- "¿Cuánto tarda una retirada por Bizum?"
```

Para usar el buscador en memoria, borra o comenta `DATABASE_URL` en el `.env`.

## Comprobaciones (una por captura)

| # | Comprobación | Comando |
|---|---|---|
| 1 | Ranking de memoria y de pgvector, uno junto al otro | `npm run comparar` |
| 2 | Recuento de filas tras indexar dos veces | `npm run indexar && npm run indexar` |
| 3 | Antes y después de añadir el documento | `npm run documento-nuevo` |
| 4 | Pregunta de las dos versiones, sin filtro y con él | `npm run versiones` |
| 5 | Diagnóstico | `npm run diagnostico` |

`npm run indexar -- --nuevo` indexa el corpus junto con `documento-nuevo.json`.

## Estructura

```
laboratorio-pgvector/
├── compose.yaml              Postgres 17 con pgvector, en el puerto 5433
├── esquema.sql               extensión vector, tabla chunks e índice HNSW
├── .env.example              variables de entorno necesarias
├── corpus/
│   ├── documentos.json       12 documentos de bet4bet
│   └── documento-nuevo.json  doc-14, el que se añade durante el laboratorio
├── src/                      la librería: el RAG y los buscadores
│   ├── types.ts              Documento, SearchResult y el contrato Search
│   ├── config.ts             carga el .env y crea el cliente de OpenAI
│   ├── corpus.ts             lee los JSON del corpus
│   ├── embeddings.ts         embed / embedMany y la similitud coseno a mano
│   ├── rag.ts                answerQuestion(search, pregunta, k)
│   ├── format.ts             imprime rankings en la terminal
│   └── search/
│       ├── memory.ts         createMemorySearch()
│       ├── pg.ts             createPgSearch(url) y createPgSearchSince(url, fecha)
│       └── index.ts          createSearch(): elige el almacén
└── scripts/                  los programas que se ejecutan con npm run
    ├── indexar.ts
    ├── preguntar.ts
    ├── comparar.ts
    ├── documento-nuevo.ts
    ├── versiones.ts
    └── diagnostico.ts
```

## Decisiones del corpus

- **Dos versiones de la misma política:** `doc-06` (bono de bienvenida, 2025-10-01) y `doc-13` (bono de bienvenida 2026, 2026-02-01), con importes y requisitos de apuesta distintos.
- **Vocabulario formal frente a pregunta coloquial:** `doc-05`, "Normativa de reintegro de importes en operaciones anuladas", responde a "¿me devolvéis el dinero si suspenden el partido?".
- **Documento nuevo:** `doc-14`, "Programa Invita a un amigo".

## Notas

- Los embeddings se piden con `encoding_format: "float"`. El modelo `embed` devuelve vectores de **1024** dimensiones, y por eso la columna es `VECTOR(1024)`.
- Los vectores viajan a Postgres como texto (`JSON.stringify`) y se convierten con `$1::vector`.
- `<=>` es la distancia coseno, así que la similitud se calcula como `1 - distancia`.
- Las similitudes de memoria y de pgvector pueden diferir en la cuarta cifra decimal, porque el servicio de embeddings no es del todo determinista. El orden del ranking es el mismo.
