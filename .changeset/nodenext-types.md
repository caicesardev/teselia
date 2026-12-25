---
'@teselia/phone': patch
'@teselia/otp': patch
'@teselia/password': patch
'@teselia/date': patch
'@teselia/file': patch
---

Fix the types in TypeScript projects that use `moduleResolution: nodenext` or `node16`, where the element was typed as `any`.
