Start with `by cases h with`.

---

Write the two cases as `| inl hp => ...` and `| inr hq => ...`.

---

```lean
by cases h with
  | inl hp => exact f hp
  | inr hq => exact g hq
```
