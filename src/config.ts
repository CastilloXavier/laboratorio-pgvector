// Carga el .env y crea el cliente de OpenAI. Todo lo configurable sale de aquí.
import "dotenv/config";
import OpenAI from "openai";

export const config = {
  modelo: process.env.MODELO ?? "fast",
  modeloEmbedding: process.env.MODELO_EMBEDDING ?? "embed",
  databaseUrl: process.env.DATABASE_URL, // si no está, se usa el buscador en memoria
};

// OpenAI lee OPENAI_API_KEY y OPENAI_BASE_URL del entorno automáticamente.
export const openai = new OpenAI();
