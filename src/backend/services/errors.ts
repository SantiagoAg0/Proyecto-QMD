/**
 * Errores semánticos del dominio. Mapean a códigos HTTP 400/422.
 */
export class DomainError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 400 | 422 = 422,
    public readonly code: string = "DOMAIN_ERROR",
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export class NotFoundError extends DomainError {
  constructor(message = "Recurso no encontrado") {
    super(message, 400, "NOT_FOUND");
  }
}
