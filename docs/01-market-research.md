# Phase 1 — Market research and idea selection

**Research snapshot:** 20 December 2026  
**Status:** directional decision for a prototype, not proof of product-market fit.  
**Scope constraint:** global product; English-first; owner asked to defer hosting, payments and database selection. None are evaluated here.

## Executive decision

Proceed with a **local-first UGC deliverable-package reconciliation prototype**. It receives a campaign deliverable manifest and a folder/ZIP of creator assets, maps actual files to expected deliverable slots, checks deterministic technical properties and package completeness, then exports a discrepancy report. It does not score creative quality, judge claims, assess music rights or replace a campaign-management platform.

**Verdict: High-risk experiment, not yet a validated business. Confidence: low-to-medium.**

The problem class is real: UGC drops can contain multiple concepts, hooks, CTAs, formats, edited cuts, raw footage, captions and rights records. Existing agency tools sell creator workflow, delivery tracking, QA checklists and rights management. A published manual QC workflow lists checks for asset count/type, length, aspect ratio, key scenes, edited/raw files, hook/CTA variants and timing. A creator brief template separately calls out folder structure, naming and sidecars. These show operational complexity, not standalone willingness to pay for another app. Sources: [Twirl — UGC quality control](https://www.usetwirl.com/post/ugc-quality-control-what-happens-before-content-is-delivered) (accessed 2026-12-20); [UGC Humans — drop manifest](https://ugchumans.com/blog/ugc-drop-guide) (accessed 2026-12-20); [DansUGC — delivery handoff](https://dansugc.com/blog/ugc-drop-brief-template) (accessed 2026-12-20).

The category has strong adjacent competition:
- Creator Offload includes briefs, deliverables, QA checklist, approvals and rights tracking at $29/mo solo and $239/mo agency (published pricing checked 2026-12-20): https://www.creatoroffload.com/status
- AgencyUGC advertises paid agency plans from $49/mo monthly, including deliverable/revision tracking: https://agencyugc.com/pricing
- Insense lists agency service plans from $800/mo, with creator costs and fees separate: https://insense.pro/pricing
- PackCheck sells local folder/ZIP package validation for $19 one-time and advertises missing-file and duplicate checks: https://tiny-forge-labs.itch.io/packcheck (accessed 2026-12-20).
- A second Packcheck offers local package integrity checks for $8: https://abelia-azluck.itch.io/packcheck (accessed 2026-12-20).
- TakeCheck is an MIT-licensed local video QA CLI that checks media properties and issues such as frozen/duplicate/blank/flicker frames: https://pypi.org/project/takecheck/ and https://github.com/yqyq-ai/takecheck (accessed 2026-12-20).

Therefore the wedge cannot be "check files in a ZIP", "video QC", "AI content review", or campaign management. The only experiment worth testing is **brief-to-package reconciliation**: the declared campaign slots, variants, raw/caption sidecars, and client naming rules become a manifest; the app maps files to these slots and shows the exact missing, ambiguous, duplicate or technically out-of-spec deliverables. This wedge is a hypothesis. PackCheck and TakeCheck can make it commercially unviable if customers see the job as generic file QA.

## 1. Evidence and research method

At least eight discovery channels were reviewed, with strength kept distinct:
1. **Complaint mining:** public creator threads describing unclear scope, extra requested assets, unpaid revisions or raw-footage disputes. Examples: https://www.reddit.com/r/UGCcreators/comments/1ow2x01/accepted_a_ugc_deal_realized_too_late_that_the/ (2025-11-13); https://www.reddit.com/r/UGCcreators/comments/1tydxzu/how_best_to_follow_up_on_unpaid_work/ (2026-06-06).
2. **Community threads:** public UGC creator discussion around large video batches and scope reconciliation: https://www.reddit.com/r/UGCcreators/comments/1x3megg/ugc_videos/ (2026-10-11).
3. **Search/category demand:** search result comparisons and public pricing pages for UGC agency operations, media QA, creator management and delivery tools. No reliable, comparable country-level keyword volume was found for the exact term "UGC deliverable package validator"; no search volume is fabricated.
4. **Money signals:** recurring pricing from Creator Offload, AgencyUGC, Insense and Billo, alongside paid manual video-QC services: https://www.upwork.com/services/product/video-audio-professional-video-qc-and-a-detailed-technical-report-2131191332919627663 (checked 2026-12-20).
5. **Human services:** Upwork video-QC packages are listed at $25, $55 and $85 per video; metadata extraction/editing services also appear at $30/file and $20/hour: https://www.upwork.com/services/product/video-audio-professional-video-qc-and-a-detailed-technical-report-2131191332919627663; https://www.fiverr.com/raymond_smith7/do-metadata-editing-and-data-extraction-for-images-document-audio-and-video (checked 2026-12-20). A single-video service is not proof that agencies will buy our specific package workflow.
6. **Timing triggers:** 2026 creator-economy and influencer-marketing reports describe multi-market growth and agency scale. Madison & Wall's 2026 report is summarized by The Media Leader, reporting US share of creator spending at 43% in 2025, UK 5%, Germany 4%, France and Canada 2% each: https://uk.themedialeader.com/global-creator-economy-forecast-to-grow-at-double-the-rate-of-total-ad-market/ (accessed 2026-12-20). Kolsquare/B2B International surveyed 1,123 marketing decision-makers in seven European markets and reported 89.7% expected to increase spend: https://www.kolsquare.com/en-us/free-resources/the-future-of-influencer-marketing-2026-2027 (published 2026, accessed 2026-12-20).
7. **Unbundle/rebundle:** workflow products consolidate briefs, creator submission, approvals and rights; the prototype tests whether one narrow deterministic reconciliation job can work alongside them instead of replacing them. Examples: https://www.creatoroffload.com/ and https://agencyugc.com/ugc-tracker-for-agencies.
8. **Open-source signals:** TakeCheck demonstrates developer demand and implementation feasibility for local video checks, while also acting as a serious competing substitute: https://github.com/yqyq-ai/takecheck (accessed 2026-12-20).
9. **Own reasoning:** a local manifest-driven tool may reduce manual reconciliation, but this remains an inference until agencies run it against real packages and show repeat usage or payment intent.

Evidence ranking: actual payment for adjacent workflow software and human QC services is stronger than comments or likes; operational complaints are pain signals, not willingness-to-pay proof.

## 2. Global market evidence — five relevant markets

The product itself is independent of geography: campaign manifests and media files are universal. The market evidence below is a proxy for creator/UGC marketing activity, **not direct demand for this standalone validator**.

| Market | Evidence found | Interpretation and caveat |
|---|---|---|
| United States | 43% of global creator spending in 2025 per Madison & Wall, reported by The Media Leader. | Largest clearly evidenced market in this source; secondary report summary. |
| United Kingdom | 5% of global creator spending in 2025; 92.8% of UK respondents in Kolsquare/B2B International expected influencer spend to rise. | Strong adjacent market; spend growth is not product intent. |
| Germany | 4% of creator spending; 89.3% of surveyed respondents expected spend to rise. | Strong adjacent market; survey is not a tool-buyer survey. |
| France | 2% of creator spending; 87.4% expected spend to rise. | Established creator market; not proof for the proposed workflow. |
| Canada | 2% of creator spending in the Madison & Wall report summary. | Material creator market; the exact software category is not measured. |

Sources: [The Media Leader — global creator economy](https://uk.themedialeader.com/global-creator-economy-forecast-to-grow-at-double-the-rate-of-total-ad-market/) (accessed 2026-12-20); [Kolsquare 2026/2027 study](https://www.kolsquare.com/en-us/free-resources/the-future-of-influencer-marketing-2026-2027) (2026; 1,123 marketing decision-makers across France, Spain, Italy, Germany, UK, Nordics and Benelux). Kolsquare's country-specific table includes France, Germany, UK, Spain and Italy, while its aggregated Europe result is not a substitute for five-market product-demand proof.

The Paris Creator Week / BNP Paribas report also ranks creator-economy market values across the US, China, Canada, Germany, India, UK and France, but some advertiser-spend country splits are modeled using a global ratio. Do not treat those estimates as direct software demand: https://www.pariscreatorweek.com/ (report publisher landing page; accessed 2026-12-20).

**Gap in research:** Google Trends country-by-country comparison and search-volume data for the proposed product phrase are not yet available in a reliable extract. Do not claim five-country search demand. Before a commercial go decision, run a repeatable Google Trends comparison for "UGC agency software", "creator content management", "UGC deliverables", "influencer campaign management" and related terms in US, UK, Canada, Germany and France, save the chart/data and record the period. This is a remaining research item, not a blocker to a local prototype.

## 3. Forty opportunity screen

This is a screened opportunity map, not 40 fully qualified businesses. "Evidence" links indicate a real product, manual service, workflow description or complaint in the surrounding problem family. A row is not a claim that a buyer will pay us.

| # | Opportunity | Evidence/source class | Initial disposition |
|---:|---|---|---|
| 1 | UGC brief-to-package reconciliation | Twirl manual QA; UGC Humans manifest; community complaints | **Prototype candidate; high risk** |
| 2 | UGC hook/body/CTA variant counter | UGC Humans drop manifest | Feature of #1, not standalone |
| 3 | Raw-footage and edited-cut completeness check | Creator brief handoff template | Feature of #1 |
| 4 | Caption/transcript sidecar pairing | Creator brief handoff template | Feature of #1 |
| 5 | Video aspect-ratio and duration audit | Twirl manual QA; paid Upwork QC | Feature of #1; TakeCheck competitor |
| 6 | Creator file naming / folder policy audit | DansUGC delivery handoff template | Feature of #1 |
| 7 | Creator usage-rights expiry register | Creator Offload / UgcModels | Reject as standalone; strong incumbents |
| 8 | Creator payment and deliverable reconciliation | Insense / AgencyUGC workflow | Revisit only with specific accounting gap |
| 9 | UGC revision-scope change log | Reddit scope-confusion threads; brief templates | Possible service, but workflow software crowded |
| 10 | Multi-creator campaign slot allocation | UGC Humans drop guide | Feature of #1 |
| 11 | Video file technical QC reports | Upwork $25–$85 QC service; TakeCheck | Reject generic QC clone |
| 12 | Local ZIP/folder package integrity audit | PackCheck $19 / Packcheck $8 | Reject generic package validator |
| 13 | Creator video clip sorting | ClipGauge | Saturated / discontinued local utility |
| 14 | Agency proofing and approval timeline | ContentWorkflow; Screendragon | Incumbents; not MVP |
| 15 | White-label creator submission portal | Creator Offload | Incumbent feature; too broad |
| 16 | Creator rights CSV export | UgcModels $199/mo Scale | Existing product already sells this |
| 17 | UGC agency creator CRM | Creator Offload / CreatorIQ ecosystem | Too broad and crowded |
| 18 | Influencer campaign marketplace | Billo / Insense | Network-effect and operations burden; reject |
| 19 | Paid-ad creative rights renewal alerts | Creator Offload | Existing workflow feature |
| 20 | Creative brief-to-asset claim checklist | Creator QA checklists / Twirl | Semantic/manual review; subjective and crowded |
| 21 | Generic CSV cleanup | RowProof and many free validators | Reject; generic and easy to prompt |
| 22 | Google Merchant product-feed validator | Google Merchant feed checker tools | Reject; many free tools and paid Shopify apps |
| 23 | Marketplace payout reconciliation | Taxomate, Link My Books, Fincile; Upwork spreadsheet service | Reject; direct alternatives |
| 24 | Shopify inventory mismatch report | Inventory/feed apps | Crowded; needs deep integrations |
| 25 | Etsy/Amazon fees reconciliation | Marketplace accounting tools | Direct incumbents; marketplace API dependency |
| 26 | KDP PDF interior preflight | PreviewBound, KERF, free checkers | Reject; exact free and paid alternatives |
| 27 | Print-ready cover bleed/spine audit | KERF / free print checkers | Reject; exact competing tools |
| 28 | PDF document accessibility preflight | PDF/UA validators and Acrobat ecosystem | High standards burden; established tools |
| 29 | Subtitle timing/format audit | Media QA tools and subtitle editors | Crowded; potential localization niche only |
| 30 | Localization screenshot overflow QA | Loqalit, Applitools, WPML PTC | Reject generic visual QA |
| 31 | Website migration redirect audit | Site crawler and SEO audit products | Crowded; requires crawler/data |
| 32 | Broken-link audit for technical docs | Link checkers and CI tools | Existing free open source tools |
| 33 | Google OAuth scope preflight | OAuthPreflight and ScopeTrace | Reject; direct competitor |
| 34 | MCP server/tool compliance testing | MCP Inspector, MCPJam and related QA tools | Reject broad MCP testing |
| 35 | Webhook delivery inspection/replay | Existing webhook tunnels and inspectors | Crowded developer tooling |
| 36 | SCORM package validation | Multiple LMS/SCORM validators | Reject generic validator |
| 37 | SCIM provisioning connector test | Open-source and commercial SCIM test tools | Narrow but too technical for initial evidence |
| 38 | DMARC aggregate report analyzer | DMARC analyzers and OSS viewers; Fiverr setup | Reject; entrenched free OSS and paid products |
| 39 | SPF/DKIM/DMARC audit report generator | Fiverr services and DMARC platforms | Service signal exists; generic tool crowded |
| 40 | API/OpenAPI breaking-change auditor | Existing schema diff and API testing tools | Crowded developer market |
| 41 | Invoice-to-payout reconciliation for freelancers | Fiverr/Upwork and accounting products | Revisit only for specific platform-specific problem |
| 42 | Supplier metadata/asset package audit | File metadata services and package validators | Possible vertical, but no defined buyer evidence yet |
| 43 | Image creative dimension/variant audit | Ad creative utilities | Many free validators; reject |
| 44 | Video delivery technical-spec profiles | Delivery Spec Validator and TakeCheck | Reject generic validator |
| 45 | Brand asset license/expiry tracking | DAM and UGC rights platforms | Existing products; high data burden |

Selected source examples for rejected ideas:
- CSV and product feeds: https://www.merchantutil.com/en/google-shopping-feed-validator ; https://apps.shopify.com/feed-doctor-3 ; https://www.technsols.com/tools/product-feed-validator/
- Marketplace payouts: https://taxomate.com/pricing ; https://apps.shopify.com/linkmybooks ; https://www.getfincile.com/ ; https://www.upwork.com/services/product/development-it/a-clean-excel-workbook-reconciling-sales-payouts-and-fees-2131549430135426030
- KDP/PDF: https://www.previewbound.com/ ; https://norticussoftware.com/kerf/ ; https://pdfdocpreflight.com/ ; https://chromewebstore.google.com/detail/kdp-preflight-%E2%80%94-pdf-check/mlnkbeccmaejjchbdkcbhaneokmpgkbe
- DMARC: https://www.dmarcsimple.com/pricing/ ; https://github.com/goetchstone/dmarc-analyzer ; https://github.com/cry-inc/dmarc-report-viewer
- Localization QA: https://www.loqalit.com/for/product-teams ; https://ptc.wpml.org/documentation/ptc-visual-qa/ ; https://applitools.com/solutions/localization-testing/
- OAuth and MCP: https://oauthpreflight.com/ ; https://github.com/yqyq-ai/takecheck (media QA); https://github.com/modelcontextprotocol/inspector ; https://mcpjam.com/
- Video/package QA: https://pypi.org/project/takecheck/ ; https://tiny-forge-labs.itch.io/packcheck ; https://abelia-azluck.itch.io/packcheck

## 4. Top three finalists

Scores are directional, 1 = weak, 5 = strong. Competition risk and technical risk are scored inversely (5 = lower risk).

| Criterion | Weight | A: UGC manifest reconciliation | B: Custom-profile video QC | C: Creator rights / delivery ledger |
|---|---:|---:|---:|---:|
| Pain/frequency | 15% | 4 | 3 | 4 |
| Evidence of money spent | 15% | 4 | 4 | 5 |
| Free reachability | 10% | 3 | 3 | 3 |
| Distinct wedge | 15% | 3 | 2 | 2 |
| 3-week MVP fit | 10% | 4 | 4 | 3 |
| Near-zero variable cost | 10% | 5 | 5 | 5 |
| Global portability | 10% | 5 | 5 | 5 |
| Low competitor/technical risk | 10% | 2 | 1 | 1 |
| Low support burden | 5% | 4 | 4 | 2 |
| **Weighted directional score / 5** | **100%** | **3.70** | **3.30** | **3.45** |

### Finalist A — UGC brief-to-package reconciliation

1. **One-line idea and wedge:** A local desktop-like web tool that takes a campaign delivery manifest and flags which creator files are missing, mismatched, duplicated, ambiguously named or outside declared technical specs.
2. **Buyer/JTBD:** When an agency producer receives a large creator drop, they need to reconcile every agreed slot against real assets before client review, so the account lead can report exactly what is incomplete without opening every file manually.
   - Functional: match brief slots to files and prove package completeness.
   - Emotional: avoid the stress of discovering missing variants after client handoff.
   - Social: look organized and reliable to brand clients.
3. **Problem in public language:** UGC deliverables can involve several hooks, multiple cuts, b-roll, raw files and extra screen recordings; public creator threads show scope misunderstandings. See https://www.reddit.com/r/UGCcreators/comments/1ow2x01/accepted_a_ugc_deal_realized_too_late_that_the/ and https://www.reddit.com/r/UGCcreators/comments/1tydxzu/how_best_to_follow_up_on_unpaid_work/.
4. **Alternatives:** Drive/Dropbox folders, spreadsheets, manual checklists, Creator Offload, AgencyUGC, Insense, Frame.io and custom QC freelancers. Existing UGC platforms organize the workflow and checklist; generic local package checkers inspect file presence; TakeCheck checks media QC. We are testing the narrow bridge between brief slots and a delivered package.
5. **Evidence table:**

| Claim | Source | Signal strength |
|---|---|---:|
| Deliverable bundles have multiple content types/variants and handoff fields | UGC Humans drop guide; DansUGC brief handoff | 4 — repeated workflow detail |
| Agencies pay for briefs, delivery tracking, QA and rights workflows | Creator Offload $29/$239; AgencyUGC $49–$499 | 1 — paid adjacent tools |
| Buyers spend on human technical QC | Upwork QC $25/$55/$85 tiers | 1 — paid service, adjacent not exact |
| Manual QA checks asset count, formats, raw/edit files, hooks and CTAs | Twirl QC workflow | 4 — manual operational process |
| Scope disagreements occur in creator work | Public Reddit creator threads | 4 — repeated complaints, anecdotal |
| Local package QA competitors exist at low one-time prices | PackCheck $19 and Packcheck $8 | 1 — direct disconfirming paid alternatives |
| Local video QA exists as open source | TakeCheck MIT | 1 — strong substitute for technical QC component |

6. **Search demand:** no trustworthy keyword-volume estimate for this exact workflow. Market proxy only: creator economy spend is reported across US, UK, Germany, France and Canada; Kolsquare surveyed seven European markets. Before claiming search demand, compare query interest in US, UK, Canada, Germany and France. No fabricated monthly volume.
7. **Competitor table:**

| Product | Observed price | Audience / strength | Gap relative to experiment |
|---|---:|---|---|
| Creator Offload | $29/mo Solo; $239/mo Agency, annual billing | UGC management, briefs, creator portal, manual QA, rights, approvals | Public feature list emphasizes checklist/workflow; package-to-slot automated technical reconciliation is not explicitly advertised |
| AgencyUGC | $49/mo monthly Starter; plans through $499 | UGC agency briefs, deliverables/revision tracking and workspaces | Tracking is not evidence of automatic local media package validation |
| Insense | $800/mo Agency plan; creator cost separate | UGC/influencer campaigns, creator marketplace and service | Broad platform, much heavier than a single reconciliation task |
| TakeCheck | MIT open source / local CLI | Video technical QA: frame rate, duration, frozen/blank/flicker frames, etc. | Does not define campaign slot mapping or complete multi-file UGC bundle reconciliation in its published feature description |
| PackCheck | $19 one-time | Local folder/ZIP bundle completeness and duplicate checks | Very direct substitute; generic package QA is not a viable wedge |
| Packcheck | $8 one-time | Local offline package integrity and duplicate candidates | Further commoditizes generic package checking |
| Upwork VIREXA service | $25–$85 per single-video QC project | Human video technical QC and report | Service can follow custom specs but appears per-video, not a reusable UGC drop manifest |

8. **Pricing hypothesis:** $29/month Solo (single brand/low campaign volume) and $79/month Agency (multi-client profiles and batch manifests). This is not validated. Benchmarks are Creator Offload, AgencyUGC and Insense. A free local prototype should be used first; charge only after agencies repeat the workflow. Payment setup is deferred by owner instruction.
9. **Revenue math (assumption, not forecast):**
   - Day 60 target: 2 agencies × $79 = $158 MRR. At an assumed 1% qualified-visit-to-paid rate, 200 qualified landing visits are needed. This is an experiment target, not a prediction.
   - Month 6 target: 10 agency accounts × $79 = $790 MRR. At 1%, 1,000 qualified visits over six months are needed.
   - Acquisition can be attempted through direct, personalized outreach to UGC agencies; helpful teardown content on UGC deliverable manifests; participation in agency/creator operations communities; and SEO pages for concrete package-check templates. No traffic is yet demonstrated.
   - Churn/LTV are unknown. A monthly workflow tool would need repeated use on every campaign. Support should be limited to importing a manifest template and explaining a rule; custom manual audits would destroy margins.
   - Payment fees are unknown because provider selection is deferred.
10. **First 100-customer distribution:** the first 100 are not assumed to be easy. Build a list of agencies using public business contacts, target operations/production leads, show a short before/after package audit using synthetic assets, publish a useful free UGC deliverables checklist, and seek workflow discussions in communities only where promotion rules permit. Do not automate spam or scrape private data.
11. **MVP scope:** define 5–8 deliverable slot types; import a simple CSV/JSON manifest; drop a ZIP or folder; parse media metadata locally; deterministic file-to-slot matching using user-editable filename patterns; missing/duplicate/ambiguous/out-of-spec statuses; downloadable HTML/CSV audit report. No AI content judging, creator CRM, payments, hosted accounts, video upload or storage.
12. **Top risks:** agencies may already solve this in Creator Offload/AgencyUGC; package checkers can be adapted; naming may be too inconsistent for reliable matching; browser media parsers may be slow; media inspection may not infer semantic content. Test with real anonymized package structures, editable matching, synthetic file fixtures and interviews that ask what users did last week—not whether they like the idea.
13. **Pre-mortem:** agencies regard this as an occasional checklist, not a separate product; file naming is too inconsistent; existing workflow tools add the feature; generic package validators undercut pricing; outreach fails to reach ops decision-makers.
14. **Disconfirming evidence:** PackCheck and Packcheck directly validate that generic local package verification is already sold cheaply; TakeCheck is a local free substitute for video technical QC; Creator Offload already provides content QA and asset workflows. If a buyer says these tools already cover the job, kill the idea.
15. **Decision:** **prototype only / revisit after validation**. Confidence low-to-medium. Do not build a full SaaS or brand system until at least three qualified agencies agree to test a real package and the package-to-manifest wedge proves better than their existing workflow.

### Finalist B — custom-profile video technical QC report

- **Buyer:** freelance editors, small post-production shops and agencies delivering per-client technical specs.
- **Evidence:** Upwork video QC service offers $25/$55/$85 per job; TakeCheck provides free local checks; Delivery Spec Validator offers local technical checks. This implies a paid service market but strong free competition.
- **Wedge hypothesis:** reusable, per-client technical profiles and batch reports for mixed deliverables, with explainable, timestamped findings.
- **MVP:** load profile, inspect local video files, compare measured metadata, export report.
- **Risks:** TakeCheck and FFmpeg-based workflows already meet most deterministic checks; high technical bar; a generic tool is easy to copy.
- **Decision:** no-go as a standalone; keep the necessary metadata engine as a component of A.

### Finalist C — creator rights and delivery ledger

- **Buyer:** UGC agencies with multiple brands and hundreds of creators.
- **Evidence:** Creator Offload and UgcModels price usage-rights management, exports and reminders; Creator Offload includes rights tracking and expiry alerts.
- **Wedge hypothesis:** portable rights-and-asset CSV reconciliation across existing cloud folders.
- **MVP:** CSV import, rights fields, expiry report, assets references.
- **Risks:** rights management already an advertised paid feature; legal accuracy and data governance burden; recurring updates create support.
- **Decision:** no-go as a standalone; a rights document can be linked in the manifest later, but do not implement rights interpretation.

## 5. Pass/fail gates

| Gate | Result | Evidence / next action |
|---|---|---|
| Painful repeated workflow | Partial pass | Manual QC checklists and creator scope complaints exist; need buyer confirmation |
| Existing spend/time | Pass for adjacent workflows | Creator workflow software and manual QC services are paid; not exact product validation |
| Free reach to first 100 | Partial | Specific channels identified; traffic not demonstrated |
| MVP under 3 weeks | Likely pass | Local manifest importer, file metadata and report is constrained; must validate technically |
| Near-zero marginal cost | Pass for local processing | No API or cloud processing; user device handles files |
| Real wedge | Unproven | Brief-slot mapping vs generic folder/video QA must be tested |
| Legal/ethical | Conditional pass | Only user-selected media, no platform scraping, no creative/rights verdict |
| Revenue math realistic | Unproven | 200 qualified visits for day-60 target is an assumption |
| Support manageable | Likely pass | Only if manifest schema is simple and user-editable |
| Global | Adjacent demand across multiple markets; exact product demand unproven | Five-market demand study required before go |

## 6. Validation thresholds — do not move the goalposts

For the prototype stage:
- **Continue to a paid pilot test** only after at least 3 qualified UGC agencies provide real or safely anonymized package examples and confirm the report catches issues they currently find manually.
- **Kill or pivot** if fewer than 3 agencies from 30 targeted, qualified conversations will share a sample package or schedule a short workflow test.
- **Kill** if the prototype cannot correctly reconcile at least 95% of a known labeled test manifest on a bounded sample, or creates more than 5% false missing/incorrect matches.
- **Paid validation target:** after the owner approves and publishes the offer, aim for at least 2 paid pilots from 100 qualified visits at the proposed price. This is a pre-registered experiment, not a claimed conversion benchmark.
- No broad feature build before these gates. The public post and pre-sale are not published by the agent.

## 7. Research sources and dates

Sources were checked 20 December 2026 unless a publication date is separately given:
- Creator Offload pricing/features: https://www.creatoroffload.com/status
- Creator Offload workflow: https://www.creatoroffload.com/
- AgencyUGC pricing: https://agencyugc.com/pricing
- Insense pricing: https://insense.pro/pricing
- Insense managed-service pricing: https://insense.pro/managed-service-pricing
- Billo CreativeOps and managed service: https://billo.app/blog/how-billo-pricing-works/
- Twirl UGC quality control: https://www.usetwirl.com/post/ugc-quality-control-what-happens-before-content-is-delivered
- UGC Humans drop manifest: https://ugchumans.com/blog/ugc-drop-guide
- DansUGC delivery handoff: https://dansugc.com/blog/ugc-drop-brief-template
- Reddit creator scope example: https://www.reddit.com/r/UGCcreators/comments/1ow2x01/accepted_a_ugc_deal_realized_too_late_that_the/
- Reddit revisions/raw footage example: https://www.reddit.com/r/UGCcreators/comments/1tydxzu/how_best_to_follow_up_on_unpaid_work/
- Reddit multi-video campaign discussion: https://www.reddit.com/r/UGCcreators/comments/1x3megg/ugc_videos/
- Upwork video QC service: https://www.upwork.com/services/product/video-audio-professional-video-qc-and-a-detailed-technical-report-2131191332919627663
- PackCheck $19: https://tiny-forge-labs.itch.io/packcheck
- Packcheck $8: https://abelia-azluck.itch.io/packcheck
- TakeCheck: https://pypi.org/project/takecheck/ and https://github.com/yqyq-ai/takecheck
- Madison & Wall creator market summary: https://uk.themedialeader.com/global-creator-economy-forecast-to-grow-at-double-the-rate-of-total-ad-market/
- Kolsquare 2026/2027 study: https://www.kolsquare.com/en-us/free-resources/the-future-of-influencer-marketing-2026-2027
- CreatorIQ report: https://www.creatoriq.com/hubfs/2025-26%20State%20of%20Creator%20Marketing/CreatorIQ-StateofCreatorMarketing2025-2026.pdf
- Fiverr metadata work: https://www.fiverr.com/raymond_smith7/do-metadata-editing-and-data-extraction-for-images-document-audio-and-video
- ClipGauge: https://clipgauge.com/
- Delivery Spec Validator: https://www.deliveryspecvalidator.com/
