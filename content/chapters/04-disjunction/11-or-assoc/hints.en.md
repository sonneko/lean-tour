Split the outer left and right first.

---

The inner left splits again into left and right.

---

`fun h => match h with | .inl (.inl hp) => .inl hp | .inl (.inr hq) => .inr (.inl hq) | .inr hr => .inr (.inr hr)`.
