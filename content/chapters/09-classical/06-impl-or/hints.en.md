Start with `Classical.em P`. The not-P branch builds `P → Q` as `Or.inl (fun hp => …)`.

---

The P branch splits with `Classical.em Q`: Q gives `P → Q`, not Q gives `Q → P`.

---

`match Classical.em P with | .inr hnp => Or.inl (fun hp => False.elim (hnp hp)) | .inl hp => match Classical.em Q with | .inl hq => Or.inl (fun _ => hq) | .inr _ => Or.inr (fun _ => hp)`.
