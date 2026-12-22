答えは2つの引数の関数です。

---

内側は `fun hnp => hnp hp` で ¬¬P を作ります。

---

`fun h hp => h (fun hnp => hnp hp)` です。公理なしで証明できます。
