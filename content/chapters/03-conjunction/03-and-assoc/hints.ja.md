3つの証明を取り出します: P、Q、R。

---

新しい入れ子は外側に (P ∧ Q)、内側に R です。

---

`fun h => And.intro (And.intro h.1 h.2.1) h.2.2` です。
