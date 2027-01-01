`induction k with` で k について帰納法。

---

0 の場合: 両辺が `n + m` になり `rfl`。

---

succ の場合: `congrArg Nat.succ ih` で、両辺の「1を足す」を揃えます。
