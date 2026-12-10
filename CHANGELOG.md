# Changelog

## 2.9.34 - 2026-12-10

- Add a unified controller catalogue lifecycle for products, services and
  external datasets. Publish or update from Ocean DDOs or prepared catalogue
  entries, manage the complete list of access services for each dataset, and
  withdraw datasets together with their access services. The SDK selects the
  tenant route and verifies the gateway receipt. Import `CatalogueKind` to
  select a dataset, product or service.

- Replace controller wallet and onboarding documentation wrappers with direct
  SDK calls, explicit input provenance and an authorized operation result.
- Show clinical Bundle editing directly, separating the returned edited
  Bundle from the subsequent authorized persistence flow.


- Expose organization-employee reactivation through the controller facade,
  preserving the suspended employee's technical identity and assigned licence.
- Re-authenticate the optional professional live-E2E subject cleanup as the
  controller DID returned by registration, so the release gate proves the
  owner authorization boundary instead of attempting lifecycle writes with a
  professional token.
- Document and prove section-scoped clinical-summary reads: application
  `filterSections` is intersected with SMART authorization, returned
  `Composition.section`/`BundleReader` getters expose the disclosed set for
  missing-permission UX, and direct or transitive authorized
  `DocumentReference` graph members remain distinct from unrelated
  Communication attachment/index wrappers.
- Expose the canonical subject-scoped `Communication` participant search on
  `IndividualMemberSdk`, matching the personal and controller actor facades so
  an authorized caregiver can use the same durable service conversation.
- Expose the professional wallet's confidential-storage adapter only for the
  lifetime of an authorized server-side opening, allowing product BFFs to
  protect rebuildable per-profile channel materializations with the same
  wallet custody as other confidential profile documents.
- Preserve `selectedSubjectDid` separately from the governed SMART transport
  subject in resolved personal sessions, so BFF routes can authorize the exact
  card the user selected without confusing its public alias with another
  subject.

- Allow server-owned professional profile enrollment to use either an
  activation code or the portable employee authorization URN. The sector stays
  in `routeContext`; the exchange and DCR helpers keep the resolved licence code
  inside the gateway token instead of returning it to the portal.

- Preserve rejected asynchronous submit responses as `GatewaySubmitError` and
  stop before polling, so an original `401`, `403`, `409` or `5xx` and its
  `OperationOutcome` cannot be hidden by a secondary response-endpoint `404`.
- Make the live organization-controller lifecycle usable against protected
  remote gateways: authenticate onboarding and credential reissuance with the
  controller ID token, keep the signed VP for tenant administration, avoid
  remote host teardown, and recover/purge a tenant left by an interrupted run.

## 2.9.28 - 2026-09-30

- Consume `gdc-common-utils-ts@2.9.26` and `gdc-sdk-core-ts@2.9.12` so tenant
  disable, enable and purge select the exact registered hosted tenant DID.
- Expose the high-level activation-response reader used to obtain that DID;
  callers no longer reconstruct it from domains, tenant aliases or sectors.
- Extend the live organization-controller lifecycle journey to carry the DID
  returned by registration through disable and purge.

## 2.9.27 - 2026-09-29

- Keep every generated public declaration on the `gdc-sdk-core-ts` package
  root. Clean consumers no longer need the unpublished internal
  `gdc-sdk-core-ts/polling-model.js` path to compile the individual-member
  facade.

## 2.9.26 - 2026-09-29

- Align direct and SDK Core dependencies on `gdc-common-utils-ts@2.9.25` and
  consume `gdc-sdk-core-ts@2.9.11`, preventing clean Node SDK installations
  from loading two incompatible Common Utils versions.
- Expose every registered typed clinical entry editor from the Node SDK root
  and document the read-only `BundleReader` to detached `BundleEditor` handoff
  for FHIR-style and JSON-API-style received Bundles.
- Consume `gdc-common-utils-ts@2.9.25`, which adds the reader-to-editor clone,
  positional reopen and missing employee organization getters while enforcing
  scalar getter/setter symmetry across all typed resource editors.
- Export the typed allergy, medication, immunization and observation entry
  editors from the Node SDK root, including the canonical allergy reaction
  severity values. Applications can use the standard getters and setters
  without private claims or deep imports into shared packages.
- Omit the optional `lockedUntil` field when a successful PIN unlock clears a
  profile lock, and when a failed attempt has not yet reached the lock
  threshold. Persistent store adapters therefore receive records without
  `undefined` optional values during personal or subject-scoped wallet unlock.

- Let a dedicated BFF configure its healthcare sector once, derive the FHIR
  resource type from the canonical claim, and request a complete frontend-ready
  `codeToDisplay` map without concatenating the coding system and code value.
- Consume `gdc-common-utils-ts@2.9.20`, whose allergy manifestation editor
  accepts the coding system and code value as separate typed arguments.
- Add a server-only terminology client that resolves a governed ValueSet from
  a canonical claim, keeps English and localized displays explicit, and never
  exposes the terminology service token to browsers.
- Add pluggable and in-memory ValueSet page caches with exact locale,
  jurisdiction/version, claim and pagination keys, including stale-page and
  English-snapshot fallback for temporary terminology outages.
- Consume `gdc-common-utils-ts@2.9.19` and explicitly expose the canonical
  `AllergyIntolerance.manifestation` claim for typed callers.
- Preserve a personal subject's public card alias in the account directory
  while binding SMART exchange and scopes to the canonical private individual
  DID registered by DCR. The alias is accepted only when both identities were
  already present in the trusted enrollment grant; represented subjects are
  never rewritten.
- Ignore locally packed npm tarballs so release verification artifacts cannot
  be staged accidentally.
- Add `getDocumentAttester()` to opened individual-controller sessions so new
  section/document writes place the selected relationship explicitly in that
  document. Keep the previous opened-facade default as a compatibility path,
  so existing integrations continue to run unchanged.
- Define the individual-controller `cruds` scope in the end-to-end guide with
  canonical `buildScopeSmartCompositionAccess(...)`, while the former helper
  name remains available from `gdc-common-utils-ts` as a deprecated alias.
- Pin `gdc-common-utils-ts@2.9.18`, whose root barrel exposes the documented
  healthcare-section, secure-identifier and individual-DID symbols.
- Add actor-first personal profile sessions: one PIN unlocks one registered
  wallet, the encrypted directory refreshes every exact authorized subject,
  and later card selection exchanges subject-scoped SMART authorization
  without creating another wallet or asking for the PIN again.
- Let authenticated application backends explicitly save a nameless
  human Individual Organization as an owner-private, cardless draft when a
  valid `Person.birthDate` was captured. `draft_saved` never requires an Offer,
  Order confirmation, public subject identity or active profile. Return its
  typed private Organization UUID as `draftId` so BFFs do not inspect Bundle
  internals, and fail closed when GW omits that identifier.
- Include owner-private nameless drafts in the authenticated owner directory
  with typed lifecycle status, birth date and missing fields, while continuing
  to exclude foreign-owner and invalid nameless active records.

## 2.9.16 - 2026-09-13

- Teach Node/BFF callers to pass terminology `codeSystem` and `codeValue`
  separately while preserving the existing compact FHIR token form.

- Trace every self-managed individual enrollment input back to its verified
  login, persisted BFF profile, validated route, registration/Order result or
  deployed OAuth/DCR configuration in the end-to-end 101. Clarify that
  `clientName` names the OAuth application rather than the subject/device,
  `redirectUris` are real registered callbacks, and the controller actor comes
  from `registration.identity.controllerActorDid`.
 - Make `listOwnedIndividualOrganizations(...)` and the corresponding directory
   types the canonical owner-scoped API. The historical `Family` names remain
   deprecated aliases so existing consumers keep working.
- Deprecate `importIpsOrFhirAndUpdateIndex(...)` and its direct Composition
  helper/port surfaces without changing their runtime behavior. New document
  and section writes use the existing Communication-backed
  `updateClinicalSummary(...)` and `updateSubjectSection(...)` facades.
- Pin `gdc-common-utils-ts@2.9.15` and `gdc-sdk-core-ts@2.9.10` so individual
  member DIDs expose only the canonical `multibase` discriminator while the
  controller remains bound to the exact licensed contact.
- Require the standalone individual profile and controller-to-professional live
  journeys to enroll the canonical member DID returned by registration before
  clinical, consent or lifecycle work, and target only the returned subject DID.
- Default the clean full-cycle gate to the canonical
  `custom/vet-gw-clinic-booking` GW VET checkout with `connect-ica-ts`; paired
  explicit GW/ICA overrides remain available for later CORE/product promotion.
  Its default process configuration is the checked-in local demo example, so
  the gate cannot inherit staging network mode or omit the host identifier type.
  Connect ICA receives an explicit local `did:web` authority and may download
  its official known certificate roots so the signed-PDF verification is real.
- Resolve the live route, selected GW ICA route and Connect ICA supported
  jurisdictions from the same explicit jurisdiction, preventing a product
  environment file from silently changing only one side of the E2E boundary.
- Expose the authenticated owner-scoped individual Organization directory,
  including each returned `resourceId`, alternate name and lifecycle claims.
  This permits operators to review a local label prefix and then call the
  existing disable-before-purge lifecycle without an unscoped server scan.
- Prove hosted operational DID alias binding with executable resolver tests;
  the release suite no longer leaves those security contracts as TODO tests.
- Reject HTTP 409 from live activation success assertions, so an expected
  conflict cannot make a nominal end-to-end journey appear successful.
- Let the clean live-product wrapper load an explicit ICA environment and
  override the selected GW ICA jurisdiction, allowing the same neutral SDK
  gate to exercise isolated product stacks without embedding product policy.
- Complete real self-controller DCR enrollment in the profile-runtime and
  individual-lifecycle live journeys and retain the verified owner-contact
  token for cleanup; cleanup now targets the exact subject DID returned by
  registration.

## 2.9.13 - 2026-09-10

- Fail closed when a live test overrides only GW or only ICA, preventing a
  product gateway from being tested accidentally against the generic ICA.
- Derive and return the canonical contact-bound `controllerActorDid` from the
  exact registered individual UUID and verified controller email/telephone;
  self-enrollment now sends that member DID as both DCR actor and profile while
  retaining the individual subject DID as the sole allowed subject.
- Exercise registration, Order and real encrypted DCR consecutively in the
  local full-cycle E2E, and type-check the documented common-utils barrel
  imports for `HealthcareSummarySections`, `SecureIdTypesIndividual` and the
  individual-member DID builder.
- Make that no-skip local full-cycle wrapper a mandatory `prepublishOnly` gate
  so a green mocked unit suite cannot publish the SDK without exercising GW.
- Let applications pass the high-level individual-onboarding editor draft
  directly to `registerIndividualOrganization(...)`; the SDK owns the GW
  Bundle, KYC boundary and certificate-signed PDF attachment translation.
- Keep the controller/RESPRSN UUID distinct from the signer certificate serial,
  and keep registration separate from Order, enrollment, profile opening and
  later author/attester selection.
- Add separate high-level enrollment for a represented subject: the controller
  DID owns the wallet/DCR profile while the registered subject DID remains the
  only authorized clinical subject.
- Bind each actor-first personal card selection to the exact directory role and
  governed RelatedPerson attester while retaining one PIN, seed and DCR client
  across self, controller and caregiver/member relationships.
- Require `subjectAlternateName` at registration only when signed PDF evidence
  cannot supply it, and document a simple post-login allergy write using the
  high-level `BundleEditor` plus the protected default profile attester.

## 2.9.12 - 2026-09-10

- Make `Organization.owner.identifier.value` the stable principal-controller
  identity emitted during individual registration and reused by the automatic
  `RelatedPerson/RESPRSN` assignment.
- Add SDK-owned `enrollSelfIndividualController(...)`; portals pass the typed
  registration and Order results unchanged and never construct an attester or
  parse standardized claims.
- Expose `getAttesterUriForDocs()` only after the enrolled profile has been
  unlocked and opened, while preserving existing stored profile attesters.
- Make `Organization.owner.identifier.value` a canonical UUID supplied by the
  caller or generated once by the SDK, never an email/telephone-derived URN.
- Let the `IndividualControllerSdk` facade returned by
  `openIndividualController(...)` apply its protected RESPRSN attester by
  default to `updateSubjectSection(...)`; standalone facades still fail closed
  unless an explicit authorized attester is supplied.

## 2.9.11 - 2026-09-10

- Expose the automatic principal controller assignment under the explicit
  `controllerRelatedPersonIdentifier` name while retaining
  `controllerAssignmentIdentifier` as a deprecated compatibility alias.
- Separate individual-controller enrollment, unlock and profile opening in the
  end-to-end 101 and type-checked snippets; the combined helper is no longer
  taught as the normal integration path.
- Show concrete example shapes for the RelatedPerson `urn:uuid`, activation
  code, actor DID, persisted profile id and short-lived base64url session id.

## 2.9.10 - 2026-09-10

- Return the principal controller `controllerAssignmentIdentifier` beside the
  activation code from individual Organization Order confirmation, derived
  exclusively from the automatic RelatedPerson `resource.meta.claims` entry.
- Remove the circular pre-enrollment RelatedPerson ingestion/search from the
  copyable individual-controller flow. GW owns the primary owner assignment;
  directory search remains for additional caregivers and members.
- Synchronize the end-to-end 101, focused provenance guide, README, tests and
  repository skill with the email/telephone-equivalent controller flow.

## 2.9.8 - 2026-09-08

- Make the individual-controller profile guide one sendable journey that
  separates one-time registration and enrollment from ordinary authenticated
  clinical writes.
- Explain the person, RelatedPerson/PractitionerRole assignment, owner,
  `Composition.author` and `Composition.attester.party` mappings for individual
  and professional profiles, including the deprecated DCR wire name.
- Guard the copyable clinical-write call against duplicated `subject`
  properties and keep the focused guide linked to the complete end-to-end 101.

## 2.9.7 - 2026-09-08

- Normalize high-level clinical creator bindings during profile enrollment so
  BFFs pass UUIDs and governed role codes without constructing URN or coding
  system literals; use `assignmentIdentifier` for the registered assignment.
- Preserve the closed personal authorship choice: individual-originated or
  dictated content uses the individual as author, member-originated content
  uses the RelatedPerson, and the RelatedPerson remains the attester.
- Document telephone section proposals as FHIR `preparation` until explicit
  member attestation advances them to `completed` or rejects them as
  `not-done`.
- Consume exact `gdc-common-utils-ts@2.9.10` and `gdc-sdk-core-ts@2.9.7`.

## 2.9.6 - 2026-09-08

- Complete the individual-controller BFF enrollment 101 with the exact
  member `actorDid`/`profileDid` and the stable person, RelatedPerson and
  licensed-individual UUIDs required by `clinicalCreatorBinding`.
- Keep raw DCR routing and JOSE packaging inside the SDK while documenting the
  high-level `registerIndividualOrganization` -> Order -> `enroll` handoff.

## 2.9.5 - 2026-09-07

- Add `matchPatientAtIndexProvider(...)` for IHE PDQm
  `POST Patient/$match`, returning the same FHIR search `Bundle` through FHIR,
  DIDComm plain and strict transport profiles.
