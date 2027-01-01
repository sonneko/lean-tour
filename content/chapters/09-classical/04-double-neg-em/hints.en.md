Take `h : ¬(P ∨ ¬P)` and build a contradiction.

---

Build `¬P` as `fun hp => h (Or.inl hp)`, then feed it to `h` as `Or.inr`.

---

`fun h => h (Or.inr (fun hp => h (Or.inl hp)))`.
