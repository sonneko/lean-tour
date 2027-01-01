Split with `Classical.em P`.

---

P case: `hp`. Not-P case: give `h` the function `fun hp => False.elim (hnp hp)`, obtain P, contradict `hnp`.

---

`fun h => match Classical.em P with | .inl hp => hp | .inr hnp => False.elim (hnp (h (fun hp => False.elim (hnp hp))))`.