- Keep the opaque subject-identifier hash at the Fabric boundary and send one
  FHIR `Parameters` resource to the provider, either directly or as the only
  DIDComm `body.data[]` entry.
- Consume exact `gdc-common-utils-ts@2.9.7` and `gdc-sdk-core-ts@2.9.5`.

## 2.9.4 - 2026-09-07

- Consume the published `gdc-common-utils-ts@2.9.5` and
  `gdc-sdk-core-ts@2.9.3` release contracts.
- Make branch closure, live-test ordering, interactive npm authorization and
  local tarball fallback executable policy without allowing an unpublished
  dependency to reach `main` or npm.

## 2.9.3 - 2026-09-07

- Add the explicit `registerIndividualOrganization()` API and result/input type
  names across the Node client and high-level facades; retain
  `startIndividualOrganization()` as a deprecated compatibility alias.
- Add one type-checked, high-level clinical-write 101 for the professional,
  individual-controller and individual-member loaded-profile flows, including
  external IPS import and authoritative summary readback.
- Make the individual subject/data owner, index-provider recipient,
  operational sender, protected author/attester and BFF-local profile account
  explicit without exposing SDK transport or wallet plumbing.
- Cross-link the wider end-to-end, BFF write, multi-actor provenance and SDK
  integration guides to the canonical copyable snippet, and remove ambiguous
  placeholder identities from those examples.
- Separate individual organization/index registration, Offer confirmation,
  managed wallet/DCR enrollment and profile opening in the end-to-end 101;
  the BFF consumes the returned `activationCode` directly without a
  `getLicense()` step.
- Keep the live lifecycle cleanup keyed by the exact legal-organization
  identifier submitted during registration rather than replacing it with an
  unrelated representative credential identifier.

## 2.9.2 - 2026-09-06

- Pin `gdc-sdk-core-ts@2.9.2` and retain `gdc-common-utils-ts@2.9.4` so the
  Node SDK installs one converged active-Consent and flat-claim contract.

- Require the shared active-Consent approval contract for professional and
  secondary-use authorization writes. Draft Consent remains confined to the
  separate Communication-carried permission-request flow and never grants
  access.

## 2.9.0 - 2026-09-05

- Use the jurisdictional CDS legal-organization URN as professional document
  author with its PractitionerRole as attester; use one RelatedPerson urn:uuid
  as both author and attester for member/controller-created content. Sender
  remains transport/audit evidence.
- Pass the complete protected `clinicalCreator` export into section updates and
  editable demo clones so BFFs never reconstruct provenance from `actorDid`.
- Add a numbered multi-actor aggregate IPS journey for an administrative import,
  controller and caregiver body-weight observations, provenance graph readback,
  and assignment-bound correction/deletion authorization.
- Synchronize public JSDoc, executable documentation contracts, README and
  repository skills with the corrected author/attester boundary.

- Project the individual registration UUID as the canonical SHA3-384 hosted
  individual DID and expose
  `buildIndividualMemberDidWebFromPrivateIdentifiers(...)` for portals to build
  the exact contact-bound `RESPRSN` actor/profile DID accepted by GW DCR.
- Document complete UUID, email, role and resulting DID test data without
  placeholders while preserving the canonical `resource.meta.claims` response
  reader and its legacy fallback.

## 2.7.10 - 2026-09-04

- Document the completed clinical evidence receipt: one transaction id for a
  submitted Bundle with per-resource CID/version evidence.
- Make the public BFF contract explicit in the 101, README, JSDoc, tests and
  repository skills: callers and deployment configuration never select ledger
  channels or smart contracts; GW managers own that policy.

- Use the standard FHIR `notification` category for professional permission
  request Communications and their normalized inbox search.
- Document the claims-first R4/R5 projection, LOINC topics and the standard
  `alert` plus `v3-ActReason|BTG` break-glass exception.
- Consume `gdc-common-utils-ts@2.8.8` and `gdc-sdk-core-ts@2.5.7`.

## 2.7.8 - 2026-09-04

- Add a closed `owner | creator` source-author choice to the protected-profile
  clinical creator export. A registered RelatedPerson or PractitionerRole may
  be both author and attester when that actor created the content; dictated or
  organization-owned content retains its individual or organization author.
- Reject arbitrary UI author references and document that DIDComm sender and
  signing keys remain transport/audit evidence.
- Synchronize public JSDoc, executable member/professional tests, BFF snippets,
  README and repository skills with the linked GW CORE authorship contract.
- Consume `gdc-common-utils-ts@2.8.7` and `gdc-sdk-core-ts@2.5.6` from their
  verified registry releases.

## 2.7.7 - 2026-09-04

- Add `ServerProfileSessionManager.exportClinicalCreatorIps(...)` so a portal
  BFF can obtain canonical IPS author and attester resources from an owned
  protected profile without exposing wallet material or accepting browser
  supplied provenance.
- Document organization/subject authors separately from professional/member
  attesters and keep sender/signing-key identity as technical audit evidence.
- Consume `gdc-common-utils-ts@2.8.6` and `gdc-sdk-core-ts@2.5.5` from their
  verified registry releases.

## 2.7.6 - 2026-09-04

- Allow a server-authorized professional session to target a different tenant
  while preserving the enrolled actor and DCR client identity.
- Append verified access credentials after the canonical professional identity
  credential in the managed VP, enabling the existing inter-tenant SMART
  contract gate without exposing VP or wallet plumbing to product code.
- Keep SMART issuance and subsequent Digital Twin search bound to the same
  explicit provider route and encrypted DIDComm recipient.

## 2.7.5 - 2026-09-04

- Add a BFF-focused clinical-write 101 separating section batch CRUD from
  Composition-first document import, with controller, member/caregiver and
  professional high-level SDK examples.
- Prove in the live full-cycle journey that an authorized controller may
  transport a create for a registered professional author but cannot update or
  delete that fact afterward.
- Document the same-author-organization, strictly-later document successor
  rule and the still-missing per-resource ledger transaction evidence.
- Consume `gdc-common-utils-ts@2.8.5` for the canonical provenance contract
  and lossless Composition author, custodian and attester claims projection.

## 2.7.4 - 2026-09-04

- Require every repository skill to preserve bounded npm authorization
  retries, tarball-only local fallback, and registry verification before any
  consumer publication, merge, image build, or deployment.
- Prepare exact `gdc-common-utils-ts@2.8.3` and `gdc-sdk-core-ts@2.5.4`
  consumption; release closure remains blocked until both are verified on npm.

## 2.7.3 - 2026-09-04

- Consume `gdc-common-utils-ts@2.8.2` and `gdc-sdk-core-ts@2.5.3` from their
  verified registry releases.
- Define the three-attempt npm authorization window and immutable local-tarball
  fallback without weakening publication, merge or deployment gates.

## 2.7.2 - 2026-09-04

- Add `ServerProfileSessionManager.openIndividualController(...)` so BFFs can
  reopen an enrolled individual controller from its opaque SMART session
  without reconstructing HTTP or encrypted-transport plumbing.
- Expose IPS import, Communication ingestion, clinical-section update and
  Composition-first summary update through
  `IndividualControllerBackendRuntime`.
- Make patch publication, exact downstream pinning and ordered environment
  promotion indivisible branch-closure gates in repository instructions.

## 2.7.1 - 2026-09-03

- Consume `gdc-sdk-core-ts@2.5.2` so server-side portal and telephone BFFs can
  declare a clinical-section author separately from the authenticated sender
  without writing canonical claim paths themselves.

## 2.6.8 - 2026-09-03

- Return the normalized SMART business response from canonical encrypted
  DIDComm polling envelopes, preserving emergency-consent and break-glass
  evidence for portal authorization checks while retaining root-level legacy
  response compatibility.

## 2.6.7 - 2026-09-03

- Emit licence search, purchase and issue, Order, onboarding, digital-twin,
  authorization-directory and internal runtime claims only at
  `entry.resource.meta.claims`.
- Keep SDK readers temporarily compatible with legacy entry-level claims,
  prefer the canonical resource placement when both exist, and add a
  source-level regression gate for all governed writers.
- Consume `gdc-common-utils-ts@2.7.8` and `gdc-sdk-core-ts@2.4.9`, including
  the completed canonical onboarding and activation writer migration.
- Encrypt profile SMART token requests and polls with the already registered
  wallet during unlock, refresh and professional facade use, so strict GW
  never receives a post-DCR plaintext transport.
- Poll SMART issuance through its canonical `smart/token-response` route
  instead of the GW's temporary `_batch-response` compatibility alias.
- Read SMART token fields from the canonical DIDComm response `body` while
  retaining the temporary root-level response compatibility shape.
- Make the recovery-envelope tamper gate mutate decoded ciphertext bytes so it
  cannot accidentally preserve the original value through base64url padding.

## 2.6.6 - 2026-09-02

- Clarify the direct clinical-summary identity contract across JSDoc, tests,
  snippets, high-level guides and the repository skill: `sender` and an
  editable demo copy's `Composition.author` use the authenticated profile
  `actorDid`, while `recipient` is the real provider-tenant DID inside its
  hosting host; portal aliases and stable multibase URNs are not substitutes.

## 2.6.5 - 2026-09-02

- Re-export `cloneImportedClinicalDocumentForDemo(...)` from SDK Core so demo
  BFFs can create a separately identified, locally authored and editable copy
  without rewriting the imported source document in place.

## 2.6.4 - 2026-09-02

- Read the created employee resource id before `License/_issue` and carry it as
  the seat `subjectId`, preventing DCR activation from producing a licence that
  cannot be joined back to the employee inventory.
- Require lockfile-authoritative npm ci, effective internal dependency
  verification with npm ls, and immediate E2E/Playwright termination after
  the first failed project before expanding to sibling browsers or journeys.

## 2.6.3 - 2026-09-01

- Replace invented `AccessRequest.*` permission claims with the reusable
  Communication plus attached `Consent.status = draft` Bundle contract from
  SDK Core 2.4.3 and Common Utils 2.7.2.
- Return both stable Communication and draft Consent identifiers while keeping
  Bundle construction, attachment encoding and submit/poll plumbing inside the
  high-level Node SDK.
- Make the clean live 101 wrapper reusable with explicit workspace, GW, ICA,
  env-file and port overrides, so product implementations run the same
  contract without changing the shared SDK.
- Strengthen the live journey so an individual controller and professional use
  independent authenticated runtimes and every clinical or cleanup batch is
  rejected when its terminal Bundle contains an error OperationOutcome.
- Add one reusable terminal-Bundle E2E assertion and a source contract that
  prevents live suites from treating HTTP 200/201 alone as asynchronous
  business success; expected negative journeys must prove their OperationOutcome.
- Run the generic live stack with an isolated ICA and real public organization
  transaction by default, keep official identifiers separate from route
  aliases, authenticate clinical authors with their actor DID, and give each
  destructive journey its own individual identifier.
- Exercise caregiver seats through the high-level individual-controller
  facade using the canonical organization owner, subject, RelatedPerson and
  invitation identifiers.

## 2.6.2 - 2026-09-01

- Persist `requestProfessionalAccess(...)` through a complete claims-first GW
  `Communication` Bundle instead of passing the flat business draft as a
  transport envelope. The high-level facade now carries the stable request
  identifier, participant claims, `permission-request` category and note text
  without requiring portal/BFF Bundle plumbing.

## 2.6.1 - 2026-09-01

- Require Common Utils 2.7.1 and SDK Core 2.4.2 for the canonical transport
  identity contract: DIDComm `from`, operational JWT `iss`, key `kid` and
  SMART `sub` remain distinct, while a direct actor flow may deliberately use
  the same actor DID for `from`, `iss` and `sub`.
- Prove both DIDComm and legacy native-FHIR `Communication` ingestion against a
  real local GW. Native FHIR carries no DIDComm identity fields; authorization
  remains in the HTTP bearer and `Communication.sender` remains a business
  participant reference.
- Make selected live release journeys register only their requested tests, so
  final evidence reports zero skipped cases instead of hiding unrelated
  profiles behind successful omissions.
- Correct the professional, individual, consent and clinical live fixtures to
  use shared canonical actor identities and semantically distinct clinical
  documents, preserving deterministic de-duplication behavior.

## 2.6.0 - 2026-09-01

- Require SDK Core 2.4.1 so Node/BFF consumers read controller activation
  licences from real GW Order entry claims while leaving the FHIR Invoice
  resource unchanged. Portal code does not traverse DIDComm or Bundle
  envelopes to recover this value.
- Require Common Utils 2.6.6 so a real local `did:web:127.0.0.1%3Aport`
  recipient resolves over HTTP; non-loopback DID authorities remain HTTPS.

## 2.5.3 - 2026-08-31

- Keep activation-code exchange and device registration business fields inside
  the canonical DIDComm `body`, so the high-level server profile enrollment
  works against GW without portal or BFF code authoring transport envelopes.

## 2.5.2 - 2026-08-31

- Retain a fetched SMART access token inside the same high-level runtime for
  subsequent clinical writes and reads, while SMART acquisition and renewal
  continue to use the original account bearer.

- Document the strict provenance boundary for externally authored IPS data:
  importing an external author URN grants the local controller no update or
  delete authority, and repeating that URN is not source authentication.

- Add repository-local release and test discipline covering branch/merge
  evidence, canonical shared fixtures and types, layered test boundaries,
  neutral shared artifacts and verified immutable package promotion.

## 2.5.1 - 2026-08-31

- Encrypt the profile-enrollment activation-code exchange and DCR bootstrap
  with the newly provisioned server wallet, so enrollment works when GW runs
  in `SECURITY_MODE=strict` without changing the accepted secure transport in
  compatibility or demo deployments.

- Recover authorized subjects by exact verified owner email or telephone before
  merging accepted License grants, so shared BFFs surface legacy/self-created
  cards without inventing a new relationship or parsing GW bundles.

- Prove that `updateClinicalSection(...)` preserves an attached mixed
  `Bundle.type=batch` with independent create/delete requests inside the
  canonical Communication outbox job. `request.ifMatch` remains optional.

- Sign Test Network credentials whose environment scope lives exclusively in
  `OrganizationTestNetworkCredential` or `TestNetworkCredential` within the
  signed `type[]`; examples no longer add `targetNetwork` to schema.org
  subjects.

- Filter Digital Twin secondary-use status reads at GW by subject, index
  provider, HRESCH purpose, DigitalTwinReader action and stable source
  reference, including contextualized FHIR Consent records.

## 2.5.0 - 2026-08-28

- Expose the typed mixed clinical `Bundle.type=batch` editor through the Node
  SDK root, including per-entry create/delete selection and version-checked
  DELETE entries with no resource body. Document that the resource retains
  only its creator DID and that GW resolves linked verified login identities
  outside the clinical resource when authorizing deletion.

## 2.4.44 - 2026-08-27

- Use `organization/ResearchSubject.rs?subject=*` as the default SMART reader
  scope and one FHIR-Parameters `ResearchSubject/_search` route for discovery
  and saved selections. Document each result's canonical internal Composition.
  Read secondary-use Consent status through Communication -> individual
  `Subject/_search` instead of the clinical Bundle index.

## 2.4.43 - 2026-08-27

