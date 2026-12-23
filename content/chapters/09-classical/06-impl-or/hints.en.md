Split on both P and Q (four cases).

---

If P holds, Q's truth decides left or right. If ¬P, the left implication is vacuous.

---

`match Classical.em P with | .inr hnp => Or.inl (fun hp => False.elim (hnp hp)) | .inl hp => match Classical.em Q with | .inl hq => Or.inl (fun _ => hq) | .inr _ => Or.inr (fun _ => hp)`.
