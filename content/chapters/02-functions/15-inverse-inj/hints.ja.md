まず `hab` の両辺に `g` を適用します: `congrArg g hab`。

---

`h a` と `h b` で両辺を元に戻し、等式をつなぎます（`.trans`）。

---

`fun a b hab => (h a).symm.trans ((congrArg g hab).trans (h b))` です。
