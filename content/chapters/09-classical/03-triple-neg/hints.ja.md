`h : ¬¬¬P` に何を渡せば `False` になりますか。

---

`fun hnp => hnp hp` は `¬P` の証明です。

---

`fun h hp => h (fun hnp => hnp hp)` です。