- Add `replaceProfilePinFromAuthorizedSecrets(...)` for passkey, active-session
  or recovery-envelope authorization. It verifies the supplied seed against
  the registered public keys, rewraps the same wallet and optional VP under
  the new PIN, clears lockout state and invalidates all prior profile sessions
  without calling GW or changing DCR identity.
- Add the versioned `gdc-portable-profile-recovery-v1` envelope. It exports one
  wallet seed plus its public derivation identity under scrypt and AES-256-GCM,
  rejects short numeric PINs as the only offline protection and returns no raw
  private JWK material.

## 2.4.42 - 2026-08-26

- Add `ServerProfileSessionManager.openProfessional(...)` for BFF-authorized
  organization-employee profiles. It validates the registered wallet, signs
  the independent professional VP and `private_key_jwt`, derives the SMART
  audience from the durable route, retains Digital Twin SMART authority inside
  the returned runtime, and removes wallet/OpenID/client plumbing from product
  code.

## 2.4.41 - 2026-08-26

- Add `ServerProfileSessionManager.openOrganizationController(...)` as the
  post-enrollment BFF surface. It reconstructs and validates the registered
  controller wallet, owns encrypted DIDComm plus immutable `iss`/`aud`/DCR
  client binding, and returns `OrganizationControllerSdk` without exposing
  wallet, transport-adapter or HTTP-client plumbing.

## 2.4.40 - 2026-08-26

- Correct the authorized-subject 101 to use canonical profile app families:
  `Family` for personal/family portals and `Organization` for professional
  organization portals. Product names are not valid `appType` values, and the
  docs now distinguish `appId` from wallet `runtimeId`, tenant and subject ids.

## 2.4.39 - 2026-08-26

- Preserve the accepted License `grantClaims` beside each authorized subject,
  keeping relationship roles and ISCO occupation independent without turning
  either value into VP, SMART or action authority.

## 2.4.38 - 2026-08-26

- Add `HttpRuntimeClient.listAuthorizedIndividualSubjects(...)` as the
  high-level signed-account directory operation. The SDK owns accepted-License
  lookup, exact subject resolution and polling while keeping OpenID account
  proof separate from role VP, wallet DCR and subject-scoped SMART authority.

## 2.4.37 - 2026-08-26

- Return the opaque individual-controller `activationCode` directly from
  `confirmIndividualOrganizationOrder(...)` and fail closed when GW omits it,
  so portal and telephone BFFs can continue into managed wallet activation and
  DCR without traversing Bundle internals or knowing schema.org claim paths.
- Add OTP-authenticated employee wallet replacement. The SDK obtains a
  server-only replacement activation credential from GW, replaces the same DCR
  installation with newly generated keys, invalidates old profile sessions and
  protects the replacement seed with the new PIN.
- Add `ServerProfileSessionManager.refreshSession(...)` so a BFF can renew a
  short SMART bearer with a fresh authenticated account token while retaining
  the already-open wallet session. The PIN and wallet seed remain server-only.
- Add typed MVP digital-twin basic search with one or more sections, inclusive
  `dateFrom`, optional `dateTo` and text. The SDK leaves an omitted upper bound
  for GW to resolve and keeps advanced resource filters as compatibility input.
- Document bilateral inter-tenant Contract VCs with provider/consumer
  authorized signatories and two `contractAgreement` proofs, separating legal
  acceptance from technical controller presentation.
## 2.4.35 - 2026-08-26

- Correct the 101 backend bootstrap so participant identity comes from the
  persisted organization profile rather than one global environment variable,
  runtime keys come from a stable KMS-encrypted seed, and the not-yet-implemented
  ICA `SoftwareApplicationCredential` flow is an explicit TODO instead of a
  fabricated mock/current requirement.
- Make the wallet-custody 101 role-neutral with `userWalletContext`,
  `userWallet` and `userPublicCommunicationJwks`, and explain how the same
  custody pattern applies to controller, employee/professional and individual
  controller profiles without reusing professional-role/person signing keys.
- Let the managed profile runtime propagate one portal-wide `appInfo`, omit
  `vp_token` for individual-controller SMART flows, and require an independent
  signed VP for organization, professional and member profiles instead of
  accepting an `id_token` as its replacement.
- Add `buildOrganizationControllerVpFromIcaProof(...)` so a BFF can turn the
  ICA-issued organization, legal-representative and service-controller VCs
  into the signed controller VP with its managed actor key, without composing
  VP/JWS payloads or exporting private JWK material.
- Stop the high-level invited-employee enrollment helper from copying
  `id_token` into `vp_token`; it now passes the server-verified role and stable
  actor alias to the managed profile runtime, which signs the professional VP
  with the DCR wallet after GW returns its real `client_id`.

## 2.4.34 - 2026-08-26

- Add a linked 101 guide for `WalletExecutionContext`, stable `runtimeId` and
  KMS-encrypted deterministic seed custody. Clarify that portals do not persist
  private communication JWKs separately, link the end-to-end steps to their
  detailed docs/tests, and prove restart reconstruction with a fresh wallet
  instance.

## 2.4.33 - 2026-08-26

- Replace the erroneous BFF-owned Digital Twin Consent identifier contract with
  `researchUseReference`: callers provide only a stable portal/software/study
  URL or URI through `Consent.source-reference`, GW resolves its private
  `Consent.identifier`, and status lookup includes both permit and deny rules.

## 2.4.32 - 2026-08-26

- Synchronize the Digital Twin public-surface inventory, JSDoc, executable 101
  comments, copyable snippet and repository-local governance skill around the
  one-time server-owned Consent identifier and canonical Communication-based
  IPS projection flow.

## 2.4.31 - 2026-08-26

- Add `createDigitalTwinSecondaryUseConsentIdentifier()` for the one-time,
  server-side creation of the opaque FHIR Consent identifier stored with an
  index enrollment. Document that it is random, never derived from subject or
  tenant identifiers, never accepted from the browser and reused for every
  digital-twin `permit`/`deny` update. Superseded by the corrected GW-owned
  identifier contract in 2.4.33.

## 2.4.30 - 2026-08-26

- Add high-level controller communication-wallet initialization and JWKS
  retrieval to `NodeManagedWallet`. The legacy `_activate` 101 now distinguishes
  the professional-role signing key from the wallet's DIDComm signing and
  encryption keys, explains protected seed/PIN custody, and passes the public
  communication JWKS through `buildControllerBindingInput(...)` without a
  second DCR.

## 2.4.29 - 2026-08-26

- Replace hand-authored OpenID `dcrPayload` in the Node 101 flow with SDK-owned
  `ServerProfileSessionManager.enroll(...)`, which provisions the wallet and
  uses the typed profile-device draft internally. Keep direct key selection
  and the raw shape only as advanced compatibility surfaces, and expose the
  actor-facade activation method on `NodeHttpClient`. The 101 now
  separates canonical `_transaction` onboarding from legacy `_activate` while
  sharing the same activation-code exchange and device-registration
  continuation, and `HostOnboardingSdk` exposes both the canonical transaction
  and its Order confirmation. Profile enrollment keeps the signed OIDC
  `idToken` for account/email binding separate from the controller `vpToken`:
  the VP proves role authority but cannot replace the trusted email proof.
  Preserve the legacy exception: `Organization/_activate` already binds the
  submitted historical representative key, so that same bootstrap controller
  must not repeat token exchange or DCR.

- Correct the Digital Twin 101 and high-level consent facade: the browser sends
  only `enabled`; the BFF supplies its server-owned index enrollment, the FHIR
  Consent targets the index-provider organization rather than an unrelated
  research organization, and no legacy ODRL attachment is emitted.

- Add high-level organization-controller preflight and explicit descendant
  cleanup methods for non-cascading tenant shutdown. Generic cleanup applies
  only to individuals; employees retain their dedicated encrypted lifecycle so
  assigned licenses and audit metadata are handled atomically. The SDK keeps
  DIDComm submit/poll handling internal.
- Add same-identifier tenant re-enable to the controller facade; corrected
  legal identifiers still require a separate registration rather than rename.

- Preserve failed asynchronous `Token/_exchange` `OperationOutcome`
  diagnostics in the high-level device-activation helper instead of reporting
  the secondary absence of `initial_access_token`.
- Document and test the `Order/_batch` split boundary: the operation is routed
  and persisted by the host, while the signed/encrypted controller `kid`/`skid`
  is resolved from the tenant where DCR registered it.
- Correct the high-level `OrganizationControllerSdk` JSDoc that still described
  license confirmation as unsupported, and explicitly keep DIDComm envelope
  construction out of application/BFF code.

## 2.4.24 - 2026-08-24

- Enforce the `NodeHttpClient` transport profile once for every submit and
  asynchronous poll. Employee and licence inventory, lifecycle, Offer and
  Order operations can no longer bypass an encrypted runtime by sending
  DIDComm plaintext.
- Reject per-operation transport overrides that conflict with the runtime
  profile, preventing silent security downgrades in staging and production.
- Extend the executable transport contract to employee search, licence search,
  disable and purge, including both request and poll messages.

## 2.4.23 - 2026-08-24

- Replace professional `License/_add` with host-authored `Offer/_create`.
  Offer creation never preallocates seats; only verified `Order/_batch`
  materializes inventory and `License/_issue` binds an available seat.
- Require the exact DCR-registered controller `issuerDid` on Offer and Order,
  author it as the root DIDComm `iss`, and send both submit and poll through
  the configured signed-and-encrypted transport.

## 2.4.22 - 2026-08-23

- Add the explicit `requestEmployeeLicenseOffer(...)` controller operation.
  It requests a host-authored professional-seat Offer before any employee is
  created and leaves seat materialization to the existing verified Order flow.
- Keep `addFreeEmployeeLicenses(...)` only as a deprecated compatibility alias
  for requesting that Offer; it no longer represents free professional seats.

## 2.4.21 - 2026-08-23

- Bind encrypted server-profile messages to the DCR-issued `client_id` as well
  as the actor DID. GW can now verify an individual controller's registered
  device keys without treating that controller as an organization employee.

## 2.4.20 - 2026-08-23

- Bind every encrypted server-profile gateway message, including asynchronous
  poll requests, to the profile's stored actor DID through the signed `iss`
  claim. Business callers cannot omit or replace this authenticated issuer.

## 2.4.19 - 2026-08-23

- Derive the server profile SMART proof class from the stored actor kind.
  Individual controllers and members now request the individual OpenID4VP ACR;
  professional and organization profiles retain the employee ACR.

## 2.4.18 - 2026-08-23

- Consume `gdc-common-utils-ts@2.5.15` so portal clients share the exact-sector,
  device-agnostic organization role-licence contract. A role licence has no
  empty-sector wildcard and omits `maxDevices` when device limits remain GW or
  portal policy.
- Preserve the employee identity boundary used by GW DCR: the same stable
  contact in another licensed role is another employee wallet identity. A
  signing `keyId` must never be interpreted as authorizing two employee roles.

## 2.4.17 - 2026-08-23

- Encode classical ECDSA wallet signatures as the fixed-width IEEE P1363
  representation required by JOSE. Compact JWS client assertions previously
  contained Node's default ASN.1 DER signature and failed standards-based
  verification after an otherwise successful DCR registration.
- Expose the pending employee-seat Offer reader for portal-managed asynchronous
  payments. A BFF can now stop after Employee creation returns an Offer, run a
  hosted payment flow, and resume with Order before retrying creation and
  `License/_issue`; it never needs `License/_add`.
- Fail the deprecated professional `addFreeEmployeeLicenses` surface before
  transport. Individual-member licence operations remain separate; employee
  seats always use Offer and confirmed Order in every network mode.
- Consume the shared regional organization-role licence model from
  `gdc-common-utils-ts@2.5.12`; Fabric persistence and DCR admission remain GW
  responsibilities on the organization's jurisdictional identity channel.

## 2.4.15 - 2026-08-22

- Build `dist` during Git-based installation so portals can pin an immutable
  SDK commit while npm publication credentials are temporarily unavailable.
- Remove the non-standard employee license-control claim. Every current
  employee create uses GW's seat contract; `licenseOrder` only supplies the
  continuation needed to confirm a returned Offer. A future batch import must
  be a separate explicit operation.

## 2.4.14 - 2026-08-22

- Make interactive employee provisioning license-safe. The SDK detects a GW
  employee-seat Offer, confirms it through host `Order/_batch` when the caller
  supplies the license-order continuation,
  retries creation and only then performs `License/_issue`. Direct employee
  creation is not reused as an unlicensed batch-import shortcut.

## 2.4.13 - 2026-08-20

- Include the managed sender communication-key id as `skid` in every compact
  JWE protected header. GW validates this channel binding before decrypting the
  nested DIDComm/JWS request; without it protected licence and lifecycle
  operations are rejected with HTTP 401.

## 2.4.12 - 2026-08-20

- Sign the DIDComm message itself before compact-JWE encryption. SDK 2.4.11
  incorrectly nested secure resource actions under a JWS `payload` claim, so
  GW could not find the top-level issuer, thread or body and rejected the
  request before routing. Keep unpacking compatible with already-queued legacy
  wrapped messages.

## 2.4.11 - 2026-08-20

- Fix the secure organization-controller `License/_add` request by including
  the canonical DIDComm issuer, audience, message identifier, and media type.
  Encrypted Test Network requests are now signed with the same outer envelope
  contract as the existing employee lifecycle operations.

## 2.4.10 - 2026-08-20

- Add the organization-controller `addFreeEmployeeLicenses(...)` facade for
  an explicit zero-price professional `License/_add` operation. GW remains the
  authority that restricts this simulation to Test Network and materializes
  only unassigned seats.

- Stop organization employee provisioning as soon as employee creation or
  licence issuance returns a failed outer HTTP response, bundle-entry status,
  or error/fatal `OperationOutcome`. Surface its diagnostics instead of
  continuing to the next mutation and reporting a misleading missing
  activation credential.

## 2.4.9 - 2026-08-17

- Make `userSelected` system-managed for personal digital-twin worksets.
  Professional callers provide only the tag namespace and code;
  `saveSelection(...)` always persists `userSelected: true`. Future
  clinically-derived tags must use a separate system-owned path with
  `userSelected: false`.

## 2.4.8 - 2026-08-16

- Use the employee's existing stable `urn:multibase:z...` actor identifier as
  the namespace for their personal digital-twin workset tags. The workset code
  remains user-defined; role and organization are not embedded in the tag.
- Remove the organization-DID-path tag-system helper introduced in 2.4.7.
  Digital-twin selections keep opaque FHIR identifiers and do not reintroduce
  the non-FHIR `urn:gdc:digital-twin-selection` branch model.

## 2.4.7 - 2026-08-16

- Make the DigitalTwinSdk 101 explicit and copyable: show the complete tenant
  route context and use shared section, medication, Composition-claim, and
  digital-twin search-parameter constants instead of opaque fixtures or raw
  claim strings.
- Define the workset tag contract in code: its `system` is derived from the
  hosted organization DID, its descriptive `code` is chosen by the employee,
  and private ownership remains bound to the authenticated
  `Composition.author`.
- Remove invented ACME research/status namespaces from the 101 and executable
  digital-twin tests.

## 2.4.6 - 2026-08-16

