Start with `by intro h`.

---

Decompose with `cases h with | intro x hx => ...`.

---

```lean
by
  intro h
  cases h with
  | intro x hx => exact f x hx
```
