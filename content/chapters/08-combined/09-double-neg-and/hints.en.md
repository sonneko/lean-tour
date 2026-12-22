The answer is a pair.

---

The first component takes ¬P, builds a refutation of the conjunction, and hands it to `h`.

---

`fun h => ⟨fun hnP => h (fun hpq => hnP hpq.1), fun hnQ => h (fun hpq => hnQ hpq.2)⟩`.
