The answer is a function of `h`; split on it.

---

If it was the left, choose the right; if the right, choose the left.

---

`fun h => match h with | .inl hp => .inr hp | .inr hq => .inl hq`; `Or.elim` also works.
