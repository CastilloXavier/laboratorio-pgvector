// Lectura del corpus desde disco.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Documento } from "./types.ts";

const raiz = fileURLToPath(new URL("..", import.meta.url));

export const RUTA_CORPUS = `${raiz}corpus/documentos.json`;
export const RUTA_DOCUMENTO_NUEVO = `${raiz}corpus/documento-nuevo.json`;

/** Lee un JSON con un documento o una lista de documentos y devuelve siempre una lista. */
export function loadDocuments(ruta: string = RUTA_CORPUS): Documento[] {
  const datos = JSON.parse(readFileSync(ruta, "utf8"));
  return Array.isArray(datos) ? datos : [datos];
}
