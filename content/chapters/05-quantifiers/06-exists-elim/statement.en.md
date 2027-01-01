Derive Q from `∃ x, P x`: open the existence proof, take out the witness and its proof, and use them.

`f : ∀ x, P x → Q` builds Q from an x and a proof about x, so pass both.

`match h with | ⟨x, hx⟩ => …` destructures a pair and names the parts.
