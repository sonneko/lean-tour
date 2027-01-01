`induction m with`。0 の場合: `(Nat.add_zero n).trans (Nat.zero_add n).symm`。

---

succ の場合: `rw [Nat.add_succ, Nat.succ_add, ih]` で書き換えます。

---

この2行で閉じます（完成形はヒント3の形）。
