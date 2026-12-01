import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@sigma/modelo";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { entornoSupabase } from "@/lib/entorno";

/**
 * Cliente de Supabase con la sesión del usuario (clave pública + cookies).
 * Todo lo que lee o escribe pasa por RLS. La service role key nunca se usa aquí.
 *
 * `await io()` va antes de crear el cliente: al construirse, Supabase Auth revisa la sesión y
 * compara su vencimiento con `Date.now()`. Con Cache Components y Partial Prefetching, el App
 * Shell de cada ruta se prerenderiza con las cookies ya resueltas, y leer la hora ahí detiene el
 * prerender con "encountered the unstable value `Date.now()`". `io()` saca de todo prerender
 * (build o prefetch) el código que sigue; en una petición real, en acciones y en route handlers
 * se resuelve de inmediato.
 */
export async function clienteServidor() {
  await io();
  const almacen = await cookies();
  const { url, clave } = entornoSupabase();
  return createServerClient<Database>(url, clave, {
    cookies: {
      getAll() {
        return almacen.getAll();
      },
      setAll(porEscribir) {
        try {
          for (const { name, value, options } of porEscribir) {
            almacen.set(name, value, options);
          }
        } catch {
          // En Server Components no se pueden escribir cookies; el proxy refresca la sesión.
        }
      },
    },
  });
}
