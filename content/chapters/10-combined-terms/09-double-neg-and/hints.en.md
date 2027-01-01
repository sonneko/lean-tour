From `h : ¬¬(P ∧ Q)` build `¬¬P`: `fun hnP => h (fun hpq => hnP hpq.1)`.

---

`¬¬Q` has the same shape with `hpq.2`.

---

`fun h => ⟨fun hnP => h (fun hpq => hnP hpq.1), fun hnQ => h (fun hpq => hnQ hpq.2)⟩`.
