The answer is a function of `h`; split with `Classical.em P`.

---

Under ¬P, build `P → Q` as `fun hp => False.elim (hnp hp)`.

---

`fun h => match Classical.em P with | .inl hp => hp | .inr hnp => h (fun hp => False.elim (hnp hp))`.
