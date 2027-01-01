Apply `g` to both sides: `congrArg g hab`.

---

Use `h a` and `h b` to come back, joining the equations with `.trans`.

---

`fun a b hab => (h a).symm.trans ((congrArg g hab).trans (h b))`.
