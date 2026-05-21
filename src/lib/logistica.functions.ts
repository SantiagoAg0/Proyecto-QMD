/**
 * Capa de Controladores - Server Functions (HTTP RPC).
 * Trazabilidad:
 *  - RF-01 → registrarEntregaFn → POST /api/entrega/registrar
 *  - RF-02 → listarPaquetesFn/crearPaqueteFn/editarPaqueteFn/eliminarPaqueteFn
 *           → GET/POST/PUT/DELETE /api/paquetes
 *  - Listar rutas EN_PROGRESO con sus paquetes (cabecera Pantalla 1)
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { container } from "@/backend/container";
import { wrap, type ApiResult } from "@/backend/server-fn-helper";
import {
  EstadoEntrega,
  EstadoPaquete,
  type Paquete,
  type Ruta,
} from "@/backend/domain/types";

// ---------- Paquetes ----------

export const listarPaquetesFn = createServerFn({ method: "GET" })
  .inputValidator((d: { q?: string; page?: number; pageSize?: number }) => d)
  .handler(async ({ data }) =>
    wrap(() =>
      container.paqueteService.listar(data.q, data.page ?? 1, data.pageSize ?? 4),
    ),
  );

const crearSchema = z.object({
  codigoSeguimiento: z.string().min(1).max(40),
  descripcion: z.string().min(1).max(200),
  peso: z.number().positive().max(10000),
});

export const crearPaqueteFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => crearSchema.parse(d))
  .handler(async ({ data }) => wrap(() => container.paqueteService.crear(data)));

const editarSchema = z.object({
  id: z.string().min(1),
  codigoSeguimiento: z.string().min(1).max(40).optional(),
  descripcion: z.string().min(1).max(200).optional(),
  peso: z.number().positive().max(10000).optional(),
  estadoPaquete: z.nativeEnum(EstadoPaquete).optional(),
  rutaId: z.string().nullable().optional(),
});

export const editarPaqueteFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => editarSchema.parse(d))
  .handler(async ({ data }) => {
    const { id, ...patch } = data;
    return wrap(() => container.paqueteService.editar(id, patch));
  });

export const eliminarPaqueteFn = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data }) =>
    wrap(() => container.paqueteService.eliminar(data.id)),
  );

// ---------- Entregas ----------

const entregaSchema = z.object({
  paqueteId: z.string().min(1),
  nombreReceptor: z.string().max(200),
  documentoReceptor: z.string().max(50),
  firmaDigital: z.string().nullable(),
  coordenadasGPS: z.string().max(100),
  estadoEntrega: z.nativeEnum(EstadoEntrega),
});

export const registrarEntregaFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => entregaSchema.parse(d))
  .handler(async ({ data }) =>
    wrap(() => container.entregaService.registrar(data)),
  );

// ---------- Cabecera Pantalla 1: rutas activas + paquetes EN_RUTA ----------

export interface RutaActivaDTO {
  ruta: Ruta;
  paquetes: Paquete[];
}

export const obtenerRutasActivasFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<ApiResult<RutaActivaDTO[]>> =>
    wrap(() => {
      const rutas = container.rutaRepo.findAll();
      const paquetes = container.paqueteRepo.findAll();
      return rutas.map((r) => ({
        ruta: r,
        paquetes: paquetes.filter((p) => p.rutaId === r.id),
      }));
    }),
);

// ---------- Tests (TDD given-when-then) ----------

export interface TestResult {
  id: string;
  nombre: string;
  given: string;
  when: string;
  then: string;
  passed: boolean;
  detalle: string;
}

export const ejecutarTestsFn = createServerFn({ method: "POST" }).handler(
  async (): Promise<ApiResult<TestResult[]>> =>
    wrap(() => {
      const results: TestResult[] = [];

      // Test 1: Exceso de intentos → DEVUELTO
      const candidato = container.paqueteRepo
        .findAll()
        .find(
          (p) =>
            p.estadoPaquete === EstadoPaquete.EN_RUTA && p.intentosEntrega >= 2,
        );
      if (candidato) {
        try {
          const res = container.entregaService.registrar({
            paqueteId: candidato.id,
            nombreReceptor: "Test Receptor",
            documentoReceptor: "00000000",
            firmaDigital: null,
            coordenadasGPS: "4.71,-74.07",
            estadoEntrega: EstadoEntrega.FALLIDA_AUSENTE,
          });
          results.push({
            id: "T1",
            nombre: "RN-05 Exceso de intentos",
            given: `paquete ${candidato.codigoSeguimiento} con ${candidato.intentosEntrega} intentos`,
            when: "se reporta Entrega Fallida",
            then: "estado debe ser DEVUELTO",
            passed: res.paquete.estadoPaquete === EstadoPaquete.DEVUELTO,
            detalle: `Estado resultante: ${res.paquete.estadoPaquete} (intentos=${res.paquete.intentosEntrega})`,
          });
        } catch (e) {
          results.push({
            id: "T1",
            nombre: "RN-05 Exceso de intentos",
            given: "paquete con 2 intentos",
            when: "fallar entrega",
            then: "DEVUELTO",
            passed: false,
            detalle: `Excepción inesperada: ${(e as Error).message}`,
          });
        }
      } else {
        results.push({
          id: "T1",
          nombre: "RN-05 Exceso de intentos",
          given: "paquete con 2 intentos",
          when: "fallar entrega",
          then: "DEVUELTO",
          passed: false,
          detalle: "No hay candidato disponible (ya consumido).",
        });
      }

      // Test 2: Falta de firma → bloqueo
      const enRuta = container.paqueteRepo
        .findAll()
        .find((p) => p.estadoPaquete === EstadoPaquete.EN_RUTA);
      if (enRuta) {
        let passed = false;
        let detalle = "";
        try {
          container.entregaService.registrar({
            paqueteId: enRuta.id,
            nombreReceptor: "Juan Pérez",
            documentoReceptor: "12345678",
            firmaDigital: null,
            coordenadasGPS: "4.71,-74.07",
            estadoEntrega: EstadoEntrega.EXITOSA,
          });
          detalle = "No se lanzó error (FALLA)";
        } catch (e) {
          passed = (e as Error).message.toLowerCase().includes("firma");
          detalle = (e as Error).message;
        }
        results.push({
          id: "T2",
          nombre: "RN-03 Firma obligatoria",
          given: "paquete EN_RUTA",
          when: "se confirma éxito sin firma",
          then: "backend bloquea con error de validación",
          passed,
          detalle,
        });
      }

      return results;
    }),
);
