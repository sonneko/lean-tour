The motive is `fun n => 1 * n = n`.

---

The successor case is `congrArg (· + 1) ih`.

---

`Nat.rec (motive := fun n => 1 * n = n) rfl (fun k ih => congrArg (· + 1) ih) n`.
