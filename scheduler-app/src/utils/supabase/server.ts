import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { type cookies } from 'next/headers'

export function createClient(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  console.log("server.ts: createClient called, cookieStore received:", cookieStore);
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          console.log("server.ts: cookies.get() called for name:", name);
          if (!cookieStore) {
            console.error("server.ts: FATAL - cookieStore is undefined in get() method!");
            return undefined;
          }
          // Log sparingly here as it's called often
          // console.log("server.ts: cookieStore in get() is defined, typeof .get:", typeof cookieStore.get);
          try {
            return cookieStore.get(name)?.value
          } catch (e) {
            console.error("server.ts: Error accessing cookieStore.get:", e);
            return undefined;
          }
        },
        set(name: string, value: string, options: CookieOptions) {
          console.log("server.ts: cookies.set() called for name:", name);
          if (!cookieStore) { 
            console.error("server.ts: FATAL - cookieStore is undefined in set() method!");
            return;
          }
          try {
            if (typeof (cookieStore as any).set === 'function') {
              (cookieStore as any).set({ name, value, ...options })
            }
          } catch (error) {
            console.error("server.ts: Error in cookieStore.set:", error);
          }
        },
        remove(name: string, options: CookieOptions) {
          console.log("server.ts: cookies.remove() called for name:", name);
          if (!cookieStore) { 
            console.error("server.ts: FATAL - cookieStore is undefined in remove() method!");
            return;
          }
          try {
            if (typeof (cookieStore as any).set === 'function') { 
              (cookieStore as any).set({ name, value: '', ...options })
            }
          } catch (error) {
            console.error("server.ts: Error in cookieStore.remove (using set as workaround):", error);
          }
        },
      },
    }
  )
} 