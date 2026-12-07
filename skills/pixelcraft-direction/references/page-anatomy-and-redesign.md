# Job-based page anatomy & redesign preservation contract

Pages fail when they default to a generic SaaS template (`Hero → 3 icon cards → Pricing → Email bar`) regardless of what the visitor actually came to do, or when a redesign silently drops working routes, forms, and factual copy.

## 1. Job-based page anatomy

Identify the **one job** a visitor arrives to complete, then build the page's macrostructure around how real category leaders organize that job:

| Visitor job | Primary anchor (above the fold) | Core middle sections | Natural closing section |
| --- | --- | --- | --- |
| **Buy (single product / hardware)** | Product photography or interactive view + price + buy control | Material/spec proof, size/fit or dimensions, delivery/warranty facts | Direct checkout / stock availability |
| **Visit / Book (place, clinic, restaurant)** | Real place photograph + address/hours/status + booking action | Menu / services / practitioners + real pricing + map/transit | Hours, phone, reservation confirmation |
| **Try / Sign up (software / dev tool)** | Real product doing its core job (capture or live sandbox) + clear action | Architecture/workflow proof, concrete integration snippets, transparent pricing | Docs / CLI install / account creation |
| **Subscribe / Read (publication / newsletter)** | Issue lead or manifest + archive sample | Recent issues index (titles + dates), editorial stance | Single-field subscribe with cadence disclosure |
| **Attend (event / conference / workshop)** | Date, city/venue, lineup headline, ticket/RSVP action | Schedule/tracks, speakers with real affiliations, venue logistics | Registration & FAQ |
| **Hire (studio / agency / portfolio)** | Selected real work specimen + domain specialty + contact path | Case index (problem → artifact → outcome), capabilities | Direct email / inquiry scope |

**Rule:** Never force a `Visit`, `Subscribe`, or `Hire` page into a 3-column feature-card + KPI-stat-strip SaaS skeleton. If no metrics, logos, or testimonials exist in the brief, omit those bands completely.

## 2. Redesign preservation contract

When asked to **redesign** an existing page or app (upgrading visual craft, IA, or responsiveness without breaking existing behavior), treat existing functionality and factual content as a hard contract:

### Must preserve verbatim
1. **Every real fact**: prices, dates, legal disclaimers, addresses, author names, product specs, and existing copy commitments.
2. **Every working control & route**: form `action`/submit handlers, input `name`/validation contracts, navigation links, auth/session flows, query parameters, and analytics/tracking hooks.
3. **Every semantic & accessibility contract**: existing ARIA labels, keyboard shortcuts, skip links, and error/empty/loading state branches.
4. **Real supplied assets**: user photos, brand logos, and product screenshots (never replace real imagery with generic stock placeholders).

### Allowed to change
- Layout topology, containment mode, visual hierarchy, spacing rhythm, typography scale, color tokens, and motion choreography — provided every preserved item above remains wired and reachable.

### Redesign verification checklist
- [ ] Inventory all routes, forms, interactive controls, and factual data blocks *before* editing.
- [ ] Diff every link `href`, form field `name`, and button handler before vs after redesign (`0` silently dropped controls).
- [ ] Confirm zero invented metrics, quotes, or logo walls were added to "fill out" the new layout.
- [ ] Verify desktop (`1440×900`), scaled laptop (`1280×800`), and mobile (`390×844`) captures (`rendered`).
