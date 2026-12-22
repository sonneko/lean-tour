The answer is a function of `h`; split with `Classical.em P`.

---

In the ¬P case, `False.elim (h hnp)`.

---

`fun h => match Classical.em P with | .inl hp => hp | .inr hnp => False.elim (h hnp)`.
