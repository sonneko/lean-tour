`induction k with`。0 の場合: 両辺とも `n * m` で `rfl`。

---

succ の場合: `Nat.add_succ`、`Nat.mul_succ` で両辺を開きます。

---

`rw [Nat.add_succ, Nat.mul_succ, Nat.mul_succ, ih, Nat.add_assoc]` です。
