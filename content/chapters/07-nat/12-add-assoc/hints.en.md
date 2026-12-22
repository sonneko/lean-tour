The motive is `fun k => n + m + k = n + (m + k)` (`n` and `m` fixed).

---

The successor case is `congrArg Nat.succ ih`.

---

`Nat.rec (motive := fun k => n + m + k = n + (m + k)) rfl (fun k ih => congrArg Nat.succ ih) k`.
