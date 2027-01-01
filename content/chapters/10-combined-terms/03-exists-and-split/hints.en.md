Take the witness `x` and the proofs of `P x`, `Q x` out of `h`.

---

Reuse the same `x` for both existentials.

---

`fun h => match h with | ⟨x, hpx, hqx⟩ => ⟨⟨x, hpx⟩, ⟨x, hqx⟩⟩`.