- Remove the invented `Composition.branch` and `Composition.branch-version`
  claims from digital-twin working selections. Saved worksets now use the
  standard `Composition.identifier`, `subject`, and `author` claims plus
  ledger-safe `meta.tag` coding metadata.
- Bind digital-twin workset searches and writes to the verified hosted
  employee DID, add opaque selection identifiers, provide an
  explicit public-alias-to-operational-DID boundary, and reuse shared DID test
  fixtures in the executable 101.
- Publish `DigitalTwinSdk` with SMART token acquisition, coded digital-twin
  search, and `ResearchSubject/$summary` materialization over the GW public
  asynchronous routes.
- Expose the research facade from organization-employee and professional actor
  sessions, carrying the fetched SMART bearer into subsequent reads.
- Add researcher-owned digital-twin working selections through
  `DigitalTwinSdk.saveSelection(...)`, with ledger-safe organization-defined
  tags and exact `Composition.meta-tag=system|code` workset recovery.
- Return normalized `total` and `matches[]` from `DigitalTwinSdk.search(...)`;
  retain the nested GW submit/poll envelope only as `operation` for diagnostics.
- Add one executable DigitalTwinSdk 101 covering SMART access, coded search,
  tagged selection persistence, reopen-by-tag, and materialization.
- Clarify that `generateDigitalTwinFromSubjectData(...)` is an explicit
  study/transfer operation; routine clinical ingestion is projected by GW.

## 2.4.5 - 2026-08-16

- Consume Common Utils 2.5.7 and use
  `organizationTestNetworkCredential` as the sole Test Network admission VC
  transport field. No authorization-named compatibility alias is exposed.
- Document the BFF reissue projection explicitly: persist organization,
  representative and service-controller VCs independently while GW owns only
  its tenant/controller projection.

## 2.4.4 - 2026-08-16

- Sign the Test Network-only `OrganizationTestNetworkCredential` and the
  reviewer-issued `OrganizationCredential`, `LegalRepresentativeCredential`
  and `ServiceControllerCredential` set with detached ML-DSA-65 proofs. Remove
  the ambiguous registration-authorization signing API.
- Remove test imports from sibling Common Utils and SDK Core `dist` paths; all
  SDK tests now consume the published package exports used by applications.

## 2.4.3 - 2026-08-13

- Add organization-controller operations for issuing an existing employee
  seat's bounded multi-device activation credential and revoking one selected
  device without releasing the seat.
- Add high-level employee provisioning, lifecycle listing and invited-employee
  enrollment orchestration. Explicit client installation ids now distinguish
  two DCR devices without changing the employee seat identity.

## 2.4.2 - 2026-08-13

- Define the canonical ICA controller proof as `ServiceControllerCredential`:
  `credentialSubject.owner.additionalType = RESPRSN` carries tenant authority,
  while `owner.hasOccupation.occupationalCategory` carries the ISCO code.
- Align lifecycle examples and tests on `data[].resource.meta.claims`;
  entry-level `meta.claims` is only a deprecated read fallback.
- Add a Swagger-to-SDK controller flow map, explicit canonical/legacy
  credential decision table and JSDoc; document canonical organization
  response claims at `data[].resource.meta.claims`.
- Require the live controller VP fixture to carry the ICA-issued
  `ServiceControllerCredential` alongside the organization and legal
  representative credentials, and document separate `RESPRSN` authority plus
  ISCO occupation defaults (`1120` for the representative and `1330` for the
  technical controller when the signed PDF provides no explicit occupation).
- Extend the local ICA/GW controller lifecycle E2E through the real
  `Organization/_issue -> Token/_exchange -> Device/_dcr` sequence. The fixture
  provisions the initial self-invited controller License from
  `Organization.numberOfEmployees` and reuses that actor-bound seat.
- Preserve the runtime-client receiver when
  `OrganizationControllerSdk.submitLegalOrganizationCredentialReissuance(...)`
  delegates to the canonical method or its deprecated alias.
- Document the minimum signed-PDF evidence required for the separate
  different-email legal-representative and technical-controller E2E fixture.

## 2.4.1 - 2026-08-11

- Consume `gdc-common-utils-ts@^2.5.1` from npm so organization-controller and
  registration-authorization imports never depend on a sibling workspace link.
- Correct the organization-controller lifecycle documentation and JSDoc:
  `Organization/_issue` returns ICA credentials in `vc[]`, preserves the raw
  ICA response separately, and exposes the License activation code only in
  `meta.claims`; `License:Issued` remains a legacy reader fallback rather than
  the canonical organization response.
- Add Node/BFF signing of an organization registration authorization VC with
  the already-unlocked profile wallet and detached ML-DSA proof.
- Add typed high-level methods for neutral FHIR R5 `SubscriptionTopic` and
  tenant/exact-subject `Subscription` registration through GW CORE, including
  canonical path builders and submit/poll orchestration.


## 2.4.0 - 2026-08-09

- Consume Common Utils 2.4.0 for the neutral FHIR R5 Subscription and
  multi-device seat contracts.
- Send the stable DCR `client_instance_id` during `Token/_exchange` so one
  licensed seat can safely enroll two portal/device installations for the same
  authenticated user.
- Document the GW CORE-owned SubscriptionTopic catalog, handshake activation,
  encrypted notification outbox and endpoint-host allowlist.

- Document the neutral FHIR R5 Subscription, DCR application identity, and
  per-device push fan-out boundaries for integrators.

## 2.3.29 - 2026-08-09

- Add `submitLegalOrganizationCredentialReissuance(...)` as the canonical SDK
  name for the existing-tenant credential reissuance flow. Keep
  `submitLegalOrganizationIssue(...)` as a deprecated compatibility alias for
  the underlying `Organization/_issue` route.
- Consume Common Utils 2.3.29.

## 2.3.28 - 2026-08-05

- Consume Common Utils 2.3.28 and SDK Core 2.3.18 so Node consumers use only
  canonical `<ResourceType>.<concrete-param>` FHIR API claim names.

## 2.3.27 - 2026-08-05

- Consume Common Utils 2.3.27 and SDK Core 2.3.17 so Node applications can
  round-trip the complete structured IPS claims and hydrate clinical viewers
  and editors from canonical `org.hl7.fhir.api` search-parameter claims.

## 2.3.26 - 2026-08-04

- Add `periodEnd` to `grantProfessionalAccess(...)` and
  `respondToProfessionalAccessRequest(...)`, persisting the requested
  temporary-access deadline as the signed `Consent.period-end` claim.

## 2.3.25 - 2026-08-03

- State explicitly that the current professional Consent/SMART lifecycle only
  targets subjects whose onboarding has already generated a canonical DID.
- Plan the separate GW v2 delegated-onboarding contract: professional-signed
  request, attached Consent signed by the individual or legal guardian,
  canonical DID/index creation and controller binding with auditable
  correlation and negative-test requirements.

## 2.3.24 - 2026-08-03

- Clarify in runtime JSDoc, professional/end-to-end 101 docs and executable
  tests that actor facades submit `Communication/_batch`; `Subject/$summary`,
  `Subject/_search` and `Bundle/_search` are internal or compatibility index
  operations rather than direct application routes.

## 2.3.23 - 2026-08-03

- Correct the subject-resolution explanation so a product-defined card
  `did:web` may be the public subject alias stored in
  `org.schema.Organization.sameAs`, rather than a URN or a generic
  physical-support id.
- Document the current GW individual `Organization/_search` root, distinguish
  it from `Person`, `Patient` and `RelatedPerson`, and use neutral
  `subjectsDirectory.resolveByDid(...)` pseudocode.

## 2.3.22 - 2026-08-03

- Replace the product-specific subject-card placeholder in the professional
  Consent/SMART 101 with an explicitly application-owned subject resolver.
- Document the canonical individual `did:web`, physical card/support DID,
  schema.org `Person.identifier`, FHIR `RelatedPerson`, URN and current GW
  subject-route boundaries.

## 2.3.21 - 2026-08-03

- Correct the professional Consent/SMART 101 so the long-lived runtime is
  initialized against the employer organization GW and tenant. Subject cards
  now supply a per-operation destination context instead of rebinding the
  professional runtime to each patient provider.
- Clarify the `HttpRuntimeClient` default context as the authenticated actor's
  home tenant and cover the employer-versus-selected-subject boundary in the
  executable permission-request tutorial.

## 2.3.20 - 2026-08-02

- Expand the professional consent 101 with copy-ready subject-provider
  transport, permission-request inbox, correlated decision and GW-backed active
  Consent examples; add an executable inverse access-request lifecycle.

## 2.3.19 - 2026-08-02

- Add `ProfessionalSdk.requestProfessionalAccess(...)` to build, authenticate,
  optionally protect with DIDComm, submit and poll one canonical subject-scoped
  permission-request Communication without requiring a SMART token.
- Add correlated permission-request decisions for Personal and Individual
  Controller facades; the resulting Consent retains the original Communication
  identifier/thread through `eventBasedOn` and `sourceReference`.
- Add subject/requester permission-request listing through the existing
  Communication search runtime and a `GatewayActiveConsentProvider` that reads
  active Consent rules from GW instead of requiring an application-owned table.

## 2.3.18 - 2026-08-02

- Author employee creation entries through the shared `BundleEditor` contract.
- Apply the selected FHIR JSON, DIDComm plain, or DIDComm encrypted transport
  profile to `OrganizationControllerSdk.createOrganizationEmployee(...)`,
  including protected submit and poll requests for encrypted profiles.

## 2.3.17 - 2026-08-02

- Send the requester Firebase/OpenID `id_token` as its own SMART token field.
- Allow individual/controller exchanges to omit `vp_token`, while professional
  employee exchanges can continue to provide a verifiable presentation.

## 2.3.16 - 2026-08-02

- Add a server-profile bootstrap operation for existing-organization
  `Organization/_issue` that derives the governed wallet internally and uses
  encrypted DIDComm form transport. Strict gateways no longer require a BFF
  to assemble wallet transport plumbing or downgrade to DIDComm plaintext.
- Carry explicit web `redirect_uris` and `client_name` metadata from the
  server-profile enrollment input into OpenID DCR.

## 2.3.15 - 2026-08-02

- Read controller activation material from wrapped and multi-entry
  `Organization/_issue` terminal responses while accepting only the canonical
  serial-number claim or an explicitly typed `License:Issued` id.
- Preserve fail-closed diagnostics and reject unrelated job or resource ids.

## 2.3.14 - 2026-08-01

- Added an explicit server-only `walletSeed` and stable
  `walletKeyDerivationId` to `ServerProfileSessionManager.enroll`. This lets a
  controlled bootstrap recover the same controller key pair without coupling
  key derivation to a Firebase/profile storage identifier. Existing profiles
  remain compatible and continue to derive from `profileId`.
- Reject malformed bootstrap seeds before any gateway call and persist only
  the PIN-and-host-protected seed envelope; public/browser APIs do not receive
  the recovery seed.
- Corrected deterministic ML-DSA wallet provisioning to pass an exact 32-byte
  derived seed to the PQC key generator. Previously the long textual derivation
  was rejected internally and silently replaced by randomness.
- Added `prepareEnrollmentPublicKeys` so a BFF can submit the public
  controller binding to `Organization/_issue` before DCR without handling
  wallet internals or receiving private key material.
- Exported the canonical `Organization/_issue` activation-code reader so BFFs
  do not duplicate response-envelope parsing before profile enrollment.

All notable changes to this project will be documented in this file.

## [Unreleased]

- Load the canonical signed-PDF organization and verifier metadata before the real controller lifecycle test starts ICA; preserve explicit fixture overrides.

## [2.9.9] - 2026-09-08

- Add the generic `updateSubjectSection(...)` facade while retaining
  `updateClinicalSection(...)` compatibility. Section batches keep the current
  Composition-compatible author and attester claims: each write supplies its
  own `dataAuthorReference`, while the authenticated profile supplies its
  stable `attester`.
- Expose `buildRelatedPersonProfileAttester(...)` for real telephone/member
  directory responses and `readEmployeeProfessionalAssignmentIdentifier(...)`
  for real professional provisioning receipts. Technical enrollment no longer
  requires new integrations to invent controller or PractitionerRole UUIDs.
- Replace the conflicting 101 examples with one type-checked, copyable
  individual/professional enrollment plus create/update/delete snippet.

- Persist an optional stable clinical-creator binding with each server-owned
  actor profile: member/Practitioner UUID, distinct role/relationship
  assignment UUID, owner and governed role.
- Attach operational actor DID and registered DCR client/key values as
  replaceable aliases, preserve the stable assignment across PIN operations
  and OTP wallet rotation, and expose its FHIR IPS/Consent projection without
  changing direct `profile.actorDid` writes.
- Carry the stable binding in the protected DCR request so GW CORE can attach
  the newly registered client and keys to an already imported or authorized
  assignment; channel enrollment cannot invent the stable identity.

- Add the complete patient-side digital-twin lifecycle for server BFFs:
  canonical secondary-use `permit`/`deny`, active-status read, and
  provider-offboarding `purgeDigitalTwinSubjectLink(...)`. Disable preserves
  the alias and anonymous twin; purge removes only their private
  correspondence and later enrollment receives a new UUID.
- Validate that every searched, saved, or materialized twin subject is a UUID
  URN and document that direct Composition batch is reserved for researcher
  working selections. The legacy direct generation helper is deprecated.

- Expose the effective `maxDevices` returned by `License/_issue` from
  `provisionOrganizationEmployee(...)`, so BFFs display the reserved seat's
  real installation allowance instead of a local fallback.
- Consume the corrected common role-license identity contract, where
  `organizationOfficialId` is the raw legal identifier and never `urn:org:*`.

- Align `DigitalTwinSdk` with the existing authorization contract: default to
  the canonical `organization/ResearchSubject.rs` capability and HL7 v3
  `HRESCH` purpose, with employee ownership carried by `Composition.author`
  rather than email-derived tag namespaces.

## [2.3.13] - 2026-07-31

- Add `LocalTerminologyBffService`, a framework-neutral Node/Next.js search
  facade that keeps complete fallback catalogs server-side.

## [2.3.12] - 2026-07-30

- Consume Common Utils 2.3.17 and SDK Core 2.3.12 so backend/BFF consumers
  receive the complete resource-specific IPS code roundtrip contract.

## [2.3.11] - 2026-07-30

- Consume Common Utils 2.3.16 and SDK Core 2.3.11 so backend/BFF consumers
  share the claims-first clinical title translation contract.

## [2.3.10] - 2026-07-30

- Add `IndividualMemberSdk.acceptMemberInvitation(...)` so invitation
  acceptance is performed through the authenticated member facade.
- Encode one-section batch/collection Communications with
  `Communication.topic`.
- Consume Common Utils 2.3.15 and Core 2.3.10.

## [2.3.9] - 2026-07-30

- Consume Common Utils 2.3.12 and Core 2.3.9.
- Enforce product-neutral shared SDK source, tests and documentation before
  publication.

## [2.3.8] - 2026-07-29

- Clarify every 101 ingestion snippet as authenticated backend/BFF execution.
  Browser UI authors and renders the optimistic Bundle but never updates the
  clinical index directly.
- Consume Common Utils 2.3.10 and SDK Core 2.3.7.

