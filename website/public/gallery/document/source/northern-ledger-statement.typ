// Northern Ledger — Quarterly Account Statement (Typst 0.13 · PDF/UA)
#set document(
  title: "Northern Ledger — Q3 Account Statement",
  author: "Northern Ledger Custody",
)
#set page(
  paper: "us-letter",
  margin: (top: 20mm, bottom: 22mm, left: 20mm, right: 20mm),
  numbering: "Page 1 of 1",
)
#set text(font: "IBM Plex Sans", size: 9.5pt, lang: "en")

= Northern Ledger — Q3 2026 Statement

*Account:* NL-8841-209 · *Period:* July 1 – September 30, 2026 · *Currency:* USD

== Summary Balances

#table(
  columns: (2fr, 1fr, 1fr),
  align: (left, right, right),
  stroke: (x: none, y: 0.5pt + luma(210)),
  inset: 7pt,
  [*Category*], [*Opening*], [*Closing*],
  [Treasury Cash Reserve], [\$118,400.00], [\$142,850.00],
  [Short-Duration T-Bills], [\$250,000.00], [\$253,125.00],
  [Operating Checking], [\$31,200.00], [\$28,940.00],
  [*Total Verified Balance*], [*\$399,600.00*], [*\$424,915.00*],
)
