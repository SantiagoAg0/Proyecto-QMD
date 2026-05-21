/**
 * PANTALLA 2 - CRUD de Paquetes (Vista Web Admin)
 * Trazabilidad: RF-02 → CU-02 → GET/POST/PUT/DELETE /api/paquetes
 *
 * Comparte estado global con /entrega y /tests vía TanStack Query.
 * Cada mutación invalida ['paquetes'] y ['rutas-activas'] para que la vista
 * de entrega se sincronice reactivamente con los nuevos paquetes y
 * asignaciones de ruta.
 */
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  listarPaquetesFn,
  crearPaqueteFn,
  editarPaqueteFn,
  eliminarPaqueteFn,
  obtenerRutasActivasFn,
} from "@/lib/logistica.functions";
import { EstadoPaquete, type Paquete, type Ruta } from "@/backend/domain/types";

export const Route = createFileRoute("/paquetes")({
  component: PaquetesPage,
});

const PAGE_SIZE = 4;

function PaquetesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<null | { mode: "create" | "edit"; paquete?: Paquete }>(null);
  const [confirmar, setConfirmar] = useState<Paquete | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["paquetes", { q, page }],
    queryFn: async () => {
      const res = await listarPaquetesFn({
        data: { q, page, pageSize: PAGE_SIZE },
      });
      if (!res.ok) throw new Error(res.error.message);
      return res.data;
    },
  });

  const { data: rutasData } = useQuery({
    queryKey: ["rutas-activas"],
    queryFn: async () => {
      const res = await obtenerRutasActivasFn();
      if (!res.ok) throw new Error(res.error.message);
      return res.data;
    },
  });
  const rutas: Ruta[] = useMemo(
    () => (rutasData ?? []).map((r) => r.ruta),
    [rutasData],
  );

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  function invalidar() {
    qc.invalidateQueries({ queryKey: ["paquetes"] });
    qc.invalidateQueries({ queryKey: ["rutas-activas"] });
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const range = useMemo(() => {
    if (total === 0) return "0 paquetes";
    const start = (page - 1) * PAGE_SIZE + 1;
    const end = Math.min(page * PAGE_SIZE, total);
    return `Mostrando ${start}–${end} de ${total} paquetes`;
  }, [page, total]);

  async function handleSubmitModal(d: {
    codigoSeguimiento: string;
    descripcion: string;
    peso: number;
    rutaId: string | null;
  }) {
    if (!modal) return;
    if (modal.mode === "create") {
      const res = await crearPaqueteFn({
        data: {
          codigoSeguimiento: d.codigoSeguimiento,
          descripcion: d.descripcion,
          peso: d.peso,
        },
      });
      if (!res.ok) return toast.error(res.error.message);
      // Si en creación se eligió ruta, asignarla en un segundo paso (edit).
      if (d.rutaId) {
        await editarPaqueteFn({ data: { id: res.data.id, rutaId: d.rutaId } });
      }
      toast.success("Paquete creado");
      setModal(null);
      invalidar();
    } else {
      const res = await editarPaqueteFn({
        data: {
          id: modal.paquete!.id,
          codigoSeguimiento: d.codigoSeguimiento,
          descripcion: d.descripcion,
          peso: d.peso,
          rutaId: d.rutaId,
        },
      });
      if (res.ok) {
        toast.success("Paquete actualizado");
        setModal(null);
        invalidar();
      } else toast.error(res.error.message);
    }
  }

  async function eliminar(p: Paquete) {
    const res = await eliminarPaqueteFn({ data: { id: p.id } });
    setConfirmar(null);
    if (res.ok) {
      toast.success(`Paquete ${p.codigoSeguimiento} eliminado`);
      invalidar();
    } else toast.error(res.error.message);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Gestión de paquetes</h1>
          <p className="text-sm text-muted-foreground">CRUD administrativo · RF-02</p>
        </div>
        <button
          onClick={() => setModal({ mode: "create" })}
          className="rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-semibold shadow hover:bg-primary/90"
        >
          + Crear nuevo paquete
        </button>
      </div>

      <div className="rounded-xl border border-border bg-card shadow-sm">
        <div className="p-4 border-b border-border">
          <input
            placeholder="Buscar por código (ej: PKG-1001)"
            value={q}
            onChange={(e) => {
              setPage(1);
              setQ(e.target.value);
            }}
            className="w-full md:w-80 rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-muted-foreground">
              <tr className="text-left">
                <Th>Código</Th>
                <Th>Descripción</Th>
                <Th>Peso (kg)</Th>
                <Th>Ruta</Th>
                <Th>Intentos</Th>
                <Th>Estado</Th>
                <Th className="text-right pr-4">Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-muted-foreground">
                    Cargando…
                  </td>
                </tr>
              )}
              {!isLoading && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-muted-foreground">
                    Sin resultados
                  </td>
                </tr>
              )}
              {!isLoading &&
                items.map((p) => (
                  <tr key={p.id} className="border-t border-border hover:bg-secondary/30">
                    <Td className="font-mono font-medium">{p.codigoSeguimiento}</Td>
                    <Td>{p.descripcion}</Td>
                    <Td>{p.peso.toFixed(1)}</Td>
                    <Td>
                      <span className="text-xs font-mono text-muted-foreground">
                        {rutas.find((r) => r.id === p.rutaId)?.codigoRuta ?? "—"}
                      </span>
                    </Td>
                    <Td>{p.intentosEntrega}</Td>
                    <Td>
                      <EstadoBadge estado={p.estadoPaquete} />
                    </Td>
                    <Td className="text-right pr-4">
                      <div className="inline-flex gap-1">
                        <IconBtn title="Editar" onClick={() => setModal({ mode: "edit", paquete: p })}>
                          <PencilIcon />
                        </IconBtn>
                        <IconBtn title="Eliminar" danger onClick={() => setConfirmar(p)}>
                          <TrashIcon />
                        </IconBtn>
                      </div>
                    </Td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between p-4 border-t border-border text-sm">
          <span className="text-muted-foreground">{range}</span>
          <div className="flex gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-md border border-input text-sm hover:bg-secondary disabled:opacity-50"
            >
              Anterior
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-md border border-input text-sm hover:bg-secondary disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {modal && (
        <ModalPaquete
          mode={modal.mode}
          paquete={modal.paquete}
          rutas={rutas}
          onCancel={() => setModal(null)}
          onSubmit={handleSubmitModal}
        />
      )}

      {confirmar && (
        <Confirm
          mensaje={`¿Eliminar el paquete ${confirmar.codigoSeguimiento}?`}
          onCancel={() => setConfirmar(null)}
          onAccept={() => eliminar(confirmar)}
        />
      )}
    </div>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-4 py-3 font-medium text-xs uppercase tracking-wider ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 ${className}`}>{children}</td>;
}

function EstadoBadge({ estado }: { estado: EstadoPaquete }) {
  const map: Record<EstadoPaquete, string> = {
    [EstadoPaquete.PENDIENTE]: "bg-warning/15 text-warning-foreground border-warning/30",
    [EstadoPaquete.EN_RUTA]: "bg-primary/10 text-primary border-primary/20",
    [EstadoPaquete.ENTREGADO]: "bg-success/15 text-success border-success/30",
    [EstadoPaquete.DEVUELTO]: "bg-destructive/10 text-destructive border-destructive/30",
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${map[estado]}`}>
      ● {estado}
    </span>
  );
}

