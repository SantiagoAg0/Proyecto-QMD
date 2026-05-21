/**
 * Capa de Dominio - Tipos y Enumerados
 * Trazabilidad: Entidades Core del dominio "Logística de Envíos".
 * SOLID: SRP - este archivo solo define el modelo de dominio.
 */

export enum EstadoPaquete {
  PENDIENTE = "PENDIENTE",
  EN_RUTA = "EN_RUTA",
  ENTREGADO = "ENTREGADO",
  DEVUELTO = "DEVUELTO",
}

export enum EstadoRuta {
  PROGRAMADA = "PROGRAMADA",
  EN_PROGRESO = "EN_PROGRESO",
  FINALIZADA = "FINALIZADA",
}

export enum EstadoEntrega {
  EXITOSA = "EXITOSA",
  FALLIDA_AUSENTE = "FALLIDA_AUSENTE",
  FALLIDA_DIRECCION = "FALLIDA_DIRECCION",
}

export enum EstadoRecoleccion {
  SOLICITADA = "SOLICITADA",
  ASIGNADA = "ASIGNADA",
  COMPLETADA = "COMPLETADA",
  CANCELADA = "CANCELADA",
}

export interface Remitente {
  id: string;
  nombre: string;
  documento: string;
  telefono: string;
  direccion: string;
  email: string;
}

export interface Recoleccion {
  id: string;
  codigoRecoleccion: string;
  fechaHoraSolicitada: string;
  fechaHoraEjecutada: string | null;
  direccionRecoleccion: string;
  estadoRecoleccion: EstadoRecoleccion;
}

export interface Paquete {
  id: string;
  codigoSeguimiento: string;
  descripcion: string;
  peso: number;
  estadoPaquete: EstadoPaquete;
  intentosEntrega: number;
  rutaId: string | null;
}

export interface Ruta {
  id: string;
  codigoRuta: string;
  vehiculoAsignado: string;
  fechaProgramada: string;
  estadoRuta: EstadoRuta;
}

export interface Entrega {
  id: string;
  paqueteId: string;
  fechaHoraEntrega: string;
  nombreReceptor: string;
  documentoReceptor: string;
  firmaDigital: string | null;
  coordenadasGPS: string;
  estadoEntrega: EstadoEntrega;
}
