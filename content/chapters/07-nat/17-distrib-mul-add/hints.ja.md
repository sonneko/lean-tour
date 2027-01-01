`induction k with` で k について帰納法を回します。左辺は `n * (m + (k+1))`、右辺は `n*m + n*(k+1)` と、どちらも「1増える」形になります。

---

0 の場合は両辺とも `n * m` になり `rfl`。succ の場合は `Nat.add_succ` と `Nat.mul_succ` で両辺を開き、`ih` を当てます。

---

`rw [Nat.add_succ, Nat.mul_succ, Nat.mul_succ, ih, Nat.add_assoc]` です。
