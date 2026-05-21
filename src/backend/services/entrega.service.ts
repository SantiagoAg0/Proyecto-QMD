/**
 * Servicio de Entregas - Capa de Lógica de Negocio.
 * Trazabilidad: RF-01 (Registrar Entrega) → CU-01 → POST /api/entrega/registrar
 * SOLID: SRP + DIP (depende de interfaces, no de implementaciones).
 */
import {
  EstadoEntrega,
  EstadoPaquete,
  EstadoRuta,
  type Entrega,
  type Paquete,
} from "../domain/types";
import type {
  IEntregaRepository,
  IPaqueteRepository,
  IRutaRepository,
  IUnitOfWork,
} from "../repository/repository.interfaces";
import { DomainError, NotFoundError } from "./errors";

export interface RegistrarEntregaDTO {
  paqueteId: string;
  nombreReceptor: string;
  documentoReceptor: string;
  firmaDigital: string | null;
  coordenadasGPS: string;
  estadoEntrega: EstadoEntrega;
}

export interface RegistrarEntregaResult {
  entrega: Entrega;
  paquete: Paquete;
}

export class EntregaService {
  constructor(
    private readonly paqueteRepo: IPaqueteRepository,
    private readonly rutaRepo: IRutaRepository,
    private readonly entregaRepo: IEntregaRepository,
    private readonly uow: IUnitOfWork,
  ) {}

  registrar(dto: RegistrarEntregaDTO): RegistrarEntregaResult {
    const paquete = this.paqueteRepo.findById(dto.paqueteId);
    if (!paquete) throw new NotFoundError("Paquete no encontrado");

    // RN-01
    if (paquete.estadoPaquete !== EstadoPaquete.EN_RUTA) {
      throw new DomainError("Mercancía no disponible", 422, "RN_01");
    }
    // RN-04
    if (!paquete.rutaId) {
      throw new DomainError(
        "El paquete no tiene una ruta asignada",
        422,
        "RN_04",
      );
    }
    const ruta = this.rutaRepo.findById(paquete.rutaId);
    if (!ruta || ruta.estadoRuta !== EstadoRuta.EN_PROGRESO) {
      throw new DomainError(
        "La ruta no se encuentra EN_PROGRESO",
        422,
        "RN_04",
      );
    }
    // RN-02
    const nombre = dto.nombreReceptor?.trim() ?? "";
    const documento = dto.documentoReceptor?.trim() ?? "";
    if (!nombre) {
      throw new DomainError(
        "El nombre del receptor es obligatorio",
        422,
        "RN_02_NOMBRE",
      );
    }
    if (!documento) {
      throw new DomainError(
        "El documento del receptor es obligatorio",
        422,
        "RN_02_DOC",
      );
    }
    // RN-03
    if (
      dto.estadoEntrega === EstadoEntrega.EXITOSA &&
      (!dto.firmaDigital || dto.firmaDigital.trim().length < 10)
    ) {
      throw new DomainError(
        "La firma digital es obligatoria",
        422,
        "RN_03",
      );
    }

    // Transacción atómica: crear entrega + actualizar paquete juntos.
    return this.uow.run(() => {
      const entrega = this.entregaRepo.create({
        paqueteId: paquete.id,
        fechaHoraEntrega: new Date().toISOString(),
        nombreReceptor: nombre,
        documentoReceptor: documento,
        firmaDigital: dto.firmaDigital,
        coordenadasGPS: dto.coordenadasGPS || "0,0",
        estadoEntrega: dto.estadoEntrega,
      });

      let nuevoEstado: EstadoPaquete = paquete.estadoPaquete;
      let nuevosIntentos = paquete.intentosEntrega;

      if (dto.estadoEntrega === EstadoEntrega.EXITOSA) {
        nuevoEstado = EstadoPaquete.ENTREGADO;
      } else {
        // RN-05
        nuevosIntentos = paquete.intentosEntrega + 1;
        nuevoEstado =
          paquete.intentosEntrega >= 2
            ? EstadoPaquete.DEVUELTO
            : EstadoPaquete.PENDIENTE;
      }

      const actualizado = this.paqueteRepo.update(paquete.id, {
        estadoPaquete: nuevoEstado,
        intentosEntrega: nuevosIntentos,
      })!;

      return { entrega, paquete: actualizado };
    });
  }
}
