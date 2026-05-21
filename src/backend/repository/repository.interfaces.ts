/**
 * SOLID: ISP + DIP - Abstracciones para inyección de dependencias.
 * Las capas superiores dependen de estas interfaces, no de la implementación.
 */
import type { Paquete, Ruta, Entrega, Remitente } from "../domain/types";

export interface IPaqueteRepository {
  findAll(): Paquete[];
  findById(id: string): Paquete | undefined;
  findByCodigo(codigo: string): Paquete | undefined;
  create(p: Omit<Paquete, "id">): Paquete;
  update(id: string, patch: Partial<Paquete>): Paquete | undefined;
  delete(id: string): boolean;
}

export interface IRutaRepository {
  findById(id: string): Ruta | undefined;
  findAll(): Ruta[];
}

export interface IEntregaRepository {
  create(e: Omit<Entrega, "id">): Entrega;
  findAll(): Entrega[];
}

export interface IRemitenteRepository {
  findAll(): Remitente[];
}

export interface IUnitOfWork {
  run<T>(fn: () => T): T;
}
