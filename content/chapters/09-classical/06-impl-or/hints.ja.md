P と Q の両方で場合分けします（4通り）。

---

P が成り立てば、Q の成否で左か右かを選びます。¬P なら左は空虚に証明できます。

---

`match Classical.em P with | .inr hnp => Or.inl (fun hp => False.elim (hnp hp)) | .inl hp => match Classical.em Q with | .inl hq => Or.inl (fun _ => hq) | .inr _ => Or.inr (fun _ => hp)` です。
