`by cases h with` で始めます。

---

2つの場合を `| inl hp => ...`、`| inr hq => ...` と書きます。

---

```lean
by cases h with
  | inl hp => exact f hp
  | inr hq => exact g hq
```
