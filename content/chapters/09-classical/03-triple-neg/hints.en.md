What can you hand to `h : ¬¬¬P` to get `False`?

---

`fun hnp => hnp hp` is a proof of `¬P`.

---

`fun h hp => h (fun hnp => hnp hp)`.
