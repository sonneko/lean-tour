Split on the outside first, then split the left case: three cases in total.

---

P goes left-left, Q right-left, R right-right.

---

`fun h => match h with | .inl (.inl hp) => .inl hp | .inl (.inr hq) => .inr (.inl hq) | .inr hr => .inr (.inr hr)`.
