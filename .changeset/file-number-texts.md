---
"@teselia/file": patch
---

`max-files="3"` and `max-size="5000000"` work in Vue templates. Vue gives them to the element as texts, and the limits were ignored.
