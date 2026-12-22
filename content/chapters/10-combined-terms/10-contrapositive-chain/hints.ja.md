答えは `fun hnR hp => ...` の形です（`hpq` と `hqr` は仮定）。

---

内側は `hnR (hqr (hpq hp))` です。

---

`fun hnR hp => hnR (hqr (hpq hp))` です。
