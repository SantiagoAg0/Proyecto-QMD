/**
 * Implementaciones concretas de los repositorios + Unit of Work.
 * Patrón: Repository + UnitOfWork (transaccionalidad atómica).
 */
import { getStore, nextId } from "./in-memory.store";
import type {
  IPaqueteRepository,
  IRutaRepository,
  IEntregaRepository,
  IRemitenteRepository,
  IUnitOfWork,
} from "./repository.interfaces";
import type { Paquete, Ruta, Entrega, Remitente } from "../domain/types";

export class PaqueteRepository implements IPaqueteRepository {
  findAll(): Paquete[] {
    return [...getStore().paquetes];
  }
  findById(id: string) {
    return getStore().paquetes.find((p) => p.id === id);
  }
  findByCodigo(codigo: string) {
    return getStore().paquetes.find((p) => p.codigoSeguimiento === codigo);
  }
  create(p: Omit<Paquete, "id">): Paquete {
    const nuevo: Paquete = { ...p, id: nextId("pq") };
    getStore().paquetes.push(nuevo);
    return nuevo;
  }
  update(id: string, patch: Partial<Paquete>): Paquete | undefined {
    const arr = getStore().paquetes;
    const i = arr.findIndex((p) => p.id === id);
    if (i < 0) return undefined;
    arr[i] = { ...arr[i], ...patch };
    return arr[i];
  }
  delete(id: string): boolean {
    const arr = getStore().paquetes;
    const i = arr.findIndex((p) => p.id === id);
    if (i < 0) return false;
    arr.splice(i, 1);
    return true;
  }
}

export class RutaRepository implements IRutaRepository {
  findById(id: string): Ruta | undefined {
    return getStore().rutas.find((r) => r.id === id);
  }
  findAll(): Ruta[] {
    return [...getStore().rutas];
  }
}

export class EntregaRepository implements IEntregaRepository {
  create(e: Omit<Entrega, "id">): Entrega {
    const nueva: Entrega = { ...e, id: nextId("ent") };
    getStore().entregas.push(nueva);
    return nueva;
  }
  findAll(): Entrega[] {
    return [...getStore().entregas];
  }
}

export class RemitenteRepository implements IRemitenteRepository {
  findAll(): Remitente[] {
    return [...getStore().remitentes];
  }
}

/**
 * UnitOfWork in-memory:
 * Crea un snapshot del store antes de ejecutar la operación.
 * Si fn lanza, restaura el snapshot (rollback) → transaccionalidad atómica RN.
 */
export class InMemoryUnitOfWork implements IUnitOfWork {
  run<T>(fn: () => T): T {
    const s = getStore();
    const snapshot = {
      paquetes: s.paquetes.map((p) => ({ ...p })),
      entregas: s.entregas.map((e) => ({ ...e })),
    };
    try {
      return fn();
    } catch (err) {
      s.paquetes = snapshot.paquetes;
      s.entregas = snapshot.entregas;
      throw err;
    }
  }
}
