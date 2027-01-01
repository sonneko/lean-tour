`induction n with` で2つの場合に。

---

0 の場合: `1 * 0 = 0` は定義から。`rfl`。

---

succ の場合: `1 * succ k` は `1 * k + 1`、`ih` で `k + 1`。つまり `congrArg (· + 1) ih`。
