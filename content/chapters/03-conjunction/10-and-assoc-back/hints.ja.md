3つの証明を取り出します: P、Q、R。

---

新しい外側のペアは P と (Q ∧ R の証明) です。

---

`fun h => And.intro h.1.1 (And.intro h.1.2 h.2)` です。