function IconBtn({
  children,
  onClick,
  title,
  danger = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  danger?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`size-8 grid place-items-center rounded-md border border-input hover:bg-secondary ${
        danger ? "text-destructive hover:bg-destructive/10" : "text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function PencilIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4z" />
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  );
}

function ModalPaquete({
  mode,
  paquete,
  rutas,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  paquete?: Paquete;
  rutas: Ruta[];
  onCancel: () => void;
  onSubmit: (d: {
    codigoSeguimiento: string;
    descripcion: string;
    peso: number;
    rutaId: string | null;
  }) => void;
}) {
  const [codigo, setCodigo] = useState(paquete?.codigoSeguimiento ?? "");
  const [desc, setDesc] = useState(paquete?.descripcion ?? "");
  const [peso, setPeso] = useState<string>(paquete ? String(paquete.peso) : "");
  const [rutaId, setRutaId] = useState<string>(paquete?.rutaId ?? "");
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const pesoNum = Number(peso);
    if (!codigo.trim() || !desc.trim()) {
      setError("Código y descripción son obligatorios");
      return;
    }
    if (!(pesoNum > 0)) {
      setError("El peso debe ser mayor a 0");
      return;
    }
    setError("");
    onSubmit({
      codigoSeguimiento: codigo.trim(),
      descripcion: desc.trim(),
      peso: pesoNum,
      rutaId: rutaId || null,
    });
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 backdrop-blur-sm p-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-card border border-border shadow-xl">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-lg font-semibold">
            {mode === "create" ? "Nuevo paquete" : `Editar ${paquete?.codigoSeguimiento}`}
          </h2>
        </div>
        <div className="p-5 space-y-4">
          <Input label="Código de seguimiento" value={codigo} onChange={setCodigo} placeholder="PKG-0000" />
          <Input label="Descripción" value={desc} onChange={setDesc} placeholder="Ej: Caja accesorios" />
          <Input label="Peso (kg)" value={peso} onChange={setPeso} type="number" placeholder="0.0" />

          <div>
            <label className="text-xs font-medium text-muted-foreground">
              Asignar a ruta
            </label>
            <select
              value={rutaId}
              onChange={(e) => setRutaId(e.target.value)}
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">— Sin asignar (PENDIENTE) —</option>
              {rutas.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.codigoRuta} · {r.vehiculoAsignado} · {r.estadoRuta}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground mt-1">
              Asignar una ruta a un paquete PENDIENTE lo pone EN_RUTA
              automáticamente.
            </p>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
        <div className="p-4 border-t border-border flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="px-4 py-2 text-sm rounded-md border border-input hover:bg-secondary">
            Cancelar
          </button>
          <button type="submit" className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground font-semibold hover:bg-primary/90">
            {mode === "create" ? "Crear" : "Guardar"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <input
        type={type}
        step="any"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  );
}

function Confirm({
  mensaje,
  onCancel,
  onAccept,
}: {
  mensaje: string;
  onCancel: () => void;
  onAccept: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card border border-border shadow-xl p-5">
        <h3 className="font-semibold">Confirmar acción</h3>
        <p className="text-sm text-muted-foreground mt-1">{mensaje}</p>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onCancel} className="px-3 py-2 text-sm rounded-md border border-input hover:bg-secondary">
            Cancelar
          </button>
          <button
            onClick={onAccept}
            className="px-3 py-2 text-sm rounded-md bg-destructive text-destructive-foreground font-semibold hover:bg-destructive/90"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}
