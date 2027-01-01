Split into the case where `h` is left (P) and where it is right (Q).

---

If left, pick the right side (`Or.inr`); if right, pick the left (`Or.inl`).

---

`fun h => match h with | .inl hp => .inr hp | .inr hq => .inl hq`.
