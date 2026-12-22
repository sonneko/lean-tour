動機は `fun k => n + m + k = n + (m + k)` です（`n` と `m` は固定）。

---

後者の場合は `congrArg Nat.succ ih` です。

---

`Nat.rec (motive := fun k => n + m + k = n + (m + k)) rfl (fun k ih => congrArg Nat.succ ih) k` です。
