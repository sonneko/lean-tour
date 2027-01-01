`h : ¬¬(P ∧ Q)` から `¬¬P` を作ります: `fun hnP => h (fun hpq => hnP hpq.1)`。

---

`¬¬Q` も同じ形で、`hpq.2` を使います。

---

`fun h => ⟨fun hnP => h (fun hpq => hnP hpq.1), fun hnQ => h (fun hpq => hnQ hpq.2)⟩` です。
