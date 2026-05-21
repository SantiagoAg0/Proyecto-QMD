import { DomainError } from "./services/errors";

/**
 * Adaptador: convierte DomainError en respuesta semántica (status + body)
 * para que el controlador HTTP/server-fn devuelva siempre un envelope tipado.
 */
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { message: string; code: string; statusCode: 400 | 422 | 500 } };

export function wrap<T>(fn: () => T): ApiResult<T> {
  try {
    return { ok: true, data: fn() };
  } catch (e) {
    if (e instanceof DomainError) {
      return {
        ok: false,
        error: { message: e.message, code: e.code, statusCode: e.statusCode },
      };
    }
    const msg = e instanceof Error ? e.message : "Error interno";
    return {
      ok: false,
      error: { message: msg, code: "INTERNAL", statusCode: 500 },
    };
  }
}
