# From Vue 3 to React (in Next.js)

## Same component, both ways
```vue
<!-- Vue: CustomerList.vue -->
<script setup lang="ts">
import { ref, computed } from "vue";
const props = defineProps<{ customers: { id: string; name: string }[] }>();
const emit = defineEmits<{ (e: "selected", id: string): void }>();
const query = ref("");
const filtered = computed(() =>
  props.customers.filter((c) => c.name.toLowerCase().includes(query.value.toLowerCase())),
);
</script>

<template>
  <input v-model="query" placeholder="Buscar" />
  <p v-if="filtered.length === 0">Sin resultados</p>
  <ul v-else>
    <li v-for="c in filtered" :key="c.id" @click="emit('selected', c.id)">{{ c.name }}</li>
  </ul>
</template>

<style scoped>
li { cursor: pointer; }
</style>
```
```tsx
// React: components/CustomerList/CustomerList.tsx
"use client"; // it has state and events → Client Component
import { useState } from "react";
import styles from "./CustomerList.module.css"; // ≈ <style scoped>

type Props = { customers: { id: string; name: string }[]; onSelected: (id: string) => void };

/** Filterable list of customers. */
export function CustomerList({ customers, onSelected }: Props) {
  const [query, setQuery] = useState("");                 // ≈ ref("")
  const filtered = customers.filter((c) =>                // ≈ computed: just a const,
    c.name.toLowerCase().includes(query.toLowerCase()),   //   recalculated each render
  );
  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar" />
      {filtered.length === 0 ? (
        <p>Sin resultados</p>
      ) : (
        <ul>
          {filtered.map((c) => (
            <li key={c.id} className={styles.item} onClick={() => onSelected(c.id)}>
              {c.name}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
```

## Map
| Vue | React | Different |
|---|---|---|
| `<template>` | JSX returned by the function | It's TypeScript: `className`, `htmlFor`, `{expression}` |
| `ref()` | `useState()` | You never mutate: call the setter (`setQuery`) |
| `computed()` | a plain `const` (or `useMemo` if expensive) | The function re-runs on every render |
| `watch()` | `useEffect()` | Avoid it for data loading; Server Components do that |
| `onMounted()` | `useEffect(() => {...}, [])` | Runs after the first paint, browser only |
| `v-if` / `v-else` | `cond ? a : b` or `cond && a` | — |
| `v-for` + `:key` | `.map()` + `key` | — |
| `v-model` | `value` + `onChange` | Or uncontrolled `name` inputs posted to a Server Action |
| `defineProps` | typed function parameters | — |
| `defineEmits` / `emit()` | callback props (`onSelected`) | The parent passes a function |
| slots | `children` prop | — |
| `provide/inject` | Context | Rarely needed |
| Pinia store | Usually nothing | Data is loaded on the server and passed as props |
| composable `useX()` | custom hook `useX()` | Same idea, same naming |
| `<RouterLink>` | `<Link href>` from `next/link` | — |
| `useRoute().params` | page `params` (a Promise in Next 15) | Only in `page.tsx`/`layout.tsx` |
| `<style scoped>` | `Name.module.css` + `styles.x` | Class names are made unique at build |
| Vite dev server | `next dev` | — |

## The big difference: where code runs
In your Vue app everything ran in the browser and called DRF with axios. In Next.js, by
default components run **on the server** and can read data directly through `lib/`. Only
components marked `"use client"` run in the browser. Think of a Server Component as a
Django template view written in TypeScript, and a Client Component as a small Vue
component embedded in it.
