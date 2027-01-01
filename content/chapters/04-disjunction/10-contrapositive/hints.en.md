Take three arguments: the implication `hpq`, a proof `hnq` of `¬Q`, and a proof `hp` of P.

---

`hpq hp` gives Q; hand it to `hnq` for a contradiction.

---

`fun hpq hnq hp => hnq (hpq hp)`.
