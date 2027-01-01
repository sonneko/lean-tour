`induction m with` で m について帰納法を回します。足し算の交換律と同じ骨格です。

---

0 の場合は `n * 0 = 0` と `0 * n = 0` の2つをつなぎます。succ の場合は `Nat.mul_succ` と `Nat.succ_mul` で両辺を開き、`ih` を当ててから `Nat.add_comm` で並べ替えます。

---

`by induction m with | zero => exact (Nat.mul_zero n).trans (Nat.zero_mul n).symm | succ k ih => rw [Nat.mul_succ, Nat.succ_mul, ih, Nat.add_comm]` です。
