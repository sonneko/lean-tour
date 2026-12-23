`Nat.rec` は動機・0の場合・後者の場合を取ります。

---

後者の場合、仮定 `ih : 0 + k = k` から `congrArg Nat.succ ih` で進めます。

---

`Nat.rec (motive := fun n => 0 + n = n) rfl (fun k ih => congrArg Nat.succ ih) n` です。
