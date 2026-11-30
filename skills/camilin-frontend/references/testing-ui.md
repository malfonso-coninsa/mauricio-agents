# Testing the UI with Vitest

The standard requires Vitest ^4.1 and the route × role matrix (Nana). For UI code, test
**logic you wrote**, in this order:

1. **Pure functions** (formatters, mappers from API types to view models, sorting,
   filters): plain Vitest, no DOM. Fast and the most valuable.
2. **Server Action state handling** (the reducer-like logic of `SearchState`): plain Vitest.
3. **Component rendering** (what the user sees in each state): needs
   `@testing-library/react` + `jsdom` + `@vitejs/plugin-react`. These dev dependencies are
   **not** in the standard tables → ask Mauro (ADR + TPI) before adding them.

```ts filename="components/CustomerCard/format.test.ts" title="pure function first"
import { describe, expect, it } from "vitest";
import { formatContracts } from "./format";

describe("formatContracts", () => {
  it("should use singular for one contract", () => {
    expect(formatContracts(1)).toBe("1 contrato");
  });
  it("should show a dash for null instead of crashing", () => {
    expect(formatContracts(null)).toBe("—");
  });
});
```

When component tests are approved:
- Query like a user: `getByRole("button", { name: "Buscar" })`, `getByLabelText`.
- Assert on visible text and roles, not CSS classes.
- Async Server Components are not rendered in unit tests: test their data function
  (Nana) and their presentational children (you).
- Each state gets a test: loading, empty, error, success.

Manual checks that become QA evidence (screenshots or a short video): each role sees
the right navigation, keyboard-only path works, 200% zoom, reduced motion on.