## [2.3.7] - 2026-07-29

- Re-export the Core coded-clinical authoring/display contract so Node and
  frontend consumers use the same name-preserving Bundle flow.

## [2.3.6] - 2026-07-28

### Fixed

- Resolve a trusted subject-provider SMART endpoint when configured and use it
  for both transport and JWT audience; otherwise derive the exact audience from
  the configured GW route instead of falling back to a tenant id or base URL.
- Make server-profile client assertions target the exact SMART token endpoint.
- Align professional examples around one derived actor DID reused by Consent,
  VP and SMART, remove ungranted `Consent.cruds` scopes, and add an executable
  professional-access 101.

### Changed

- Raise dependencies to `gdc-common-utils-ts@^2.3.8` and
  `gdc-sdk-core-ts@~2.3.5`.

## [2.3.5] - 2026-07-24

- Added `updateClinicalSection(...)` for one explicitly scoped
  batch/collection and `updateClinicalSummary(...)` for Composition-first
  multi-section document updates across clinical actor facades.
- Raised the SDK dependency baseline to `gdc-common-utils-ts@^2.3.6` and
  `gdc-sdk-core-ts@~2.3.4`.

## [2.3.4] - 2026-07-23

### Changed
- Replaced raw clinical resource filter objects in the end-to-end 101 with the
  immutable `FhirDocumentFacade` chain:
  `filterBySections` -> `filterByTypes` -> `filterByClinicalDateRange` ->
  read/count.
- Distinguished total Bundle entries, top-level UI-visible resources and
  section/type/date-filtered resources in the executable 101.

## [2.3.3] - 2026-07-23

### Added
- Added `requestClinicalSummary(...)` across personal, controller, member and
  professional facades. It returns the authoritative GW Bundle with
  `BundleReader` and `FhirDocumentFacade` instead of routing reads through
  `ingestCommunicationAndUpdateIndex(...)`.
- Added an executable individual-controller 101 that submits a completed typed
  contact Bundle through a Communication outbox job. Direct RelatedPerson
  `upsert*` methods are now documented as compatibility route plumbing.
- Added `resolveDidWebKeyAgreementJwk(...)` so Node runtimes resolve recipient
  public keys from the recipient DID document, with a validated local transport
  override for the same DID identity.
- Added an independent ML-KEM-768 `document-at-rest` key to managed profile
  wallets and a PIN-session confidential-storage adapter. Documents use the
  shared `confidential-pqc-v1` AES CEK recipient envelope.
- Added deterministic legacy-profile upgrade after PIN unlock: the protected
  wallet seed restores the storage pair and only its public JWK/policy label is
  added to durable profile metadata.

### Changed
- Completed the end-to-end clinical-summary 101 with section enumeration,
  declared counts, references, IDs, Bundle entries, filtered resource counts,
  date/text queries and application screen mapping.
- Reworked the individual-controller 101 around Communication `$summary`,
  section counts, resource resolution and section/type/date filters. Direct
  Bundle search/latest-IPS methods are documented as compatibility or
  specialized index queries.
- `ServerProfileSessionManager` now encrypts transport for each stored
  profile's `providerDid`; it no longer accepts one process-global
  `recipientDid` that could mix provider tenants.

### Fixed
- Added the missing npm `prepublishOnly` gate so patch publication always runs
  type checking, build and the complete Node SDK test suite.

## [2.3.1] - 2026-07-17

### Changed
- Updated the Node SDK dependency chain to `gdc-common-utils-ts@^2.3.1` and
  `gdc-sdk-core-ts@~2.3.1`.

### Fixed
- Added live assertions that individual Offer identifiers contain the
  jurisdiction/network selected by `RouteContext` and never contain
  `undefined`; individual bootstrap no longer treats that network selector as
  the individual's `Organization.addressCountry`.

### Added
- Added `startIndividualOrganization(...).identity` and
  `readIndividualOrganizationBootstrapIdentity(...)` so BFF/channel clients
  receive the resource UUID, multibase individual id, authoritative
  `Offer.offeredBy`, and derived subject DID without parsing GW payloads or
  rebuilding tenant identity strings.
- Added `registrationStatus` and `orderConfirmationRequired` to prevent BFFs
  from reconfirming the historical Offer returned for an already-active
  individual registration.

## [2.3.0] - 2026-07-16

- Clinical ingestion now accepts the claims-first `CommMsgExtended` outbox,
  renders `api`/R4 or injected sector formats only at submission time, and
  separates `clinicalFormat` from the HTTP/DIDComm transport profile.
- Deprecated the ambiguous `pathFormatSegment` application option in favor of
  `clinicalFormat`; unknown formats now fail instead of silently becoming API.

### Added
- Added the production server profile/session runtime with DCR registration,
  registered-key SMART assertions and subject-scoped sessions.
- Added the `gdc-pin-host-envelope-v1` double envelope: random DEK, host/KMS
  wrapping and a PIN-derived scrypt layer, including fail-before-KMS tests.
- Documented Cloud KMS, authority boundaries, key recovery and the portable
  offline/native confidential-client adaptation.
- Added consent-scoped clinical ingestion, Bundle search and latest IPS reads
  to `IndividualMemberSdk`, delegating to the same runtime client used by
  controller and personal actors.
- Added canonical clinical outbox submission through `IndividualControllerSdk`
  and `ProfessionalSdk`: one `CommunicationOutboxJob` can now be rendered as
  FHIR JSON, demo DIDComm plaintext, or protected form-encoded DIDComm JWE.
- Added injectable `fetchImpl`, `transportProfile`, and wallet-backed secure
  `pack`/`unpack` configuration to `NodeHttpClient`.
- Documented pass-through of the separate GDC `RelatedPerson.role` functional
  claim in individual-controller upserts. CAREGIVER/ECON/DEPEN use active
  v3-RoleClass semantics; relationship remains single kinship/legal
  terminology, PERMITTED is not valid there, and POWATT is never inferred.
- Added high-level individual-controller/runtime helpers for owner-scoped
  zero-cost seat addition, FHIR v3-RoleCode member invitation issue and
  accept/deactivate/release transitions. Shared validation rejects ISCO
  professionals before transport because their employer owns their license.
- Individual-member issue/accept helpers now carry the authorized subject DID
  and allow a verified recipient to accept by code without knowing the owner
  organization id; lifecycle searches keep owner scoping for controller
  operations.

## [2.2.2] - 2026-07-13

### Changed
- Normalized hosted `serviceProviderDid` route inputs back to the tenant id
  segment so GW tenant paths no longer duplicate the `did:web` suffix:
  - `src/runtime-route-context.ts`
  - `tests/node-runtime-client.test.mjs`
- Aligned the published dependency line with the shared compatibility release:
  - `gdc-common-utils-ts@^2.2.2`
  - `gdc-sdk-core-ts@~2.2.1`

## [2.2.1] - 2026-07-06

### Added
- Added one canonical `ProfileRuntime` plus loaded profile workspace so BFF/backend
  consumers can reuse the same canonical `loadProfile(...) ->
  workspace/session -> actor facade` entrypoint already being aligned across
  runtimes:
  - `src/backend-profile-workspace.ts`
  - `src/index.ts`
- Added internal runtime helper modules so the Node runtime client delegates
  path resolution, host submission payload assembly, consent-claim building,
  HTTP transport, trace redaction, and message wrapping instead of keeping
  those mechanics inline in one monolithic file:
  - `src/runtime-client-paths.ts`
  - `src/runtime-consent.ts`
  - `src/runtime-host-submission.ts`
  - `src/runtime-http-trace.ts`
  - `src/runtime-message.ts`
  - `src/runtime-paths.ts`
  - `src/runtime-route-context.ts`
  - `src/runtime-transport.ts`
- Added one individual-side identity helper surface on the Node facades so
  BFF and CLI runtimes can build controller/member VC/VP material and one
  separate dependent-subject VC without dropping to raw common-utils calls:
  - `IndividualControllerSdk.getIdentitySameAs(...)`
  - `IndividualControllerSdk.getIdentityVC(...)`
  - `IndividualControllerSdk.getSubjectVC(...)`
  - `IndividualControllerSdk.buildIdentityVpPayload(...)`
  - `IndividualControllerSdk.buildUnsignedIdentityVpJwt(...)`
  - `IndividualMemberSdk.getIdentitySameAs(...)`
  - `IndividualMemberSdk.getIdentityVC(...)`
  - `IndividualMemberSdk.buildIdentityVpPayload(...)`
  - `IndividualMemberSdk.buildUnsignedIdentityVpJwt(...)`
  in:
  - `src/orchestration/individual-controller-sdk.ts`
  - `src/orchestration/individual-member-sdk.ts`
  - `tests/orchestration.test.mjs`

### Changed
- Reworked the main backend `101` runtime slices so they use one loaded
  backend workspace/session instead of standalone helper calls or
  `actorSessions[0]` indexing:
  - `tests/101-backend-profile-runtime.test.mjs`
  - `tests/101-profile-workspace-runtime.test.mjs`
  - `docs/101-PROFILE-ORCHESTRATION.md`
  - `README.md`
- Clarified the node-runtime `101` onboarding trail so the integration guide
  and controller lifecycle test now state their package boundary and link the
  lower executable `101` files in `sdk-core` and `common-utils`:
  - `docs/101-SDK_INTEGRATION.md`
  - `tests/101-organization-controller-lifecycle.test.mjs`
- Refactored `HttpRuntimeClient` so `src/node-runtime-client.ts` acts mainly as
  the public runtime facade and delegation layer, while preserving the
  existing public method surface and host-onboarding route interception points
  used by tests and higher-level SDK facades:
  - `src/node-runtime-client.ts`
- Kept the host-registry route hardening intact during the refactor:
  - host routes still require `hostNetwork` semantics instead of tenant
    business sectors
  - deprecated `sector` on host routes still fails fast
  - invalid host-network values such as `health-care` still fail fast
  - missing `hostNetwork` still falls back to `test` with a one-time warning
  in:
  - `src/runtime-client-paths.ts`
  - `src/runtime-route-context.ts`
  - `tests/node-runtime-client.test.mjs`
- Reused shared helpers from `gdc-common-utils-ts` where the behavior already
  existed instead of keeping duplicate local implementations:
  - tenant v1 path building now delegates to
    `buildGwCoreTenantResourceActionPath(...)`
  - runtime UUID generation now delegates to the shared `runtimeUuid(...)`
  in:
  - `src/runtime-paths.ts`
  - `src/runtime-message.ts`
- Removed stale placeholder/not-supported comments that still described
  individual-member lifecycle as future work even though the current runtime
  already supports `disableIndividualMember(...)` and
  `purgeIndividualMember(...)`, and added copy/paste end-to-end snippets for
  those member lifecycle operations in:
  - `src/orchestration/individual-controller-sdk.ts`
  - `src/node-runtime-client.ts`
  - `src/resource-operations.ts`
  - `docs/101-SDK_END_TO_END.md`
- Documented when to use controller identity VC, dependent subject VC, or both
  in the individual-controller flow:
  - `docs/101-SDK_END_TO_END.md`
  - `docs/101-SDK_INTEGRATION.md`

## [2.1.3] - 2026-06-30

### Added
- Added one Node/shared SMART client-auth path that can auto-build
  `client_assertion` for `openid-smart` token requests from the published
  common-utils helper instead of relying on per-suite fixture code:
  - `src/smart-token.ts`
  - `tests/smart-token.test.mjs`
- Added one professional identity helper surface on the Node facade so BFF and
  CLI runtimes can build employee VC/VP material for SMART/OpenID4VP flows
  without dropping to raw common-utils calls:
  - `ProfessionalSdk.getIdentitySameAs(...)`
  - `ProfessionalSdk.getIdentityVC(...)`
  - `ProfessionalSdk.buildIdentityVpPayload(...)`
  - `ProfessionalSdk.buildUnsignedIdentityVpJwt(...)`
  in:
  - `src/orchestration/professional-sdk.ts`
  - `tests/orchestration.test.mjs`

### Changed
- Updated the published shared dependency targets to:
  - `gdc-common-utils-ts@^2.1.2`
  - `gdc-sdk-core-ts@^2.1.1`

## [2.1.1] - 2026-06-30

### Changed
- Hardened host-registry routing in the Node runtime client so host onboarding
  and host commercial confirmation no longer silently reuse tenant business
  sectors such as `health-care` as host path segments:
  - host routes now require canonical `hostNetwork` semantics
  - deprecated `sector` input on host routes now fails fast with a clear error
  - invalid business-sector values passed as `hostNetwork` now fail fast
  - missing `hostNetwork` falls back to `test` with a one-time `console.warn`
    to preserve short-term compatibility while making the drift visible
  in:
  - `src/node-runtime-client.ts`
  - `tests/node-runtime-client.test.mjs`
- Updated host-oriented SDK tests and live examples to use `hostNetwork`
  instead of the ambiguous legacy `sector` alias for host registry routes:
  - `tests/host-onboarding.test.mjs`
  - `tests/orchestration.test.mjs`
  - `tests/101-organization-controller-lifecycle.live.test.mjs`
  - `tests/101-live-full-cycle-bff-runtime.e2e.test.mjs`

## [2.1.0] - 2026-06-30

### Changed
- Updated published shared dependency targets to:
  - `gdc-common-utils-ts@^2.1.0`
  - `gdc-sdk-core-ts@^2.1.0`
- Removed repository-local backlog/test-summary documents so roadmap and test
  tracking stay outside the published package repo:
  - `TODO.md`
  - `TEST_CORE.md`

## [2.0.12] - 2026-06-29

### Changed
- Clarified the Node 101 documentation for legal-organization onboarding so
  new developers are taught the canonical `_transaction` flow under
  `submitLegalOrganizationVerificationTransaction(...)`, while keeping
  `activateOrganizationInGatewayFromIcaProof(...)` visible only as legacy
  compatibility guidance:
  - `docs/101-SDK_INTEGRATION.md`
- Added explicit research-access 101 guidance so developers learn the business
  split `OrganizationControllerSdk` + `DigitalTwinSdk`, while the current
  executable runtime still maps the twin-search consumer flow to
  `ProfessionalSdk`:
  - `docs/101-SDK_INTEGRATION.md`
  - `docs/101-SDK_END_TO_END.md`

## [2.0.11] - 2026-06-29

### Changed
- Updated published shared dependency targets to:
  - `gdc-common-utils-ts@^2.0.17`
  - `gdc-sdk-core-ts@^2.0.10`
- Kept the current runtime/source branch content and aligned the published Node
  package with the latest shared bundle-claim readers and controller-device
  lifecycle helper surface.

## [2.0.10] - 2026-06-27

- Added a node/runtime `UserProfileIndexStore` on top of the shared
  `gdc-sdk-core-ts` `UserProfileIndex` contract so server runtimes can persist
  and resolve hashed local profile selectors before PIN unlock:
  - `src/UserProfileIndexStore.ts`
  - `tests/user-profile-index-store.test.mjs`

### Added
- Added Node-owned wallet/runtime adapters to the sdk-node layer so concrete
  Node crypto and managed-wallet behavior no longer lives in
  `gdc-common-utils-ts`:
  - `src/node-crypto-helper.ts`
  - `src/node-managed-wallet.ts`
  - `tests/node-managed-wallet.test.mjs`
