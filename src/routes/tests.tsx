/**
 * Panel de ejecución de pruebas TDD (Given/When/Then).
 * Ejecuta los tests definidos en ejecutarTestsFn (capa de servicio).
 */
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ejecutarTestsFn, type TestResult } from "@/lib/logistica.functions";

export const Route = createFileRoute("/tests")({
  component: TestsPage,
});

function TestsPage() {
  const qc = useQueryClient();
  const [resultados, setResultados] = useState<TestResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function run() {
    setLoading(true);
    setErr("");
    const res = await ejecutarTestsFn();
    setLoading(false);
    if (res.ok) setResultados(res.data);
    else setErr(res.error.message);
    // Los tests mutan estado real (intentos, DEVUELTO); sincronizamos
    // las vistas /entrega y /paquetes invalidando la caché compartida.
    qc.invalidateQueries({ queryKey: ["rutas-activas"] });
    qc.invalidateQueries({ queryKey: ["paquetes"] });
  }

  const passed = resultados?.filter((r) => r.passed).length ?? 0;
  const total = resultados?.length ?? 0;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Suite de pruebas (TDD)</h1>
        <p className="text-sm text-muted-foreground">
          Cubren reglas RN-03 (firma obligatoria) y RN-05 (exceso de intentos).
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={run}
          disabled={loading}
          className="rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold shadow hover:bg-primary/90 disabled:opacity-50"
        >
          {loading ? "Ejecutando…" : "Ejecutar tests"}
        </button>
        {resultados && (
          <span
            className={`text-sm font-semibold ${
              passed === total ? "text-success" : "text-destructive"
            }`}
          >
            {passed}/{total} pasaron
          </span>
        )}
      </div>

      {err && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {err}
        </div>
      )}

      <div className="space-y-3">
        {resultados?.map((r) => (
          <div
            key={r.id}
            className={`rounded-xl border bg-card p-4 shadow-sm ${
              r.passed ? "border-success/30" : "border-destructive/40"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">
                {r.id} · {r.nombre}
              </h3>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  r.passed
                    ? "bg-success/15 text-success"
                    : "bg-destructive/15 text-destructive"
                }`}
              >
                {r.passed ? "PASS" : "FAIL"}
              </span>
            </div>
            <ul className="mt-2 text-sm space-y-1 font-mono">
              <li>
                <span className="text-muted-foreground">GIVEN</span> {r.given}
              </li>
              <li>
                <span className="text-muted-foreground">WHEN</span> {r.when}
              </li>
              <li>
                <span className="text-muted-foreground">THEN</span> {r.then}
              </li>
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">→ {r.detalle}</p>
          </div>
        ))}
        {!resultados && (
          <p className="text-sm text-muted-foreground">
            Pulsa "Ejecutar tests" para correr la suite contra el backend en vivo.
          </p>
        )}
      </div>

      <details className="mt-6 rounded-xl border border-border bg-card p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Matriz de trazabilidad</summary>
        <table className="w-full mt-3 text-xs">
          <thead className="text-muted-foreground">
            <tr className="text-left">
              <th className="py-1">RF</th>
              <th>CU</th>
              <th>Widget</th>
              <th>Endpoint</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-border">
              <td className="py-1">RF-01 Registrar Entrega</td>
              <td>CU-01</td>
              <td>Botón "Confirmar Entrega"</td>
              <td>
                <code>POST /api/entrega/registrar</code>
              </td>
            </tr>
            <tr className="border-t border-border">
              <td className="py-1">RF-02 CRUD Paquetes</td>
              <td>CU-02</td>
              <td>Modal Formulario</td>
              <td>
                <code>GET/POST/PUT/DELETE /api/paquetes</code>
              </td>
            </tr>
          </tbody>
        </table>
      </details>
    </div>
  );
}
