示すのは `a = b` です。手元の等式は `g (f a) = g (f b)`。

---

まず `hg` で `f a = f b` に戻します: `hg (f a) (f b) h`。

---

その結果を `hf` に渡します: `hf a b (hg (f a) (f b) h)`。
