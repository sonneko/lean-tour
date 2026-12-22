Give a zero case and a successor case.

---

Here `0 * succ k` is `0 * k + 0`, definitionally `0 * k`, so the induction hypothesis applies directly.

---

`Nat.rec (motive := fun n => 0 * n = 0) rfl (fun k ih => ih) n`.