- Added package-root exports for `NodeCryptoHelper` and `NodeManagedWallet`:
  - `src/index.ts`
- Added a wallet-backed backend/session job-manager helper so BFF and other
  short-lived service runtimes can reuse one protected local session cache plus
  one shared wallet for draft/outbox transport orchestration:
  - `src/wallet-backed-job-manager.ts`
  - `tests/101-wallet-backed-job-manager.test.mjs`

- Added the canonical organization-controller lifecycle `101` that keeps the
  scope intentionally narrow and reproducible for auditors and BFF integrators:
  - onboard via the new host `Organization/_transaction` path or the legacy
    `ICA _verify -> Organization/_activate` path
  - materialize additional purchased seats after the original registration
  - execute `Organization/_issue -> Token/_exchange -> Device/_dcr` for the
    current controller device before teardown
  - assert that `_issue` reuses the already-assigned controller seat and does
    not consume or discard post-registration seat expansions
  - only then execute tenant `disable` and `purge`
  in:
  - `tests/101-organization-controller-lifecycle.test.mjs`

- Added a dedicated live controller-only E2E that stays focused on the narrow
  tenant lifecycle proof instead of reusing the broader employee/SMART full
  cycle:
  - `tests/101-organization-controller-lifecycle.live.test.mjs`
  - `scripts/run-live-controller-lifecycle.sh`
  - `package.json`
  - `docs/101-ORGANIZATION_CONTROLLER_LIFECYCLE.md`

### Changed
- Updated the dependency targets to:
  - `gdc-common-utils-ts@^2.0.15`
  - `gdc-sdk-core-ts@^2.0.9`
- Re-exported the wallet-backed job-manager helpers from the package root:
  - `src/index.ts`
- Clarified and regression-tested employee lifecycle payload semantics so
  `disableEmployee(...)` and `purgeEmployee(...)` keep the GW technical profile
  anchor in `resource.id` (`resourceId` input) while preserving
  `org.schema.Person.identifier` in claims as the exportable/interoperable
  employee identity:
  - `src/resource-operations.ts`
  - `tests/resource-operations.test.mjs`
  - `docs/101-SDK_INTEGRATION.md`
  - `docs/101-SDK_END_TO_END.md`
- Tightened employee lifecycle calls so `disableEmployee(...)` and
  `purgeEmployee(...)` now reject missing/blank `resourceId` instead of
  silently allowing identifier-only targeting:
  - `src/resource-operations.ts`
  - `tests/resource-operations.test.mjs`
  - `tests/orchestration.test.mjs`
- Switched the default host-verification PDF for live controller/full-cycle GW
  suites from the local multisign sample to `examples/TEST-A4-Antifraud.pdf`
  so staging/live validation matches the intended ICA document contract:
  - `tests/101-live-full-cycle-bff-runtime.e2e.test.mjs`
  - `tests/live-gw-node-runtime.e2e.test.mjs`
- Aligned the professional SMART actor identifier in the live full-cycle `101`
  with the employee-style DID shape expected by GW consent matching, so the
  live SMART token request now carries the same actor identifier/role semantics
  as the granted professional consent rule:
  - `tests/101-live-full-cycle-bff-runtime.e2e.test.mjs`
- Switched live SMART defaults away from ad hoc employee DID strings and onto
  the shared `buildProfessionalDidWeb(...)` helper so the SDK follows the same
  `did:web` employee convention with one hashed email-derived identifier
  segment as `gdc-common-utils-ts`:
  - `tests/101-live-full-cycle-bff-runtime.e2e.test.mjs`
  - `tests/live-gw-node-runtime.e2e.test.mjs`

### Testing
- `npm run build`
- `node --test tests/101-organization-controller-lifecycle.test.mjs`
- `RUN_LIVE_101_FULL_CYCLE_E2E=0 node --test tests/101-live-full-cycle-bff-runtime.e2e.test.mjs`
- `node --test tests/101-organization-controller-lifecycle.live.test.mjs`
- `npm run test:e2e:live-controller-lifecycle`
- `npm run test:e2e:live-full-cycle`

## [2.0.9] - 2026-06-24

- Updated dependency target to gdc-common-utils-ts@^2.0.11.
- Updated dependency target to gdc-sdk-core-ts@^2.0.8.


## [2.0.8] - 2026-06-23

### Changed
- Added runtime support for host `Organization/_issue` so Node/BFF callers can
  reverify an existing legal organization without creating a new Offer and then
  chain the reissued controller activation code through the existing
  `_exchange -> _dcr` helper flow.
- Added a dedicated organization-controller recovery helper and live runner so
  BFF integrations can execute `Organization/_issue -> Token/_exchange ->
  Device/_dcr` as one typed flow.
- Added canonical host-side `identity/auth/_dcr` route helpers and regression
  coverage for `_issue`, `_exchange`, and `_dcr` orchestration.
- Updated dependency targets to:
  - `gdc-common-utils-ts@^2.0.10`
  - `gdc-sdk-core-ts@^2.0.7`

### Fixed
- Included `body.code` when submitting host-side DCR after `Token/_exchange`,
  matching GW CORE validation instead of dropping the reissued activation code
  before device registration.
- Updated SDK docs and the live recovery runner to use a minimum valid DCR
  payload (`redirect_uris`, `jwks`, `ext_device_info`) and the currently
  supported `application_type: native`.

## [2.0.7] - 2026-06-23

- Updated dependency target to gdc-common-utils-ts@^2.0.7.
- Updated dependency target to gdc-sdk-core-ts@^2.0.6.


## [2.0.6] - 2026-06-18

- Fixed the published dependency target to `gdc-sdk-core-ts@^2.0.5`.
- Removed the corrupted dependency/changelog text accidentally injected by the release script.


## [2.0.4] - 2026-06-19

### Changed
- Updated the shared dependency target to `gdc-common-utils-ts@^2.0.6`.
- Updated the shared dependency target to `gdc-sdk-core-ts@^2.0.4`.
- Switched the node runtime DIDComm plaintext transport examples/tests to the
  canonical `application/didcomm-plain+json` media type.

## [2.0.3] - 2026-06-18

### Added
- Added backend/profile workspace runtime helpers and orchestration entry
  points so higher-level BFF flows can execute organization, professional, and
  individual profile steps without dropping to raw client plumbing:
  - `src/backend-profile-runtime.ts`
  - `src/organization-controller-backend-runtime.ts`
  - `src/professional-backend-runtime.ts`
  - `src/profile-workspace.ts`
  - `src/orchestration/client-port.ts`
  - `src/orchestration/organization-controller-sdk.ts`
- Added the clean live host-transaction runner and the full-cycle runtime `101`
  coverage/docs for local TTY verification:
  - `scripts/run-live-gw-host-transaction-clean.sh`
  - `tests/101-live-full-cycle-bff-runtime.e2e.test.mjs`
  - `tests/101-profile-workspace-runtime.test.mjs`
  - `docs/101-PROFILE-ORCHESTRATION.md`

### Changed
- Updated the package to consume `gdc-common-utils-ts@^2.0.5`.
- Updated the node runtime client and live GW suite so host-side
  `Organization/_transaction` uses shared DIDComm submit constants and keeps
  host-route jurisdiction separate from tenant jurisdiction:
  - `src/node-runtime-client.ts`
  - `tests/live-gw-node-runtime.e2e.test.mjs`
- Refreshed package docs, contribution notes, TODOs, and orchestration tests to
  match the new backend/profile runtime surface:
  - `README.md`
  - `CONTRIBUTING.md`
  - `TODO.md`
  - `docs/101-LIVE_GW_LOCAL.md`
  - `docs/101-SDK_END_TO_END.md`

### Testing
- `npm run build`

### Added
- Added the canonical live full-cycle backend/BFF `101` so integrators can now
  exercise the real dependency chain in one executable walkthrough:
  - host/tenant activation
  - professional employee provisioning
  - individual-controller profile load
  - individual bootstrap and order confirmation
  - clinical ingestion
  - consent grant
  - professional SMART token request
  - professional IPS read
  - cleanup of consent, individual, employee, tenant, and host
  in:
  - `tests/101-live-full-cycle-bff-runtime.e2e.test.mjs`
- Added dedicated scripts for the new live `101`:
  - `test:e2e:live-full-cycle`
  in:
  - `package.json`
- Added backend/professional high-level helpers so backend consumers and the
  live `101` no longer need to drop to raw runtime plumbing for the current
  professional read flow:
  - `loadBackendProfessionalProfile(...)`
  - `ProfessionalSdk.searchClinicalBundle(...)`
  - `ProfessionalSdk.getLatestIps(...)`
  - `IndividualControllerSdk.revokeProfessionalAccess(...)`
  in:
  - `src/backend-profile-runtime.ts`
  - `src/orchestration/professional-sdk.ts`
  - `src/orchestration/individual-controller-sdk.ts`
  - `src/node-runtime-client.ts`
  - `src/resource-operations.ts`

### Changed
- Repositioned the new live full-cycle `101` as the primary integrator-facing
  walkthrough in:
  - `README.md`
  - `docs/101-LIVE_GW_LOCAL.md`
  - `docs/101-SDK_END_TO_END.md`
- Reworked the professional leg of the live full-cycle `101` so the clinical
  read now goes through the high-level `ProfessionalSdk` instead of a direct
  `NodeHttpClient` call, and the host activation leg now reuses the validated
  shared legal-organization onboarding validation plus
  `OrganizationControllerSdk` transaction input instead of `bootstrap`:
  - `tests/101-live-full-cycle-bff-runtime.e2e.test.mjs`

### Testing
- `npm run build`
- `node --test tests/orchestration.test.mjs tests/resource-operations.test.mjs tests/101-backend-profile-runtime.test.mjs`
- `RUN_LIVE_101_FULL_CYCLE_E2E=0 node --test tests/101-live-full-cycle-bff-runtime.e2e.test.mjs`

## [2.0.2] - 2026-06-18

### Changed
- Bumped the package patch version from `2.0.1` to `2.0.2`.
- Updated dependency targets to:
  - `gdc-common-utils-ts@^2.0.4`
  - `gdc-sdk-core-ts@^2.0.3`
- Updated `activateOrganizationInGatewayFromIcaProof(...)` so plaintext
  activation requests mirror controller communication key metadata into
  `meta.jws.protected` / `meta.jwe.header` using the same shared transport
  contract documented in `gdc-common-utils-ts`:
  - `src/node-runtime-client.ts`
- Added runtime and live-trace coverage for plaintext activation metadata
  generation:
  - `tests/host-onboarding.test.mjs`
  - `tests/live-gw-node-runtime.e2e.test.mjs`
- Re-exported the new backend runtime entry points from the package root and
  added explicit live-test script entry points for profile-runtime/dialogue
  suites:
  - `src/index.ts`
  - `package.json`
- Switched `ConsentInteroperableClaims` to an explicit type-only re-export so
  the node package surface stays clean under ESM/type-aware consumers:
  - `src/consent-claim-helpers.ts`
- Refined node runtime architecture/docs so backend `JobManager` / queue /
  vault ownership and the actor-profile live-suite split are explicit:
  - `ARCHITECTURE.md`
  - `CONTRIBUTING.md`
  - `README.md`
  - `docs/NEXT_STEPS.md`
- Updated the shared dependency target to `gdc-common-utils-ts@^2.0.1`.

### Added
- Added the first backend-generic profile runtime slice on top of the shared v2
  `sdk-core` contracts so backend consumers can converge on one actor-aware
  flow for:
  - `loadProfile(...)`
  - `registerTrustedDevice(...)`
  - `connectToSubjectIndex(...)`
  - `getSubjectIndexComposition(...)`
  in:
  - `src/backend-profile-runtime.ts`
  - `tests/101-backend-profile-runtime.test.mjs`
- Added backend profile-session helpers so one loaded backend profile can
  immediately materialize actor-specific facades through injected runtime
  clients, including:
  - `requireBackendActorSession(...)`
  - `requireBackendIndividualControllerSession(...)`
  in:
  - `src/backend-profile-runtime.ts`
  - `tests/101-backend-profile-runtime.test.mjs`
- Added the first backend individual-controller use-case wrapper on top of the
  generic profile runtime, covering:
  - `loadProfile(...)`
  - `startIndividualOrganization(...)`
  - `confirmIndividualOrganizationOrder(...)`
  - `searchClinicalBundle(...)`
  - `getLatestIps(...)`
  in:
  - `src/individual-controller-backend-runtime.ts`
  - `tests/101-individual-controller-backend-runtime.test.mjs`
- Added one direct backend profile runtime implementation over the current
  injected `RuntimeClient`, so authenticated backend callers can already use
  `loadProfile(...)` without waiting for the future persistent profile/KMS/job
  manager runtime:
  - `src/backend-profile-runtime.ts`
  - `tests/101-backend-profile-runtime.test.mjs`
- Added in-memory profile-session runtime functionality for backend callers:
  - `createJobManagerInMemory(...)`
  - `closeProfile(...)` / `closeBackendProfile(...)`
  - draft job creation/query/submit in the `101` backend walkthrough
  in:
  - `src/backend-profile-runtime.ts`
  - `tests/101-backend-profile-runtime.test.mjs`
- Added one separate live GW E2E slice for the profile-runtime individual
  baseline, entering through `loadProfile(...)` before the current individual
  registration/order/index flow:
  - `tests/live-gw-node-runtime.e2e.test.mjs`

### Testing
- `npm run type-check`
- `npm test`

## [2.0.0] - 2026-06-15

### Added
- Added canonical v2 architecture and contribution rules for the node/server
  actor-aware runtime layer:
  - `ARCHITECTURE.md`
  - `CONTRIBUTING.md`

### Changed
- Rebased runtime resource/lifecycle orchestration onto the shared v2
  `Editor` / `State` surface and operation-first naming:
  - `src/resource-operations.ts`
  - `tests/resource-operations.test.mjs`
  - `tests/host-onboarding.test.mjs`
  - `tests/live-gw-node-runtime.e2e.test.mjs`
- Documented the v2 runtime rule that canonical shared high-level `get...` /
  `set...` methods must be defined in `gdc-common-utils-ts` before being
  consumed in node actor/runtime flows.
- Updated dependency targets to:
  - `gdc-common-utils-ts@^2.0.0`
  - `gdc-sdk-core-ts@^2.0.0`

### Breaking
- Node consumers must align with the v2 shared `Editor` / `State` terminology
  and with `prepare...` operation-family naming where applicable.
- Node runtime wrappers must stop introducing first-class shared semantic
  accessors locally when those `get...` / `set...` methods belong in
  `gdc-common-utils-ts`.

### Added
- Added runtime support for canonical `Communication/_search` submission using
  the shared communication-search bundle contract and exposed it through the
  actor-facing SDK surfaces:
  - `src/resource-operations.ts`
  - `src/node-runtime-client.ts`
  - `src/orchestration/client-port.ts`
  - `src/orchestration/personal-sdk.ts`
  - `src/orchestration/professional-sdk.ts`
  - `src/orchestration/individual-controller-sdk.ts`
