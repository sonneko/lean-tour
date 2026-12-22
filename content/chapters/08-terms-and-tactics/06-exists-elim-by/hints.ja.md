`by intro h` で始めます。

---

`cases h with | intro x hx => ...` で分解します。

---

```lean
by
  intro h
  cases h with
  | intro x hx => exact f x hx
```
