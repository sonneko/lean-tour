同じ定理を `by` で書きます。`cases h with | intro x hx => …` が、式の `match h with | ⟨x, hx⟩ => …` にあたります。

`cases` は「この値で場合分けする」というタクティクで、組や存在の証明を分解するのに使います。
