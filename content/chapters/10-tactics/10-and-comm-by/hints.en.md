Start with `by intro h`.

---

Decompose with `cases h with | intro hp hq => ...`.

---

```lean
by
  intro h
  cases h with
  | intro hp hq => exact ⟨hq, hp⟩
```
