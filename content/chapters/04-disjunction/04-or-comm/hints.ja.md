`h` が左（P）の場合と右（Q）の場合に分けます。

---

左なら右を選ぶ（`Or.inr`）、右なら左を選ぶ（`Or.inl`）。

---

`fun h => match h with | .inl hp => .inr hp | .inr hq => .inl hq` です。
