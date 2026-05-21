/**
 * PANTALLA 1 - Registrar Entrega y Firma (Vista Móvil)
 * Trazabilidad: RF-01 → CU-01 → POST /api/entrega/registrar (registrarEntregaFn)
 *
 * Estado global: comparte caché con /paquetes y /tests vía TanStack Query
 * (key ['rutas-activas']). Cualquier mutación invalida la caché y todas las
 * vistas se sincronizan reactivamente sin recargar la página.
 */
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  obtenerRutasActivasFn,
  registrarEntregaFn,
} from "@/lib/logistica.functions";
import { EstadoEntrega, EstadoRuta, EstadoPaquete } from "@/backend/domain/types";
import { SignaturePad } from "@/components/SignaturePad";

export const Route = createFileRoute("/")({
  component: EntregaPage,
});

type Errores = Partial<
  Record<"nombreReceptor" | "documentoReceptor" | "firmaDigital" | "global", string>
>;

function EntregaPage() {
  const qc = useQueryClient();
  const { data: rutas } = useQuery({
    queryKey: ["rutas-activas"],
    queryFn: async () => {
      const res = await obtenerRutasActivasFn();
      if (!res.ok) throw new Error(res.error.message);
      return res.data;
    },
  });

  const [rutaId, setRutaId] = useState<string>("");
  const [paqueteId, setPaqueteId] = useState<string>("");
  const [nombre, setNombre] = useState("");
  const [doc, setDoc] = useState("");
  const [firma, setFirma] = useState<string | null>(null);
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);

  // Default: primera ruta EN_PROGRESO o la primera disponible.
  useEffect(() => {
    if (!rutas || rutaId) return;
    const enProgreso = rutas.find((r) => r.ruta.estadoRuta === EstadoRuta.EN_PROGRESO);
    setRutaId((enProgreso ?? rutas[0])?.ruta.id ?? "");
  }, [rutas, rutaId]);

  const rutaSel = useMemo(
    () => rutas?.find((r) => r.ruta.id === rutaId) ?? null,
    [rutas, rutaId],
  );

  const rutaEnProgreso = rutaSel?.ruta.estadoRuta === EstadoRuta.EN_PROGRESO;

  // RN-01 + filtro reactivo: sólo paquetes EN_RUTA de la ruta seleccionada.
  const paquetesEntregables = useMemo(
    () =>
      rutaSel
        ? rutaSel.paquetes.filter((p) => p.estadoPaquete === EstadoPaquete.EN_RUTA)
        : [],
    [rutaSel],
  );

  const paquete =
    paquetesEntregables.find((p) => p.id === paqueteId) ?? paquetesEntregables[0];

  // Resetear paqueteId cuando cambia la ruta o se vacía la lista.
  useEffect(() => {
    if (paquetesEntregables.length === 0) {
      if (paqueteId) setPaqueteId("");
      return;
    }
    if (!paquetesEntregables.find((p) => p.id === paqueteId)) {
      setPaqueteId(paquetesEntregables[0].id);
    }
  }, [paquetesEntregables, paqueteId]);

  function resetForm() {
    setNombre("");
    setDoc("");
    setFirma(null);
    setErrores({});
  }

  async function enviar(estado: EstadoEntrega) {
    if (!paquete) return;

    // RN-04 (validación cliente, antes de cualquier llamada al backend).
    if (!rutaEnProgreso) {
      setErrores({
        global:
          "RN-04: No se pueden procesar entregas en una ruta que no esté EN_PROGRESO",
      });
      return;
    }

    // RN-03 (validación cliente para evitar viaje al backend con firma vacía).
    if (estado === EstadoEntrega.EXITOSA && (!firma || firma.trim().length < 10)) {
      setErrores({
        firmaDigital:
          "RN-03: La firma digital es obligatoria para cerrar la entrega exitosa",
      });
      resetForm();
      // resetForm limpia errores, lo volvemos a poner.
      setErrores({
        firmaDigital:
          "RN-03: La firma digital es obligatoria para cerrar la entrega exitosa",
      });
      return;
    }

    setEnviando(true);
    setErrores({});
    const res = await registrarEntregaFn({
      data: {
        paqueteId: paquete.id,
        nombreReceptor: nombre,
        documentoReceptor: doc,
        firmaDigital: firma,
        coordenadasGPS: "4.7110,-74.0721",
        estadoEntrega: estado,
      },
    });
    setEnviando(false);
    if (res.ok) {
      toast.success(
        estado === EstadoEntrega.EXITOSA
          ? "Entrega registrada exitosamente"
          : `Entrega fallida registrada (paquete: ${res.data.paquete.estadoPaquete})`,
      );
      resetForm();
      qc.invalidateQueries({ queryKey: ["rutas-activas"] });
      qc.invalidateQueries({ queryKey: ["paquetes"] });
    } else {
      const m = res.error.message;
      const code = res.error.code;
      const next: Errores = {};
      if (code === "RN_03") next.firmaDigital = m;
      else if (code === "RN_02_NOMBRE") next.nombreReceptor = m;
      else if (code === "RN_02_DOC") next.documentoReceptor = m;
      else next.global = m;
      setErrores(next);
      toast.error(m);
    }
  }

  const headerBg = rutaEnProgreso
    ? "from-primary to-primary/80"
    : "from-muted-foreground/80 to-muted-foreground/60";

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        <div
          className={`px-5 py-4 bg-gradient-to-br ${headerBg} text-primary-foreground`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs uppercase tracking-widest opacity-80">
              Ruta activa
            </div>
            {rutaSel && (
              <span className="text-[10px] px-2 py-1 rounded-full bg-white/15 backdrop-blur">
                {rutaSel.ruta.estadoRuta}
              </span>
            )}
          </div>
          <div className="mt-2">
            <select
              value={rutaId}
              onChange={(e) => setRutaId(e.target.value)}
              className="w-full rounded-md bg-white/15 backdrop-blur text-primary-foreground px-3 py-2 text-sm font-semibold border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/40 [&>option]:text-foreground"
            >
              {!rutas?.length && <option>Cargando…</option>}
              {rutas?.map((r) => (
                <option key={r.ruta.id} value={r.ruta.id}>
                  {r.ruta.codigoRuta} · {r.ruta.vehiculoAsignado} ·{" "}
                  {r.ruta.estadoRuta}
                </option>
              ))}
            </select>
            <div className="mt-1 text-xs opacity-80">
              {rutaSel?.paquetes.length ?? 0} paquetes asignados ·{" "}
              {paquetesEntregables.length} EN_RUTA
            </div>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {!rutaEnProgreso && rutaSel && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              RN-04: No se pueden procesar entregas en una ruta que no esté
              EN_PROGRESO
            </div>
          )}

          {/* Selector de paquete (filtrado: ruta seleccionada + EN_RUTA) */}
          <div>
            <label className="text-xs font-medium text-muted-foreground">
              Código de seguimiento
            </label>
            <select
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              value={paquete?.id ?? ""}
              onChange={(e) => setPaqueteId(e.target.value)}
              disabled={!paquetesEntregables.length || !rutaEnProgreso}
            >
              {paquetesEntregables.length === 0 && (
                <option>— No hay paquetes EN_RUTA en esta ruta —</option>
              )}
              {paquetesEntregables.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.codigoSeguimiento} · intentos {p.intentosEntrega}
                </option>
              ))}
            </select>
            {paquete && (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Estado actual</span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                  ● {paquete.estadoPaquete}
                </span>
              </div>
            )}
          </div>

          {/* Datos del receptor (sólo visibles con paquete seleccionado) */}
          {paquete && (
            <>
              <Field
                label="Nombre completo del receptor"
                value={nombre}
                onChange={setNombre}
                error={errores.nombreReceptor}
                placeholder="Ej: Laura Martínez"
              />
              <Field
                label="Documento de identidad"
                value={doc}
                onChange={setDoc}
                error={errores.documentoReceptor}
                placeholder="Ej: 1023456789"
              />

              {/* Firma */}
              <div>
                <label className="text-xs font-medium text-muted-foreground">
                  Evidencia de firma
                </label>
                <div className="mt-1">
                  <SignaturePad value={firma} onChange={setFirma} />
                </div>
                {errores.firmaDigital && (
                  <p className="mt-1 text-xs font-medium text-destructive">
                    {errores.firmaDigital}
                  </p>
                )}
              </div>
            </>
          )}

          {errores.global && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errores.global}
            </div>
          )}

          {/* Botones */}
          <div className="flex flex-col gap-2 pt-1">
            <button
              disabled={enviando || !paquete || !rutaEnProgreso}
              onClick={() => enviar(EstadoEntrega.EXITOSA)}
              className="w-full rounded-lg bg-primary text-primary-foreground py-3 text-sm font-semibold shadow hover:bg-primary/90 disabled:opacity-50 transition"
            >
              {enviando ? "Procesando…" : "Confirmar entrega exitosa"}
            </button>
            <button
              disabled={enviando || !paquete || !rutaEnProgreso}
              onClick={() => enviar(EstadoEntrega.FALLIDA_AUSENTE)}
              className="w-full rounded-lg border border-border bg-secondary text-secondary-foreground py-3 text-sm font-semibold hover:bg-secondary/80 disabled:opacity-50 transition"
            >
              Reportar entrega fallida
            </button>
          </div>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Backend: <code>registrarEntregaFn</code> · Reglas RN-01 a RN-05
      </p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring ${
          error ? "border-destructive" : "border-input"
        }`}
      />
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