- Added runtime coverage for the new communication search flow in:
  - `tests/resource-operations.test.mjs`
  - `tests/node-runtime-client.test.mjs`
  - `tests/orchestration.test.mjs`

### Changed
- Switched the communication search runtime payload from a raw `Parameters`
  body to the canonical shared `search` bundle envelope so the Node runtime
  stays aligned with GW/core shared helpers.

## [0.12.1] - 2026-06-14

### Changed
- Closed the canonical live GW E2E suite on clean Firestore/GCS runs with:
  - fresh host id per execution
  - fresh tenant id per execution
  - fresh individual subject per execution
  - real-TTY-first validation through `npm run test:e2e:live-gw:clean`
- Reworked the live runtime suite so the clinical transport checks run as user
  conversations before the destructive cleanup lifecycle, instead of purging the
  hosted individual/tenant/host in the middle of the suite.
- Consolidated the previous split clinical scenarios into conversation-shaped
  transport tests for:
  - `didcomm-plain`
  - `legacy-fhir`
  reducing duplicate setup/poll loops while keeping the same end-to-end
  coverage of:
  - communication ingestion
  - `DocumentReference` projection visibility
  - `MedicationStatement` indexing visibility
- Tightened local polling defaults for non-blockchain live validation:
  - `LIVE_GW_POLL_INTERVAL_MS=200` by default
  - `LIVE_GW_POLL_TIMEOUT_MS=60000` by default
  - centralized through `createLivePollOptions(...)`
- Added step-level profiling inside the individual lifecycle suite so slow
  cleanup paths are recorded in the debug JSONL output and can be ranked after a
  run without re-instrumenting the test manually.
- Extended the live docs and top-of-file suite JSDoc so the current runtime
  validation does not lose the follow-up contract for the next Node `101`,
  including:
  - `JobManager` orchestration
  - virtual/public API usage
  - actor facades
  - bundle editor/viewer usage
  - consent view model usage
  - conversation-first walkthroughs
- Updated published shared dependency targets to:
  - `gdc-common-utils-ts@^1.24.1`
  - `gdc-sdk-core-ts@^0.11.1`
- Refreshed the lockfile so `gdc-sdk-node-ts@0.12.1` resolves the published npm
  artifacts for those shared packages instead of older baselines.

### Performance Notes Observed In This Release
- A fully green clean Firestore/GCS run still takes roughly three minutes
  because the heaviest latency is no longer the poll interval itself, but the
  cumulative asynchronous cleanup work in the hosted lifecycle.
- Step profiling from the clean live run showed the slowest individual-lifecycle
  steps were:
  - `individual-purge`
  - `tenant-purge`
  - `tenant-disable`
  - `tenant-disable-while-individual-active`
  - `ips-search`
  These timings are now captured directly in the live debug artifacts for the
  next optimization pass.

### Testing
- `npm install gdc-common-utils-ts@^1.24.1 gdc-sdk-core-ts@^0.11.1`
- `node --check tests/live-gw-node-runtime.e2e.test.mjs`
- `npm run test:e2e:live-gw:clean`

## [0.12.0] - 2026-06-13

### Added
- Added public host and hosted-tenant lifecycle support to the Node runtime in:
  - `src/node-runtime-client.ts`
  - `src/orchestration/organization-controller-sdk.ts`
- Added runtime support for:
  - `disableHost(...)`
  - `purgeHost(...)`
  - `disableTenant(...)`
  - `purgeTenant(...)`
- Added local-process helper scripts for live GW validation in:
  - `scripts/local-close.sh`
  - `scripts/run-live-gw-clean.sh`
- Added canonical host/tenant lifecycle coverage in:
  - `tests/host-onboarding.test.mjs`

### Changed
- Rebased the Node host-onboarding surface onto the shared
  `gdc-sdk-core-ts@^0.11.0` hosting facade so the Node runtime keeps a stable
  compatibility import while the canonical orchestration contract now lives in
  the shared neutral package:
  - `src/host-onboarding.ts`
- Updated the node actor-session bridge to the canonical host/tenant
  capabilities introduced by `gdc-common-utils-ts@^1.24.0`, including:
  - `HostingActivateOrganization`
  - `HostingConfirmOrder`
  - `HostingDisableHost`
  - `HostingPurgeHost`
  - `OrganizationDisableTenant`
  - `OrganizationPurgeTenant`
- Expanded the live GW runtime and docs so final validation is explicitly
  real-terminal/TTY-first, clean-run-first, and capable of asserting:
  - tenant disable/purge conflict behavior while descendants still exist
  - host disable/purge conflict behavior while hosted tenants still exist
  - tenant publication removal after tenant disable
  - host publication removal after host disable
  - consolidated DocumentReference and MedicationStatement indexing checks for
    both `didcomm-plain` and `legacy-fhir`
- Refined runtime orchestration, routing, and session wiring around the host
  lifecycle surface in:
  - `src/orchestration/client-port.ts`
  - `src/orchestration/host-onboarding-sdk.ts`
  - `src/resource-operations.ts`
  - `src/session.ts`
  - `src/gdc-session-bridge.ts`
- Updated published shared dependency targets to:
  - `gdc-common-utils-ts@^1.24.0`
  - `gdc-sdk-core-ts@^0.11.0`
- Restored the lockfile to published npm artifacts instead of local
  `file:../...` links so the release tarball is reproducible outside the
  workspace.

### Shared Surface Brought In By Published Dependencies
- `gdc-sdk-core-ts@^0.11.0` now provides the shared hosting facade baseline
  consumed by the Node runtime, including:
  - canonical `HostingControllerFacade`
  - canonical host route/input contracts
  - canonical host/tenant lifecycle request-type helpers
- `gdc-common-utils-ts@^1.24.0` now provides the shared actor/capability and
  lifecycle baseline consumed by the Node runtime, including:
  - canonical `Hosting...` actor capabilities
  - canonical tenant lifecycle capability names
  - tenant lifecycle request constants
  - hosted individual/member DID and related-person identifier updates reused
    by the live runtime flows

### Testing
- `npm install gdc-common-utils-ts@^1.24.0 gdc-sdk-core-ts@^0.11.0`
- `npm run build`
- `npm test`
- `npm run test:e2e:live-gw:clean`

## [0.11.1] - 2026-06-13

### Changed
- Updated published shared dependency targets to:
  - `gdc-common-utils-ts@^1.23.0`
  - `gdc-sdk-core-ts@^0.10.2`
- Replaced the previous workspace-linked install state in `package-lock.json`
  with the published npm artifacts for:
  - `gdc-common-utils-ts@1.23.0`
  - `gdc-sdk-core-ts@0.10.2`
  so the release artifact is reproducible outside the monorepo and no longer
  depends on local `file:../...` links.
- Aligned the runtime package with the now-published shared invoice and
  charge-item claims baseline available through `gdc-common-utils-ts@1.23.0`,
  including:
  - canonical `Invoice.*` claim keys
  - canonical `ChargeItem.*` claim keys
  - repeated invoice + charge-item row builders
  - contextualized `org.hl7.fhir.api.*` invoice/charge-item variants
  - invoice `resource.meta.claims` projection support
- Aligned the runtime package with the now-published
  `gdc-sdk-core-ts@0.10.2` facade baseline so Node runtime releases consume the
  same published neutral surface already merged to `sdk-core/main`, including:
  - lifecycle facade updates
  - license facade updates
  - shared builder/contract exports now packaged in the published tarball
- Kept the runtime source behavior from `0.11.0` intact in this patch release:
  - public organization order confirmation support remains as introduced in
    `0.11.0`
  - live GW billing/transport validation flows from the integration branch are
    now being released to `main` together with the dependency alignment
  - no new runtime API names were introduced beyond the already completed
    `0.11.0` branch surface

### Branch Content Merged To Main In This Release Train
- This release is not only a dependency bump on top of old `main`.
  It also carries the already-implemented branch work that had not yet been
  merged to `main`, including:
  - organization-side order confirmation support
  - expanded commercial/license search and readback flows
  - related-person lifecycle support for individual-member flows
  - live GW transport/execution helper coverage
  - live GW invoice/order readback validation
- The intent of `0.11.1` is therefore:
  - publish the branch functionality to `main`
  - align the package to the published shared dependency versions
  - leave the npm artifact in a clean non-workspace-linked state

### Testing
- `npm install gdc-common-utils-ts@^1.23.0 gdc-sdk-core-ts@^0.10.2`
- `npm test`
- `npm run test:e2e:live-gw` or one of the targeted live GW variants once GW
  CORE is running
- `npm run test:e2e:live-gw:all` when validating both supported transport
  profiles against a live GW CORE target

## [0.11.0] - 2026-06-13

### Added
- Added public organization order confirmation support for portal-managed
  post-payment seat activation in:
  - `src/organization-license-order.ts`
  - `src/node-runtime-client.ts`
  - `src/orchestration/organization-controller-sdk.ts`
- Added live GW transport/execution helpers for the controlled
  `front -> virtual API -> GW CORE` test harness in:
  - `tests/helpers/live-gw-execution-modes.mjs`
  - `tests/helpers/live-gw-suite-profiles.mjs`
  - `tests/helpers/live-gw-transport-profiles.mjs`

### Changed
- Extended individual order confirmation to accept additional commercial
  claims and read back the embedded invoice bundle from GW CORE responses.
- Updated the live E2E suite to validate:
  - complete `mem` lifecycles for `individual` and `professional`
  - `didcomm-plain` clinical ingestion
  - `legacy-fhir` clinical ingestion
  - invoice bundle readback on order responses
- Updated the shared dependency target to `gdc-common-utils-ts@^1.22.0`.

### Testing
- `npm run build`
- `node --test tests/node-runtime-client.test.mjs tests/orchestration.test.mjs`
- `RUN_LIVE_GW_E2E=1 RUN_LIVE_GW_E2E_IPS_INGESTION=1 RUN_LIVE_GW_E2E_INDIVIDUAL_LIFECYCLE=1 LIVE_GW_E2E_TRANSPORT=all LIVE_GW_E2E_EXECUTION_MODE=direct node --test tests/live-gw-node-runtime.e2e.test.mjs`

## [0.10.1] - 2026-06-13

### Added
- Added current lifecycle support for individual-member `RelatedPerson`
  records in the Node runtime:
  - `disableIndividualMember(...)` now submits identifier-first inactive
    lifecycle resources over `RelatedPerson/_batch`
  - `purgeIndividualMember(...)` now uses explicit `RelatedPerson/_purge`
    routes and request types
- Added shared order/offer response parsing helpers in:
  - `src/order-offer-summary.ts`
- Added public Node runtime helpers for commercial/license read-model flows:
  - `searchLicenses(...)`
  - `listLicenses(...)`
  - `searchLicenseOffers(...)`
  - `listLicenseOffers(...)`
  - `searchLicenseOrders(...)`
  - `listLicenseOrders(...)`

### Changed
- Refactored individual-organization lifecycle payload building to reuse the
  shared `IndividualOrganizationLifecycleDraft` instead of duplicating GW
  payload assembly.
- Expanded public actor facades to match implemented runtime capabilities:
  - `OrganizationControllerSdk.searchOrganizationEmployees(...)`
  - `IndividualControllerSdk.searchClinicalBundle(...)`
  - `PersonalSdk.getLatestIps(...)`
- Added `getLatestIps(...)` as a preferred runtime alias on the node client,
  backed by the existing latest-IPS search flow.
- Wired the public organization/individual/personal facades through the new
  shared license search/list surface instead of keeping commercial/license
  readback hidden behind runtime internals.
- Updated individual start/bootstrap wiring to consume canonical offer preview
  parsing instead of returning an empty preview placeholder.
- Re-exported the new lifecycle and order/offer summary surfaces from the
  package root.
- Updated the shared dependency target to `gdc-sdk-core-ts@^0.10.0`.
- Refreshed README/integration/end-to-end docs to reflect:
  - real member lifecycle support
  - shared related-person example fixtures
  - the current runtime contract for `disableIndividualMember(...)` and
    `purgeIndividualMember(...)`
  - the opt-in live GW lifecycle gate

### Testing
- `npm run build`
- `node --test tests/resource-operations.test.mjs tests/node-runtime-client.test.mjs`

## [0.9.1] - 2026-06-11

### Changed
- Updated shared dependency targets to:
  - `gdc-common-utils-ts@^1.20.1`
  - `gdc-sdk-core-ts@^0.9.1`

### Testing
- `npm run build`

## [0.9.0] - 2026-06-10

### Changed
- Updated shared dependency targets to:
  - `gdc-common-utils-ts@^1.20.0`
  - `gdc-sdk-core-ts@^0.9.0`
- Reworked the node discovery layer into a thin compatibility facade that
  re-exports the shared dataspace discovery implementation from
  `gdc-sdk-core-ts`.
- Clarified in the README and `docs/101-DISCOVERY.md` that the canonical GW
  hosting discovery entrypoint is the contextualized hosting-operator
  `/.well-known/dspace-version` URL, not the host root.
- Clarified that the host-scoped GW path segment represents
  `hostCoverageScope + networkType`, not the host legal jurisdiction.

### Testing
- `node --test tests/101-dataspace-resolver.test.mjs tests/101-default-first-dataspace-discovery.test.mjs tests/dataspace-resolver.test.mjs tests/dataspace-resolver-advanced.test.mjs`
- `npm run build`

## [0.8.2] - 2026-06-04

### Changed
- Updated shared dependency targets to:
  - `gdc-common-utils-ts@^1.17.0`
  - `gdc-sdk-core-ts@^0.8.2`

### Testing
- `npm run type-check`
- `npm test`

## [0.8.1] - 2026-06-04

### Changed
- Updated shared dependency targets to:
  - `gdc-common-utils-ts@^1.16.0`
  - `gdc-sdk-core-ts@^0.8.1`
- Tightened node actor-facade enforcement so:
  - `OrganizationControllerSdk` keeps only controller-scoped employee flows
  - `IndividualControllerSdk` enforces consent, ingestion, related-person, and
    digital-twin capabilities
  - `OrganizationEmployeeSdk` enforces its own runtime capabilities
- Updated node actor-session bridge tests to stay aligned with the expanded
  capability split defined in `sdk-core`.

### Testing
- `node --test tests/gdc-session-bridge.test.mjs tests/orchestration.test.mjs`
- `npm run build`

## [0.8.0] - 2026-06-04

### Changed
- Updated shared dependency targets to:
  - `gdc-common-utils-ts@^1.16.0`
  - `gdc-sdk-core-ts@^0.8.0`
- Kept the node runtime aligned with the new shared entry-level employee
  editing model exposed by `sdk-core`.

### Testing
- `npm run build`

## [0.7.0] - 2026-06-04

### Changed
- Updated shared dependency targets to:
  - `gdc-common-utils-ts@^1.15.0`
  - `gdc-sdk-core-ts@^0.7.0`
- Kept the node runtime aligned with the new shared bundle-editing foundation
  used by the employee flow in `sdk-core`.

### Testing
- `npm run build`

## [0.6.6] - 2026-06-02

### Changed
- Updated shared dependency targets to:
  - `gdc-common-utils-ts@^1.14.10`
  - `gdc-sdk-core-ts@^0.6.9`
- Clarified the backend discovery and live GW runtime examples around the
  current default-first and IPS ingestion flows.
