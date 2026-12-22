`by intro h` で始めます。

---

`cases h with | intro hp hq => ...` で分解します。

---

```lean
by
  intro h
  cases h with
  | intro hp hq => exact ⟨hq, hp⟩
```
