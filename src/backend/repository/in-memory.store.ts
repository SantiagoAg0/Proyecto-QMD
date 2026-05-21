/**
 * Almacén singleton en memoria + Seeding inicial.
 * SOLID: SRP - este módulo solo gestiona el estado persistido.
 */
import {
  EstadoPaquete,
  EstadoRuta,
  type Paquete,
  type Ruta,
  type Entrega,
  type Remitente,
} from "../domain/types";

interface Store {
  remitentes: Remitente[];
  rutas: Ruta[];
  paquetes: Paquete[];
  entregas: Entrega[];
  seeded: boolean;
}

const store: Store = {
  remitentes: [],
  rutas: [],
  paquetes: [],
  entregas: [],
  seeded: false,
};

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function seed() {
  if (store.seeded) return;
  store.remitentes = [
    {
      id: uid("rem"),
      nombre: "Comercial Andes S.A.",
      documento: "900123456",
      telefono: "+57 3001112233",
      direccion: "Cra 7 # 45-30, Bogotá",
      email: "ops@andes.co",
    },
    {
      id: uid("rem"),
      nombre: "Distribuidora Pacífico",
      documento: "901234567",
      telefono: "+57 3019998877",
      direccion: "Av. 6N # 23-12, Cali",
      email: "envios@pacifico.co",
    },
  ];

  const rutaEnProgreso: Ruta = {
    id: uid("ruta"),
    codigoRuta: "RT-001",
    vehiculoAsignado: "Furgón ABC-123",
    fechaProgramada: new Date().toISOString(),
    estadoRuta: EstadoRuta.EN_PROGRESO,
  };
  const rutaProgramada: Ruta = {
    id: uid("ruta"),
    codigoRuta: "RT-002",
    vehiculoAsignado: "Van XYZ-789",
    fechaProgramada: new Date(Date.now() + 86400000).toISOString(),
    estadoRuta: EstadoRuta.PROGRAMADA,
  };
  store.rutas = [rutaEnProgreso, rutaProgramada];

  // 10+ paquetes distribuidos
  store.paquetes = [
    // Listos para éxito (EN_RUTA, intentos 0-1, ruta EN_PROGRESO)
    pkg("PKG-1001", "Laptop 14\" Dell", 2.3, EstadoPaquete.EN_RUTA, 0, rutaEnProgreso.id),
    pkg("PKG-1002", "Caja libros (10u)", 6.1, EstadoPaquete.EN_RUTA, 1, rutaEnProgreso.id),
    pkg("PKG-1003", "Monitor 24\"", 4.5, EstadoPaquete.EN_RUTA, 0, rutaEnProgreso.id),
    // 2 intentos → siguiente fallo = DEVUELTO
    pkg("PKG-1004", "Auriculares Bluetooth", 0.4, EstadoPaquete.EN_RUTA, 2, rutaEnProgreso.id),
    pkg("PKG-1005", "Cafetera express", 5.0, EstadoPaquete.EN_RUTA, 2, rutaEnProgreso.id),
    // En ruta PROGRAMADA → debe fallar RN-04
    pkg("PKG-2001", "Tablet 10\"", 0.7, EstadoPaquete.EN_RUTA, 0, rutaProgramada.id),
    pkg("PKG-2002", "Set herramientas", 8.2, EstadoPaquete.EN_RUTA, 1, rutaProgramada.id),
    // PENDIENTE → debe fallar RN-01
    pkg("PKG-3001", "Smartphone Pixel", 0.3, EstadoPaquete.PENDIENTE, 0, null),
    pkg("PKG-3002", "Cargador USB-C", 0.2, EstadoPaquete.PENDIENTE, 0, null),
    // Otros estados
    pkg("PKG-4001", "Silla ergonómica", 12.0, EstadoPaquete.ENTREGADO, 1, rutaEnProgreso.id),
    pkg("PKG-4002", "Bicicleta plegable", 14.5, EstadoPaquete.DEVUELTO, 3, null),
  ];
  store.seeded = true;
}

function pkg(
  codigo: string,
  desc: string,
  peso: number,
  estado: EstadoPaquete,
  intentos: number,
  rutaId: string | null,
): Paquete {
  return {
    id: uid("pq"),
    codigoSeguimiento: codigo,
    descripcion: desc,
    peso,
    estadoPaquete: estado,
    intentosEntrega: intentos,
    rutaId,
  };
}

export function getStore(): Store {
  seed();
  return store;
}

export function nextId(prefix: string) {
  return uid(prefix);
}
