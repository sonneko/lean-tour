`Nat.rec` は「示したい性質」「0 の場合」「succ の場合」「対象」の4つを取ります。

---

0 の場合は `rfl`、succ の場合は `fun k ih => congrArg Nat.succ ih`。

---

`Nat.rec (motive := fun n => 0 + n = n) rfl (fun k ih => congrArg Nat.succ ih) n` です。
