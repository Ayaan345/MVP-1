# Legal launch review — ReelManifest

**Status: draft policy pages implemented; paid launch is not legally cleared.** These documents describe the current application and are not a substitute for advice from a lawyer qualified in the jurisdictions where the operator and customers are located.

## Pages added

- `/pricing.html` — $29 USD one-campaign pilot price test; states there is no online checkout or recurring billing.
- `/terms.html` — scope, user obligations, content permissions, disclaimers, liability, governing law and paid-order identity requirements.
- `/privacy.html` — account data, cloud-saved manifest data, local media boundary, providers, retention, rights and privacy request route.
- `/refunds.html` — unused pilot, cancellation, material failure, duplicate/unauthorised payment and statutory-rights treatment.

## Blocking owner tasks before accepting money or broad account signups

1. **Identify the contracting provider.** Insert the actual full legal name (individual or registered entity), business/registered postal address, country of establishment, and entity/registration/tax details if applicable. A product name is not the seller.
2. **Publish a monitored contact.** Add a real support/legal/privacy email and postal address to every policy page. Test that the mailbox is monitored and that requests can be verified and answered. Do not use a placeholder or an address not intended for support.
3. **Have a qualified lawyer review these pages.** Confirm consumer/B2B status, terms acceptance, liability limits, cancellation rights, tax wording, governing law/forum, privacy notice, retention and cross-border data transfer wording. Confirm Pakistan/Sindh obligations and the laws of every customer territory actively targeted.
4. **Map subprocessors and transfers.** Confirm the current Supabase and Vercel data-processing terms, subprocessors, security/log retention, cross-border transfer mechanism and whether a customer DPA is required. Keep this list current.
5. **Implement account deletion.** The application currently permits deleting saved briefs but does not provide self-service deletion of the Supabase Auth account. Create a secure verified deletion/request process and document completion/backup retention.
6. **Set a real retention schedule.** Decide how long auth records, support correspondence, order/invoice records, technical logs and backups are kept, and implement deletion/archival controls where under operator control.
7. **Payment operations.** Before taking a pilot payment, issue an order with seller identity, scope, date, currency, all applicable taxes/fees, final amount, payment channel, delivery terms and refund contact. Do not enable subscriptions until billing, cancellation and entitlement enforcement exist.
8. **Customer data handling.** Establish a process for agency instructions, permission to inspect files, creator/client personal data, security incidents and deletion requests. Do not accept a client's media or personal data into a cloud workflow; this app is local-first.

## Facts used in the policy wording

- Selected media, filenames, extracted metadata, assignments, reports and trial timer values are processed or generated in-browser and are not sent to the Supabase database.
- Account authentication and optional cloud-vault storage use Supabase. Only a campaign name and validated manifest are saved when the user explicitly requests it. The Supabase project is configured in the EU West (London) region.
- The website is hosted by Vercel. Provider infrastructure may process operational/security request information.
- There is no Stripe/payment integration, subscription enforcement, product analytics SDK, advertising tracker or in-app account-deletion flow.
- The UI supports deleting individual saved campaign briefs. Accounts are individual; there are no team workspaces.

## Jurisdiction warning

A Pakistan-based operator may have obligations under applicable Pakistani and provincial laws, and cross-border customer targeting can trigger additional rules. The European Commission states that GDPR may apply to a non-EU business offering goods or services to people in the EU or monitoring their behaviour there. Obtain advice on the actual operator, customer geographies and data flows; do not assume that EU-region hosting alone decides GDPR applicability.

Do not mark this task complete until the provider identity/contact are filled, legal review is signed off, and the payment/refund process matches what the pages promise.


## Signup acknowledgement

Account creation requires an unchecked-by-default acknowledgement of the Terms of Service and Privacy Policy. The signup request sends document versions and an acceptance timestamp as Supabase Auth user metadata. This is useful context but **not an immutable audit trail**; do not claim it is tamper-proof legal evidence. A stronger consent-evidence workflow would require a server-controlled append-only record and legal review.
