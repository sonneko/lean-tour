`induction m with` で m について帰納法を回します。0 の場合は `n + 0 = n` と `0 + n = n` の2つをつなぐ必要があります（`.trans`）。

---

succ の場合は `n + (k+1)` を `Nat.add_succ` で、`(k+1) + n` を `Nat.succ_add` で開いてから、帰納法の仮定 `ih` を当てます。`rw [ … ]` に補題を並べます。

---

`by induction m with | zero => exact (Nat.add_zero n).trans (Nat.zero_add n).symm | succ k ih => rw [Nat.add_succ, Nat.succ_add, ih]` です。
