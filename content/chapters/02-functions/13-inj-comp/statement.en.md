Now for “sets”. `α`, `β`, `γ` are types (kinds of data) and `f : α → β` is a function sending elements of α to elements of β, like a map in mathematics.

`∀ a b, f a = f b → a = b` says `f` is **injective**: equal images come from equal inputs. Show that composing two injective functions is injective.

The catch: `hg` is a property of `g`, and to use it you need the shape `g (f a)`.
