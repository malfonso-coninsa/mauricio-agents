# Vitest + Vue Test Utils, explained

Mauricio felt lost testing Vue. The core idea: **test what the user sees and does, and
fake everything outside the unit** (API, router, other stores).

## The three kinds of unit tests
| What | Mount? | Fake what |
|---|---|---|
| Store (Pinia) | No | The API (`vi.mock("@/services/api")`) |
| Component | Yes (`mount`) | Stores (`createTestingPinia`), child components if heavy, router |
| Composable / util | No | Whatever it imports that does I/O |

## Store test
```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import api from "@/services/api";
import { useCustomersStore } from "@/stores/customers";

vi.mock("@/services/api", () => ({ default: { get: vi.fn() } }));
const mockedApi = vi.mocked(api); // typed, instead of `as any`

describe("useCustomersStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia()); // fresh store per test
    vi.clearAllMocks();
  });

  it("should store customers on success", async () => {
    mockedApi.get.mockResolvedValue({ data: [{ id: "007", name: "Ana" }] });
    const store = useCustomersStore();
    await store.fetchCustomers();
    expect(store.customers).toHaveLength(1);
    expect(store.error).toBeNull();
  });

  it("should set error and keep list empty on failure", async () => {
    mockedApi.get.mockRejectedValue(new Error("Network Error"));
    const store = useCustomersStore();
    await store.fetchCustomers();
    expect(store.customers).toEqual([]);
    expect(store.error).not.toBeNull();
  });
});
```

## Component test
```ts
import { flushPromises, mount } from "@vue/test-utils";
import { createTestingPinia } from "@pinia/testing";
import CustomerList from "@/components/CustomerList.vue";
import { useCustomersStore } from "@/stores/customers";

const mountList = (state = {}) =>
  mount(CustomerList, {
    global: {
      plugins: [
        createTestingPinia({
          createSpy: vi.fn,           // actions become spies, not real calls
          initialState: { customers: state },
        }),
      ],
      mocks: { t: (key: string) => key }, // or install a real i18n instance
    },
  });

it("should show the empty state when there are no customers", () => {
  const wrapper = mountList({ customers: [], loading: false });
  expect(wrapper.text()).toContain("customers.empty");
});

it("should call fetchCustomers on mount", () => {
  mountList();
  expect(useCustomersStore().fetchCustomers).toHaveBeenCalledOnce();
});

it("should emit selected with the id when a row is clicked", async () => {
  const wrapper = mountList({ customers: [{ id: "007", name: "Ana" }] });
  await wrapper.get("[data-test='customer-row']").trigger("click");
  expect(wrapper.emitted("selected")?.[0]).toEqual(["007"]);
});
```

## Key ideas
- `createTestingPinia` replaces actions with spies: the component test checks the
  component **calls** the action, the store test checks the action **works**.
- `await` after `trigger`/`setValue`, and `await flushPromises()` after anything that
  resolves a promise. Most "the DOM didn't update" bugs are a missing await.
- Select with `data-test="..."` attributes, not CSS classes (classes change with design).
- `wrapper.get()` throws if missing (good for "must exist"); `find().exists()` for
  "must not exist".
- Router: use `createRouter({ history: createMemoryHistory(), routes })` in tests, or
  stub `RouterLink`.
- Timers/debounce: `vi.useFakeTimers()` and `vi.advanceTimersByTime(300)`.

## Commands
`pnpm test:unit` (once), `pnpm test:ui` (browser UI), `pnpm test:coverage`.
