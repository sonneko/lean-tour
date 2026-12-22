答えはペアです。

---

1つ目は「¬P を受け取ったら、連言の否定を作って `h` に渡す」関数です。

---

`fun h => ⟨fun hnP => h (fun hpq => hnP hpq.1), fun hnQ => h (fun hpq => hnQ hpq.2)⟩` です。
