組の左は `∀ x, P x`、右は `∀ x, Q x` で、どちらも関数です。

---

左は `fun x => (h x).1`、右は `fun x => (h x).2`。

---

`fun h => ⟨fun x => (h x).1, fun x => (h x).2⟩` です。
