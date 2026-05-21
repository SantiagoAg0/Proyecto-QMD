/**
 * Container de Inyección de Dependencias.
 * SOLID: DIP - los controladores resuelven servicios desde aquí.
 */
import {
  PaqueteRepository,
  RutaRepository,
  EntregaRepository,
  RemitenteRepository,
  InMemoryUnitOfWork,
} from "./repository/repositories";
import { EntregaService } from "./services/entrega.service";
import { PaqueteService } from "./services/paquete.service";

const paqueteRepo = new PaqueteRepository();
const rutaRepo = new RutaRepository();
const entregaRepo = new EntregaRepository();
const remitenteRepo = new RemitenteRepository();
const uow = new InMemoryUnitOfWork();

export const container = {
  paqueteRepo,
  rutaRepo,
  entregaRepo,
  remitenteRepo,
  paqueteService: new PaqueteService(paqueteRepo),
  entregaService: new EntregaService(paqueteRepo, rutaRepo, entregaRepo, uow),
};
