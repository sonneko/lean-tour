`h : ¬(P ∨ ¬P)` を受け取って矛盾を作ります。

---

`¬P`（つまり `fun hp => h (Or.inl hp)`）を作ると、`h` に `Or.inr` として渡せます。

---

`fun h => h (Or.inr (fun hp => h (Or.inl hp)))` です。
