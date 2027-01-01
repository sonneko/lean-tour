同じ定理を `by` で書きます。`cases h with | inl hp => … | inr hq => …` が場合分けで、式の `match h with | .inl hp => … | .inr hq => …` にあたります。

`inl` / `inr` は「左だった場合／右だった場合」の名前です。
