/**
 * Servicio de Paquetes - CRUD + validaciones.
 * Trazabilidad: RF-02 → CU-02 → GET/POST/PUT/DELETE /api/paquetes
 */
import { EstadoPaquete, type Paquete } from "../domain/types";
import type { IPaqueteRepository } from "../repository/repository.interfaces";
import { DomainError, NotFoundError } from "./errors";

export interface CrearPaqueteDTO {
  codigoSeguimiento: string;
  descripcion: string;
  peso: number;
}
export interface EditarPaqueteDTO {
  codigoSeguimiento?: string;
  descripcion?: string;
  peso?: number;
  estadoPaquete?: EstadoPaquete;
  rutaId?: string | null;
}

export class PaqueteService {
  constructor(private readonly repo: IPaqueteRepository) {}

  listar(query?: string, page = 1, pageSize = 4) {
    const all = this.repo.findAll();
    const filtered = query
      ? all.filter((p) =>
          p.codigoSeguimiento.toLowerCase().includes(query.toLowerCase()),
        )
      : all;
    const total = filtered.length;
    const start = (page - 1) * pageSize;
    return {
      items: filtered.slice(start, start + pageSize),
      total,
      page,
      pageSize,
    };
  }

  crear(dto: CrearPaqueteDTO): Paquete {
    const codigo = dto.codigoSeguimiento?.trim();
    const desc = dto.descripcion?.trim();
    if (!codigo) throw new DomainError("Código obligatorio", 422);
    if (!desc) throw new DomainError("Descripción obligatoria", 422);
    if (!(dto.peso > 0)) throw new DomainError("Peso debe ser mayor a 0", 422);
    if (this.repo.findByCodigo(codigo)) {
      throw new DomainError("Código de seguimiento ya existe", 422);
    }
    return this.repo.create({
      codigoSeguimiento: codigo,
      descripcion: desc,
      peso: dto.peso,
      estadoPaquete: EstadoPaquete.PENDIENTE,
      intentosEntrega: 0,
      rutaId: null,
    });
  }

  editar(id: string, dto: EditarPaqueteDTO): Paquete {
    const p = this.repo.findById(id);
    if (!p) throw new NotFoundError("Paquete no encontrado");
    if (dto.peso !== undefined && !(dto.peso > 0)) {
      throw new DomainError("Peso debe ser mayor a 0", 422);
    }
    if (dto.codigoSeguimiento !== undefined) {
      const c = dto.codigoSeguimiento.trim();
      if (!c) throw new DomainError("Código obligatorio", 422);
      const other = this.repo.findByCodigo(c);
      if (other && other.id !== id) {
        throw new DomainError("Código ya existe", 422);
      }
    }
    // Acoplamiento ruta ↔ estado:
    // Asignar ruta a un paquete PENDIENTE lo pone EN_RUTA.
    // Desasignar la ruta de un paquete EN_RUTA lo regresa a PENDIENTE.
    const patch: EditarPaqueteDTO = { ...dto };
    if (dto.rutaId !== undefined) {
      if (dto.rutaId && p.estadoPaquete === EstadoPaquete.PENDIENTE) {
        patch.estadoPaquete = EstadoPaquete.EN_RUTA;
      } else if (!dto.rutaId && p.estadoPaquete === EstadoPaquete.EN_RUTA) {
        patch.estadoPaquete = EstadoPaquete.PENDIENTE;
      }
    }
    return this.repo.update(id, patch)!;
  }

  eliminar(id: string) {
    const ok = this.repo.delete(id);
    if (!ok) throw new NotFoundError("Paquete no encontrado");
    return { deleted: true };
  }
}
