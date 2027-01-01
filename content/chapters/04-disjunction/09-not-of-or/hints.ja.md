`hp : P` を受け取って矛盾を作る関数を書きます。

---

`Or.inl hp` は `P ∨ Q` の証明。それを `h` に渡します。

---

`fun h hp => h (Or.inl hp)` です。
