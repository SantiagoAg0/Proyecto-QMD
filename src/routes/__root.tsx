import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página no encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">La ruta solicitada no existe.</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Algo falló</h1>
        <p className="mt-2 text-sm text-muted-foreground">Reintenta la operación.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Reintentar
          </button>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "LogiX — Logística de Envíos" },
      { name: "description", content: "MVP de gestión de entregas y paquetes." },
      { property: "og:title", content: "LogiX — Logística de Envíos" },
      { name: "twitter:title", content: "LogiX — Logística de Envíos" },
      { property: "og:description", content: "MVP de gestión de entregas y paquetes." },
      { name: "twitter:description", content: "MVP de gestión de entregas y paquetes." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/2bc673e7-3fcb-4e2c-ab02-a9e910ef8ee7/id-preview-2ce607a9--5d29bc3e-d41c-4692-b1df-31efd0766e40.lovable.app-1779381945744.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/2bc673e7-3fcb-4e2c-ab02-a9e910ef8ee7/id-preview-2ce607a9--5d29bc3e-d41c-4692-b1df-31efd0766e40.lovable.app-1779381945744.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function NavLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
      activeOptions={{ exact: true }}
      activeProps={{ className: "px-3 py-2 rounded-md text-sm bg-primary/10 text-primary font-medium" }}
    >
      {children}
    </Link>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-card/80 backdrop-blur sticky top-0 z-20">
          <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="size-9 rounded-lg bg-primary text-primary-foreground grid place-items-center font-bold shadow">
                LX
              </div>
              <div className="leading-tight">
                <div className="font-semibold tracking-tight">LogiX</div>
                <div className="text-xs text-muted-foreground">Logística de Envíos · MVP</div>
              </div>
            </Link>
            <nav className="flex items-center gap-1">
              <NavLink to="/">Entrega</NavLink>
              <NavLink to="/paquetes">Paquetes</NavLink>
              <NavLink to="/tests">Tests</NavLink>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6">
          <Outlet />
        </main>
        <Toaster richColors position="top-right" />
      </div>
    </QueryClientProvider>
  );
}
