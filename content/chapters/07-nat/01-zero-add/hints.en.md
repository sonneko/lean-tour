`Nat.rec` takes a motive, a zero case, and a successor case.

---

In the successor case, `congrArg Nat.succ ih` extends `ih : 0 + k = k`.

---

`Nat.rec (motive := fun n => 0 + n = n) rfl (fun k ih => congrArg Nat.succ ih) n`.