- Extended the live GW runtime coverage so the backend example path can ingest
  and validate two medication statements coming from two different IPS bundle
  communications.

### Testing
- `npm test`
- `npm run build`

## [0.6.4] - 2026-06-01

### Changed
- Simplified the `default-first` discovery docs further so integrators seed
  defaults from:
  - ICA authority/domain
  - host authority/domain
  - published provider `tenantId` nested under each host
- Updated the shared dependency target to `gdc-common-utils-ts@^1.14.3` so the
  node runtime can use the new authority-based and tenant-based discovery
  builders.

### Testing
- `npm run type-check`
- `npm test`

## [0.6.3] - 2026-06-01

### Added
- Added a high-level default-first discovery facade for portal/backend usage:
  - `createDefaultFirstDataspaceDiscovery(...)`
  - `DefaultFirstDataspaceDiscovery`
  - `getHosts({ sector, jurisdiction, ... })`
  - `getIndexProviders({ sector, jurisdiction, ... })`
  - `getDigitalTwinProviders({ sector, jurisdiction, ... })`
- Added executable 101 coverage in:
  - `tests/101-default-first-dataspace-discovery.test.mjs`

### Changed
- Rewrote `docs/101-DISCOVERY.md` so the primary integration path is the
  simple portal/backend API rather than the lower-level bootstrap plumbing.
- Updated `README.md` to point integrators at the new default-first discovery
  facade and 101 test.

### Testing
- `npm run type-check`
- `npm test`

## [0.6.1] - 2026-06-01

### Changed
- Updated shared dependency targets to:
  - `gdc-common-utils-ts@^1.14.0`
  - `gdc-sdk-core-ts@^0.6.1`
- Kept the node resolver/docs aligned with the shared `default-first`
  bootstrap guidance added in `gdc-common-utils-ts`.

### Testing
- `npm test`

## [0.6.0] - 2026-05-29

### Added
- Added the first backend/BFF-facing dataspace discovery runtime surface:
  - `src/discovery/DataspaceResolver.ts`
  - `src/discovery/types.ts`
  - `src/discovery/index.ts`
- Added public root exports for the dataspace discovery abstraction.
- Added focused resolver tests covering:
  - hosting-operator resolution contract specialization
  - published-provider resolution contract specialization

### Changed
- Updated the shared dependency targets to:
  - `gdc-common-utils-ts@^1.13.0`
  - `gdc-sdk-core-ts@^0.6.0`
  so the
  node runtime can consume the new dataspace discovery semantic DTOs and EU
  coverage helpers.
- Updated `TODO.md` and `docs/101-DISCOVERY.md` to document the staged
  implementation path:
  - common-utils semantic parsing first
  - node resolver orchestration second
  - host catalog publication later in gateway/ICA repos
- Clarified that the resolver `fetcher` dependency is optional and defaults to
  the Node runtime `globalThis.fetch`, while remaining injectable for tests,
  fallback/cache, and transport control.

### Testing
- `npm test -- tests/dataspace-resolver.test.mjs`

## [0.5.2] - 2026-05-28

### Changed
- Updated shared dependency target to `gdc-common-utils-ts@^1.11.0`.
- Clarified backend onboarding documentation around `Organization.hasCredential.material`, `Person.hasCredential.material`, and `SoftwareApplication.material`, including RFC 7638 / RFC 9278 key-id guidance.

### Testing
- `npm test`

## [0.5.2] - 2026-05-28

### Changed
- Updated `docs/101-SDK_END_TO_END.md` so legal-organization and
  software-application trust examples explain the key-binding semantics for:
  - `Organization.hasCredential.material`
  - `Person.hasCredential.material`
  - `SoftwareApplication.material`
- Clarified RFC 7638 JWK thumbprints and RFC 9278 URN representation in the
  backend onboarding/bootstrap narrative.
- Updated the shared `101-VP_TOKEN.md` link to GitHub.

## [0.5.1] - 2026-05-27

### Changed
- Updated shared dependency targets to:
  - `gdc-common-utils-ts@^1.10.0`
  - `gdc-sdk-core-ts@^0.5.1`
- Clarified onboarding capability examples to use the clearer `IndexProvider`
  / `IndexReader` naming.
- Clarified runtime bootstrap documentation around mockable
  `SoftwareApplication` VC input versus optional compact `runtimeVpToken`
  reuse in demo/bootstrap mode.

### Testing
- `npm test`

## [0.3.3] - 2026-05-27

### Changed
- Clarified `docs/101-SDK_END_TO_END.md` so host onboarding examples separate:
  - tenant business sector
  - legacy `HostRouteContext.sector` naming
  - host trust/network selection semantics
- Added explicit runtime-proof guidance for ICA-issued software/runtime
  `vp_token` usage during SDK initialization.
- Extended `NodeHttpClient` so `runtimeVpToken` can be wired as the default
  `Authorization: Bearer ...` value in demo/compat deployments when no explicit
  transport bearer is provided.

### Testing
- `npm test`

## [0.3.2] - 2026-05-26

### Changed
- Reduced `docs/101-SDK_INTEGRATION.md` from a duplicated tutorial into a short runtime/API map that points beginners to `docs/101-SDK_END_TO_END.md` for the full copy/paste flow.
- Kept the integration guide focused on:
  - package/facade selection
  - method-to-flow mapping
  - shared builder references
  - contract notes and discovery status

### Testing
- Doc-only change; no runtime surface change.

## [0.3.1] - 2026-05-26

### Changed
- Updated the public host/professional activation surface so `activateOrganizationInGatewayFromIcaProof(...)` documents the typed `service` activation block instead of a reduced inline shape.
- Aligned onboarding docs with the canonical activation naming and capability rules:
  - `organizationActivation` as the example variable name
  - legal-organization activation always includes `service.url` and `service.capabilities`
- Updated dependency targets to `gdc-common-utils-ts@^1.7.0` and `gdc-sdk-core-ts@^0.3.2`.

### Testing
- `npm run build`
- `npm test`

## [0.3.0] - 2026-05-25

### Changed
- Switched published runtime imports from workspace-relative `../../gdc-sdk-core-ts/dist/...` paths to the package import `gdc-sdk-core-ts`, so the npm artifact works outside the monorepo checkout.
- Aligned shared dependencies to `gdc-common-utils-ts@^1.6.0` and `gdc-sdk-core-ts@^0.3.0`.
- Kept the SDK documentation linked to the canonical shared lifecycle and `101` docs instead of package-local duplicated examples.

### Testing
- `npm run build` passes.
- `npm test` passes.

## [0.2.1] - 2026-05-24

### Changed
- Updated README and `101-SDK_INTEGRATION.md` to document the shared consent-access model, missing-permission evaluation flow, canonical permission-request `Communication`, and subject-scoped lookup by identifier, thread id, or linked CID.

### Testing
- `npm run type-check` passes after the consent-access documentation and re-export alignment.

## 0.2.0 - 2026-05-23

### Added
- Promoted the node runtime alignment with shared bootstrap, VP, SMART, and activation contracts to the first minor release line.
- Added live GW trace support, canonical host activation/controller binding flow coverage, and owner-vs-legal-representative documentation updates.

### Changed
- Aligned the shared dependency to `gdc-common-utils-ts@^1.5.0`.
- Kept the neutral runtime naming (`ActorSession`, `RuntimeClient`, etc.) while preserving legacy aliases for migration.

### Testing
- `npm test` passes against the packaged `gdc-common-utils-ts` artifact, with live GW tests kept as explicit opt-in.

## 0.1.2 - 2026-05-21

### Added
- Expanded TDD coverage for lifecycle-oriented node helpers and facades, including create/update/search flows, polling not-found and timeout paths, direct-client versus fallback submit-and-poll orchestration, and missing-data handling in device activation and SMART token exchanges.
- SDK contract examples are now consumed from `gdc-common-utils-ts/examples` instead of package-local test fixtures.

### Changed
- Added temporary legacy compatibility exports in `legacy-compat.ts` so downstream packages still importing legacy `Gdc*` symbols and `*Simple*` helpers can run while migrating.
- Kept `NodeHttpClient` focused on generic runtime transport/orchestration concerns.
- README, `101-SDK_INTEGRATION.md`, and JSDoc now point to shared request/response contract examples in `gdc-common-utils-ts`.

## 0.1.1 - 2026-05-20

### Changed
- Removed `Gdc` prefixes from Node runtime public surface and aligned imports with renamed core contracts.
- Rebuilt runtime artifacts so `dist` matches the neutral naming used in `src`.
- Rebased Node clinical search/channel typing on core contracts to reduce drift:
  - `CommunicationIngestionInput.communicationPayload` now uses core `CommunicationInput`
  - `ClinicalDateRange` now aliases core `DateRange`
  - `ClinicalBundleSearchInput` now derives from core `BundleSearchQuery` (keeping Node-only polling/request extensions)
- Removed `Simple` suffixes from public runtime contracts/methods where names are already explicit:
  - `GrantProfessionalAccessInput/Result`, `grantProfessionalAccess(...)`, `grantProfessionalAccessWithDeps(...)`
  - `SmartTokenRequestInput`, `requestSmartToken(...)`, `requestSmartTokenWithDeps(...)`
  - `IndividualOrganizationBootstrapInput`, `IndividualOrganizationStartResult`, `startIndividualOrganization(...)`, `startIndividualOrganizationWithDeps(...)`
  - `IndividualOrganizationConfirmOrderInput`, `confirmIndividualOrganizationOrder(...)`, `confirmIndividualOrganizationOrderWithDeps(...)`
  - `LegalOrganizationOrderInput`, `confirmLegalOrganizationOrder(...)`, `confirmLegalOrganizationOrderWithDeps(...)`
  - `EmployeeDeviceActivationRequestInput`, `activateEmployeeDeviceWithActivationRequest(...)`, `activateEmployeeDeviceWithActivationRequestWithDeps(...)`
  - `resolvePollOptionsFromSeconds(...)`
- Renamed internal module filenames to remove `simple-*` path names:
  - `simple-poll-options.ts` -> `poll-options.ts`
  - `simple-smart-token.ts` -> `smart-token.ts`
  - `simple-individual-start.ts` -> `individual-start.ts`
  - `simple-individual-onboarding.ts` -> `individual-onboarding.ts`
  - `simple-host-onboarding.ts` -> `host-onboarding.ts`
  - `simple-device-activation.ts` -> `device-activation.ts`
  - matching test file renames under `tests/`
- Moved neutral polling contracts to `gdc-sdk-core-ts` and consume/re-export them from node runtime seams:
  - `SubmitPayload`, `AsyncPollRequest`, `SubmitResponse`, `PollOptions`, `PollResult`, `SubmitAndPollResult`
- `poll-options.ts` now reuses core `resolvePollOptionsFromSeconds(...)` implementation.

### Testing
- `npm run type-check` passes.
- `npm run build` passes.

## 0.1.0 - 2026-05-18

### Added
- Created `gdc-sdk-node-ts` as the target Node runtime package in the converged `gdc-*` SDK family.
- Added `GdcNodeActorSession` as the first Node-side runtime session primitive.
- Added Node bridge helpers:
  - `createNodeActorSessionsFromDescriptor`
  - `createNodeActorSessionsFromFacades`
  - `createNodeActorSessionFromFacade`
- Wired the package to consume actor/capability contracts from `gdc-sdk-core-ts`.
- Added first runtime orchestration layer in the target package:
  - `GdcHostOnboardingSdk`
  - `GdcOrganizationControllerSdk`
  - `GdcOrganizationEmployeeSdk`
  - `GdcIndividualControllerSdk`
  - `GdcIndividualMemberSdk`
  - `GdcProfessionalSdk`
- Added `GdcNodeRuntimeClient` as the migration seam between the legacy SDK implementation and the new runtime package.
- Added shared polling/runtime types and `submitAndPollWithClient` / `submitAndPollWithMethods` helpers so actor facades can depend on a package-owned async orchestration primitive instead of legacy inline implementation.
- Added `resolveSimplePollOptions` as the converged seconds-to-milliseconds helper for simple runtime flows.
- Added target-package helpers for simple onboarding order confirmations:
  - `confirmLegalOrganizationOrderSimpleWithDeps`
  - `confirmIndividualOrganizationOrderSimpleWithDeps`
- Added `startIndividualOrganizationSimpleWithDeps` as the converged explicit registration step for individual/family onboarding.
- Added `requestSmartTokenSimpleWithDeps` as converged runtime helper for SMART token exchange and `openid-smart` token acquisition.
- Added `activateEmployeeDeviceWithActivationCodeWithDeps` and `activateEmployeeDeviceWithActivationCodeSimpleWithDeps` as converged runtime helpers for exchange + DCR device activation.
- Added converged resource-operation helpers for:
  - organization employee creation
  - IPS/FHIR import
  - RelatedPerson upsert
  - Communication ingestion
  - professional access consent grant
  - digital twin generation
- Added `.gitignore` with `test-results/` excluded from git.
- Added first live GW E2E suite in `tests/live-gw-node-runtime.e2e.test.mjs`.
- Added `test:e2e:live-gw` script and JSONL artifact convention for:
  - `test-results/live-gw-node-runtime-debug-*.jsonl`
  - `test-results/live-gw-http-trace-*.jsonl`
- Added `confirmIndividualOrganizationOrderSimple` to the `GdcNodeRuntimeClient` seam and `GdcIndividualControllerSdk` facade.

### Changed
- Node-side actor session creation now defensively filters capabilities per actor, even when a facade is manually over-populated.
- Node actor-scoped facades now resolve `submitAndPoll` through the target runtime helper, falling back to `submitBatch + pollUntilComplete` when the runtime client does not implement `submitAndPoll` directly.
- Node runtime ownership now includes simple polling option normalization and canonical order-confirmation payload construction for both host legal onboarding and family/individual order confirmation.
- Node target facades now expose `startIndividualOrganizationSimple` as an explicit E2E-faithful onboarding step while continuing to exclude `bootstrapIndividualOrganizationSimple`.
- Removed `bootstrapIndividualOrganizationSimple` from the target Node actor-facade surface; it remains legacy compatibility only in `dataspace-client-sdk-node`.
- Node target runtime now owns explicit post-onboarding steps for SMART token acquisition and device activation.
- Node target runtime now owns most explicit business operations previously concentrated in `dataspace-client-sdk-node/src/client.ts`, leaving the legacy package increasingly as transport/path compatibility.

### Security
- Documented `dataspace-client-sdk-node` as a legacy migration source, not the final package target.
- Established the rule that actor-scoped Node sessions must never inherit foreign capabilities from a malformed facade descriptor.

### Testing
- Added package-level tests for:
  - Family descriptor expansion into scoped node sessions
  - defensive filtering of facade capabilities
  - actor facade delegation through `GdcNodeRuntimeClient`
  - actor-session materialization of role-scoped facades
  - `submitAndPoll` fallback through `submitBatch + pollUntilComplete`
  - canonical legal-order and family-order simple helper payload generation
  - canonical SMART token and device activation helper flows
  - canonical employee/consent/ingestion/digital-twin helper flows
  - migration target status
  - first live GW validation of actor-scoped facades through `GdcNodeActorSession`
