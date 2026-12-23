答えは関数です。`h` を受け取って場合分けします。

---

左だったら右を選び、右だったら左を選びます。

---

`fun h => match h with | .inl hp => .inr hp | .inr hq => .inl hq` です。`Or.elim` でも書けます。
