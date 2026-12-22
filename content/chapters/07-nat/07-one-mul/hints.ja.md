動機は `fun n => 1 * n = n` です。

---

後者の場合は `congrArg (· + 1) ih` です。

---

`Nat.rec (motive := fun n => 1 * n = n) rfl (fun k ih => congrArg (· + 1) ih) n` です。
