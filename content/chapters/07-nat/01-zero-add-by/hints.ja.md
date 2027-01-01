`induction n with | zero => … | succ k ih => …` と書きます。

---

0 の場合: `0 + 0 = 0` は定義からすぐ。`rfl` で閉じます。

---

succ の場合: `ih : 0 + k = k` を使って `0 + (k+1) = k+1` を示します。`exact congrArg Nat.succ ih` です。
