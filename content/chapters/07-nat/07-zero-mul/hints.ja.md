`induction n with | zero => … | succ k ih => …`。

---

0 の場合: `0 * 0 = 0` は定義から。`rfl`。

---

succ の場合: `0 * succ k` は `0 * k + 0`、`ih` で `0 + 0`、定義から `0`。`exact ih` で通ります。
