`Nat.rec` takes four things: the property, the zero case, the successor case, and the target.

---

Zero case `rfl`; successor case `fun k ih => congrArg Nat.succ ih`.

---

`Nat.rec (motive := fun n => 0 + n = n) rfl (fun k ih => congrArg Nat.succ ih) n`.
