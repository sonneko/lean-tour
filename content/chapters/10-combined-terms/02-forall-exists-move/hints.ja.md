答えは `fun h y => ...` の形です。

---

`h` を分解して `⟨x, hx y⟩` とします。

---

`fun h y => match h with | ⟨x, hx⟩ => ⟨x, hx y⟩` です。
