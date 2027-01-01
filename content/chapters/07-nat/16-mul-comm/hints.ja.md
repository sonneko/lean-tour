`induction m with`。0 の場合: `(Nat.mul_zero n).trans (Nat.zero_mul n).symm`。

---

succ の場合: `Nat.mul_succ`、`Nat.succ_mul`、`ih`、`Nat.add_comm` の順に書き換えます。

---

`rw [Nat.mul_succ, Nat.succ_mul, ih, Nat.add_comm]` です。
