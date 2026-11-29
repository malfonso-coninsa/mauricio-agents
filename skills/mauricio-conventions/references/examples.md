# Real examples from Mauricio's code (grit-monorepo)

Use these as the reference for tone and shape.

## Commit headers
```
feat(billing): implement backend Paddle integration
feat(billing): create permissions class IsProSubscription to be used in Pro views
fix(ikigais): fix bug after create a new IkigaiProfile allowed user to resend the routine evaluation with the same routine
feat(policies): create policies and I18n translation mechanism
refactor(ui): refactor TutorialView
feat(core): install ruff and delete other dev packages
```

## Commit with a body
```
feat(ui): add Paddle flow in the frontend

- Add Advanced protocols in ProfileView.

- Add Paddle types.

- Create billingStore.

- Clean subscription store state when logout.
```

Improvement to aim for: keep the header under ~72 characters and move details to the
body. For example, instead of one very long header:

```
feat(ikigais): add update_routine_alignment to IkigaiCoachService

- Let users realign their score by changing only their routines.

- Add last_evaluated_routine to IkigaiProfile to skip API calls when the
  routine did not change.

- Add UpdateRoutineAlignmentView and connect it in the frontend.
```

## Test module header and sections (pytest)
```python
"""Tests for the Billing views and Paddle integrations.

This module contains tests for retrieving subscription status,
creating checkout sessions, canceling subscriptions, and handling
Paddle webhooks securely.
"""

@pytest.fixture
def create_subscription():
    def _create_subscription(user, status="active", cancel_at_period_end=False):
        return Subscription.objects.create(user=user, status=status, ...)
    return _create_subscription

# ----------------------------------------------------------------------
# 1. SUBSCRIPTION STATUS VIEW TESTS
# ----------------------------------------------------------------------

@pytest.mark.parametrize(
    "client_fixture, expected_status",
    [
        ("client", status.HTTP_401_UNAUTHORIZED),  # Anonymous
        ("create_authenticated_client", status.HTTP_404_NOT_FOUND),  # No sub
    ],
)
```
Patterns to keep: factory fixtures, `parametrize` for permission matrices, a short
comment naming each case.

## Vitest (component and store)
```ts
describe("useAuthStore Test", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("should initialize with default values", () => { ... });
});
```
Patterns to keep: `createTestingPinia({ createSpy: vi.fn })` for components,
`vi.mock("@/services/api")` for stores, test names starting with "should".

## Concurrency-safe service (the style to imitate)
```python
with transaction.atomic():
    locked_user = User.objects.select_for_update().get(pk=user.pk)
    ...
    locked_user.save(update_fields=["points"])
```
