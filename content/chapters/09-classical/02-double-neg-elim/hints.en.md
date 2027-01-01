Split with `Classical.em P` into P and ¬P.

---

P case: return `hp`. ¬P case: give `hnp` to `h : ¬¬P` for `False`, then anything follows.

---

`fun h => match Classical.em P with | .inl hp => hp | .inr hnp => False.elim (h hnp)`.
