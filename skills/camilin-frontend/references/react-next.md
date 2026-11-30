# React + Next.js App Router, explained for Mauricio

## Components and props
A **component** is a function that returns UI. **Props** are its inputs (like Vue props).
```tsx filename="components/CustomerCard/CustomerCard.tsx" title="a typed Server Component"
import styles from "./CustomerCard.module.css";

/** Props for {@link CustomerCard}. */
type CustomerCardProps = { name: string; segment: string; contracts: number };

/**
 * Shows the summary of one customer profile.
 *
 * @param props - The customer data already loaded on the server.
 */
export function CustomerCard({ name, segment, contracts }: CustomerCardProps) {
  return (
    <article className={styles.card}>
      <h3 className={styles.name}>{name}</h3>
      <p className={styles.meta}>{segment} · {contracts} contratos</p>
    </article>
  );
}
```

## Server vs Client Components (the key idea)
| | Server Component (default) | Client Component (`"use client"`) |
|---|---|---|
| Runs | On the server, at request/build time | In the browser (also pre-rendered on the server) |
| Can | Read data via `lib/`, use secrets, be async | Use state, effects, event handlers, browser APIs, GSAP |
| Cannot | `useState`, `onClick`, browser APIs | Import `lib/` (server-only), read secrets |
| Ships JS to browser | No | Yes |

Rule: keep pages and data loading on the server; push `"use client"` down to the
smallest interactive leaf (a filter, a toggle, an animated chart). Pass **plain,
serializable data** as props from server to client.

## State
`useState` holds values that change and re-render the component (like a Vue `ref`).
Derive what you can instead of storing it twice. Avoid `useEffect` for data loading:
the Server Component already has the data.

## Forms with Server Actions
A **Server Action** is a server function a form can call directly (no separate endpoint).
Nana writes it in `app/<route>/actions.ts` (auth + Zod inside). Camilin wires the form:
```tsx filename="components/SearchForm/SearchForm.tsx" title="pending and error states"
"use client";
import { useActionState } from "react";
import { searchCustomers, type SearchState } from "@/app/clientes/actions";
import styles from "./SearchForm.module.css";

const initial: SearchState = { status: "idle" };

/** Customer search form with pending and error feedback. */
export function SearchForm() {
  const [state, action, pending] = useActionState(searchCustomers, initial);
  return (
    <form action={action} className={styles.form}>
      <label htmlFor="q">Número de identificación</label>
      <input id="q" name="q" inputMode="numeric" required />
      <button type="submit" disabled={pending}>{pending ? "Buscando…" : "Buscar"}</button>
      {state.status === "error" && <p role="alert">{state.message}</p>}
    </form>
  );
}
```

## Files Next.js understands in a route folder
`page.tsx` (the screen), `layout.tsx` (shared frame), `loading.tsx` (shown while the
page's data loads), `error.tsx` (error boundary, must be a Client Component),
`not-found.tsx`.
