# Node SDK End-to-End 101

> 101 note
> - Teach here: the highest-level `sdk-node` actor/profile/runtime surface after shared authoring in `gdc-common-utils-ts`.
> - Reuse lower-layer contracts from `sdk-core` and `common-utils` instead of re-teaching raw claims or low-level editors.
> - For clinical payloads, teach either one explicit section as
>   `batch|collection + Communication.topic`, or several
>   sections as a document `Bundle` with `Composition` first.
> - Read [101-README.md](./101-README.md) for the ordered path and keep actor role plus submit/poll explicit.


This is the main onboarding guide for backend developers integrating
`gdc-sdk-node-ts`.

Teaching rule for this `101`:

- start from end-to-end journeys before low-level runtime details
- keep organization and individual journeys separate
- keep employee create, employee search, and employee lifecycle as separate
  ideas when they appear

Use this file first when you want:

- one ordered reading path
- end-to-end flows instead of isolated snippets
- copy/paste examples with the current SDK surface
- a clear separation between:
  - legal organization flows
  - individual subject flows
  - permissions
  - IPS import
  - SMART/search

Live-test boundary:

- this SDK guide is about runtime execution and high-level facade calls
- the live E2E suite simulates a controlled `virtual API` so GW CORE can be
  tested in a realistic but deterministic environment
- that `virtual API` is only a harness for tests
- the current harness assumes the future `user job manager` local queue is
  disabled, so each high-level call is executed directly
- it should not be confused with the final product BFF or with the future
  app-side user job manager

Live execution rule:

- the authoritative live E2E run is the one executed from the user's real
  terminal/TTY
- AI agent sandboxes may fail for reasons unrelated to GW CORE behavior:
  localhost restrictions, Docker isolation, DNS resolution, Firestore/GCS
  egress, or other sandbox networking limits
- when that happens, the user-terminal run is the result that matters for
  release validation

Current execution-mode rule:

- `LIVE_GW_E2E_EXECUTION_MODE=direct` is the supported live-test mode today
- future queued execution belongs to the later app-side `user job manager`
  phase and is intentionally outside this guide

If you need lower-level runtime details after this guide, open:

- [101-ORGANIZATION_CONTROLLER_LIFECYCLE.md](./101-ORGANIZATION_CONTROLLER_LIFECYCLE.md)
  Narrow, reproducible controller-only lifecycle:
  onboarding, `_issue`, `_exchange`, `_dcr`, disable, purge, and seat
  preservation across recovery.
- [../tests/101-live-full-cycle-bff-runtime.e2e.test.mjs](../tests/101-live-full-cycle-bff-runtime.e2e.test.mjs)
  Executable live tutorial for the full backend/BFF dependency chain:
  host/tenant, professional employee, individual, consent, SMART, read,
  cleanup.
- [101-SDK_INTEGRATION.md](./101-SDK_INTEGRATION.md)
- [gdc-sdk-core-ts/docs/101-SDK_FLOWS.md](https://github.com/Global-DataCare/gdc-sdk-core-ts/blob/main/docs/101-SDK_FLOWS.md)
- [gdc-common-utils-ts/docs/101-CONSENT_ACCESS.md](https://github.com/Global-DataCare/gdc-common-utils-ts/blob/main/docs/101-CONSENT_ACCESS.md)
- [gdc-common-utils-ts/docs/101-VP_TOKEN.md](https://github.com/Global-DataCare/gdc-common-utils-ts/blob/main/docs/101-VP_TOKEN.md)

## Index

1. [What this SDK owns](#1-what-this-sdk-owns)
2. [What package to open for each question](#2-what-package-to-open-for-each-question)
3. [The two main journeys](#3-the-two-main-journeys)
4. [Install and imports](#4-install-and-imports)
5. [Backend communication bootstrap](#5-backend-communication-bootstrap)
6. [Journey A: Legal organization to professional access](#6-journey-a-legal-organization-to-professional-access)
7. [Journey B: Individual subject to IPS import and search](#7-journey-b-individual-subject-to-ips-import-and-search)
8. [Permissions and invitation model](#8-permissions-and-invitation-model)
9. [Lifecycle 101](#9-lifecycle-101)
10. [Common mistakes to avoid](#10-common-mistakes-to-avoid)
11. [Copy/paste checklist for docs and examples](#11-copypaste-checklist-for-docs-and-examples)
12. [Source files behind these examples](#12-source-files-behind-these-examples)

## 1. What this SDK owns

`gdc-sdk-node-ts` is the runtime package for Node backends.

It owns:

- HTTP runtime calls to GW
- submit/poll orchestration
- onboarding flows
- employee creation
- consent-related index-data submission
- compatibility execution for the legacy direct `RelatedPerson` route
- `Communication` ingestion
- SMART token requests
- subject document search via FHIR params such as `Composition.section`

It does not own the canonical business contract by itself.

Every asynchronous call has two distinct HTTP boundaries. The initial submit
must return a successful `2xx` before the SDK polls. If that first request is
rejected, for example with `401`, the SDK throws `GatewaySubmitError` with the
original `status`, `body`, `location` and `OperationOutcome`; it makes no poll
request. Catch that error at the BFF boundary and report the original
authentication/authorization failure. A later `404` from a response endpoint
must never replace it.
Applications can use `error instanceof GatewaySubmitError`, then read
`error.status` and `error.body`; no route, thread identifier or polling URL has
to be reconstructed by the application.

Those responsibilities are split like this:

- `gdc-sdk-node-ts`
  runtime execution
- `gdc-sdk-core-ts`
  shared business helpers and normalized payload builders
- `gdc-common-utils-ts`
  constants, examples, cryptography helpers, DID builders, shared example data

## 2. What package to open for each question

Open `gdc-sdk-node-ts` when your question is:

- what class do I instantiate
- what method do I call
- what runtime result do I get back

Open `gdc-common-utils-ts` when your question is:

- how do I author the canonical step-by-step payloads
- what editor/reader already expresses this shape
- what shared example already exists for this flow

Open `gdc-sdk-core-ts` when your question is:

- how do permissions get evaluated
- how do invitation payloads get normalized
- how do I build a communication/document helper payload

Open `gdc-common-utils-ts` when your question is:

- what constants should I use
- what example input shape already exists
- how do I build `did:web` values consistently

## 3. The two main journeys

For new integrators, the SDK is easier to understand if you separate the two
main business journeys.

Journey A: legal organization side

1. choose one organization-registration entry path:
   - canonical: `_transaction` followed by the returned Order
   - legacy compatibility: ICA `_verify`, GW `_activate`, then the returned Order
2. finish the controller according to the chosen path:
   - canonical: retain the activation code and enroll the controller device
     through the high-level exchange + DCR continuation
   - legacy: `_activate` already binds the historical representative's submitted
     public key; do not enroll that bootstrap controller again through DCR
3. create employee or professional
4. activate each later service-controller/employee device through the
   high-level exchange + DCR continuation
5. request SMART token

Journey B: individual subject side

1. create individual organization or subject index
2. confirm returned order or offer
3. create permissions for a professional or caregiver
4. import IPS or FHIR content
5. search latest IPS or a clinical bundle with FHIR params such as `Composition.section`

Do not mix those journeys into one mental model.

Important semantic split:

- legal organization activation uses controller/legal representative semantics
- individual bootstrap uses subject-owner semantics
- individual bootstrap is not `individual _activate`

## 4. Install and imports

Copy/paste starter:

```ts
import {
  NodeHttpClient,
  HostOnboardingSdk,
  OrganizationControllerSdk,
  ProfessionalSdk,
  ServerProfileSessionManager,
  NodeManagedWallet,
  ActorKinds,
  IndividualControllerSdk,
  IndividualMemberSdk,
  readCommercialOfferId,
  readActivationCode,
  createCommMsgExtendedDraft,
  attachBundleToCommMsgExtendedDraft,
  createCommunicationOutboxJobFromCommMsgExtendedDraft,
  initializeCommunicationIdentity,
  type HostRouteContext,
  type TenantContext,
} from 'gdc-sdk-node-ts';

import { CryptographyService } from 'gdc-common-utils-ts';
import { HostNetworkTypes } from 'gdc-common-utils-ts/constants/network';
import {
  ClaimsOrganizationSchemaorg,
  ClaimsPersonSchemaorg,
  ClaimsServiceSchemaorg,
  DataspaceSectors,
  HealthcareActorRoles,
  HealthcareConsentPurposes,
  HealthcareConsentActions,
  HealthcareBasicSections,
  ServiceCapability,
  ResourceTypesFhirR4,
  SmartGatewayScopesFhirR4,
  FhirIpsCreatorKinds,
  buildControllerBindingInput,
  buildOrganizationDidWeb,
  buildProfessionalDidWeb,
  buildIndividualDidWeb,
  buildScopeSmartCompositionAccess,
} from 'gdc-common-utils-ts';
import {
  isEuCountryCode,
  normalizeCountryCode,
} from 'gdc-common-utils-ts/constants/eu-countries';
```

Research-access naming note:

- in high-level developer documentation, call the twin-search consumer surface
  `DigitalTwinSdk`
- the executable Node façade is public and can be obtained from an authorized
  employee or professional session with `session.asDigitalTwin()`

## 5. Backend communication bootstrap

This is the minimum runtime setup most backends need before calling any flow.

If your integration only needs legal-organization onboarding and does not need
to model the portal/backend software as a separately authorized application,
read this section quickly and skip the software-credential details for now.

What this bootstrap does today:

- initializes the Node runtime client with route context and app identity
- initializes the technical communication identity used by the runtime when it
  needs signing/encryption keys for transport profiles
- does not initialize an ICA-authorized software application identity because
  that ICA credential profile is not implemented yet

What this bootstrap does not do today:

- it does not define `bearerToken` as the canonical proof that the
  portal/backend software is an ICA-authorized runtime across node operators
- it does not yet implement a first-class ICA app-service-proof exchange/refresh
  lifecycle inside `gdc-sdk-node-ts`

There are two different initializations here:

1. portal/backend application identity for GW headers and policy
2. technical communication identity for transport keys

They are not the same thing.

- `appId`
  identifies the portal/backend application towards GW CORE
- `entityId` in `initializeCommunicationIdentity(...)`
  identifies the local technical communication profile of the backend/app
  process that owns the transport keys
- controller/professional/subject DIDs
  identify human/domain actors

Use-case split:

- legal organization onboarding:
  you mainly care about the controller/legal-representative proof
- software application trust:
  you additionally care about the technical identity of the portal/backend
  software and its communication key binding

Software application trust is a TODO described after the executable bootstrap;
it is not an input to the current organization/controller flow.

Do not teach `entityId` as if it were the organization id.

```ts
const jurisdiction = normalizeCountryCode(
  organizationForm.address.addressCountry,
);
if (!isEuCountryCode(jurisdiction)) {
  throw new Error('Organization address country must be an EU ISO-2 code.');
}

const tenantContext: TenantContext = {
  tenantId: 'acme-id',
  jurisdiction,
  sector: DataspaceSectors.HealthCare,
};

const hostOnboardingRoute: HostRouteContext = {
  jurisdiction,
  hostNetwork: HostNetworkTypes.Test,
};

const cryptography = new CryptographyService(cryptoHelper);

// Load this stable seed from the portal's protected wallet record and decrypt
// it with the portal KMS/KEK. Never generate a new seed on every process start.
const runtimeSeedMaterial = await portalKms.decrypt(
  protectedRuntimeWallet.encryptedSeed,
);

const deviceIdentity = await initializeCommunicationIdentity({
  // Stable technical runtime id stored with encryptedSeed. It is not the
  // participant DID, controller DID, email or tenant id.
  entityId: protectedRuntimeWallet.runtimeId,
  cryptography,
  includeVcSigningKey: true,
  seedMaterial: runtimeSeedMaterial,
});

const client = new NodeHttpClient({
  baseUrl: 'https://gw.example.org',
  ctx: tenantContext,
  appInfo: {
    appId: 'https://portal.example.org',
    appType: 'Organization',
    sector: tenantContext.sector,
  },
});
```

`portalKms` and `protectedRuntimeWallet` represent application-owned custody,
not SDK or GW payloads. `protectedRuntimeWallet` contains the non-secret stable
`runtimeId` and the KMS-encrypted seed. See
[101-WALLET_CONTEXT_AND_KEY_CUSTODY.md](./101-WALLET_CONTEXT_AND_KEY_CUSTODY.md)
for the complete persistence and restart contract.

### TODO: ICA-authorized software application identity

`SoftwareApplicationCredential` issuance is not implemented by the current ICA
flow. Therefore this 101 does not fabricate a `softwareApplicationCredentialMock`,
does not read a participant DID or software VC from deployment environment
variables, and does not present an application VP as a currently required
bootstrap input.

When ICA implements that profile, add a separate tested flow that:

1. obtains the real ICA-issued software/application credential;
2. reads the ICA issuer and software subject DID from that signed credential;
3. reads the participant DID from the organization profile persisted after
   onboarding, never from one global `PARTICIPANT_DID` environment variable;
4. creates short-lived application proof from protected runtime keys; and
5. passes that proof through a typed high-level SDK method with renewal and
   revocation behavior.

Until then, ordinary organization/controller onboarding uses the ICA
organization and representative proofs documented in Journey A. Transport
authentication remains a separate operator/deployment concern.

What each value means:

- `deviceIdentity`
  technical communication identity for the backend/app profile
- `runtimeSeedMaterial`
  plaintext seed available only inside the trusted backend while reconstructing
  the runtime wallet; its durable form is encrypted by the portal KMS/KEK
- `protectedRuntimeWallet.runtimeId`
  stable non-secret technical wallet identifier persisted beside the encrypted
  seed; it is not a participant, organization or controller DID
- `Organization.hasCredential.material`
  public cryptographic material of the organization when that binding is
  carried in an ICA-issued organization credential
- `Person.hasCredential.material`
  public cryptographic material of the controller/person when that binding is
  carried in an ICA-issued representative credential
- `tenantContext`
  tenant-scoped route context used by subject and organization runtime calls
- `hostOnboardingRoute`
  host-registry routing context for legal organization activation flows
- `client`
  runtime executor used by the role-oriented facades

Important:

- `tenantContext.sector` is the business sector path for tenant routes such as
  `health-care`
- `HostRouteContext.hostNetwork` is the preferred host routing field
- legacy `HostRouteContext.sector` remains as a compatibility alias
- current GW/gwtemplate deployments use the canonical
  `HostNetworkTypes` values such as `Test`, `TestNetwork`, or
  `Network`
- `controllerDid` and `hostDid` exist as optional route fields for some payloads,
  but they should not be introduced in the first example unless the flow really
  needs them
- this guide intentionally does not prescribe `bearerToken` in the bootstrap
  snippet because transport auth depends on operator policy and deployment
- in current `gwtemplate-node-ts`, `vp_token` is the canonical activation proof,
  while HTTP `Authorization: Bearer ...` is a separate transport/auth concern
- for `identity/auth/_exchange`, current `gwtemplate-node-ts` documents the
  Bearer token specifically as a Firebase/OIDC `id_token`
- other deployments may front GW with API key, proxy auth, or another trusted
  backend token, so if you need custom auth headers use `defaultHeaders`

Planned alignment note:

- the repos do not yet expose one finalized cross-operator contract for
  ICA-authorized software/application identity at SDK initialization time
- the intended direction is to keep these three identities separate:
  - ICA activation proof for organization/controller onboarding
  - technical communication identity from `initializeCommunicationIdentity(...)`
  - transport/session auth header such as HTTP Bearer or API key
- if you need one sentence for the current `101`:
  - today the SDK initializes with `appInfo`, route context and protected
    technical communication keys; the ICA software/application trust lifecycle
    is a TODO and must not be represented by a fabricated credential
- if ICA later finalizes a runtime/software VC profile, the SDK docs should
  treat that proof as a fresh ICA-backed `vp_token` or equivalent signed proof
  for the service/device runtime, with explicit renewal when the VP or VC
  expires
- that future proof should be renewed/refreshed when the VP expires or when the
  underlying ICA VC is no longer valid, instead of being treated as a permanent
  static API key
- until that contract is finalized, do not document `bearerToken` as if it were
  already the ICA proof for the portal/backend software itself

### 5.0.1 Three separate trust layers

When documenting backend bootstrap, keep these layers separate:

- ICA onboarding proof
  the `vp_token` used in legal organization activation and other ICA-governed
  trust/bootstrap flows
- technical communication identity
  the local signing/encryption keys created by
  `initializeCommunicationIdentity(...)` for the runtime channel
- transport/session authentication
  HTTP `Authorization`, API key, proxy token, or another deployment-specific
  access mechanism

Current contract summary:

- `NodeHttpClient(...)` needs route context, base URL, and optional transport
  auth configuration
- the compatibility `runtimeVpToken` option is not evidence that ICA currently
  issues a software application credential and is intentionally omitted from
  the 101 bootstrap
- `initializeCommunicationIdentity(...)` prepares the runtime communication keys
- a future ICA-authorized software/application proof may be required in addition,
  with a finalized exchange/refresh contract that is not yet fully closed in
  ICA

### 5.1 Two deployment modes

Simple / compatibility mode:

- useful for local demos and incremental integration
- may use plain JSON or legacy compatibility transport
- FAPI and encrypted DIDComm are not the first concern

Secure mode:

- app identity still starts with `appId` / `appVersion`
- technical communication identity uses `initializeCommunicationIdentity(...)`
- transport uses FAPI and encrypted DIDComm
- in the stricter GW FAPI profile, the authorization request/response layer
  can carry encrypted JWE material in the `request` / `response` parameters
  around the portal or browser flow
- communication keys are the PQC-capable technical channel keys, not the human
  controller keys

## 6. Journey A: Legal organization to professional access

### 6.1 Create the facade

```ts
const hostOnboardingSdk = new HostOnboardingSdk(client);
const organizationControllerSdk = new OrganizationControllerSdk(client);
const professionalSdk = new ProfessionalSdk(client);

const profileSessions = new ServerProfileSessionManager({
  // Durable BFF repository for profile metadata and protected envelopes. It
  // does not receive or persist the plaintext PIN or wallet seed.
  store: profileStore,

  // Host-custody wrapping boundary, normally backed by Cloud KMS in a BFF.
  // This is an independent factor from the profile PIN.
  sealer: profileSealer,

  // GW origin used internally for exchange, DCR and SMART-token operations.
  gatewayBaseUrl: 'https://gw.example.org',

  // Resolves the public recipient key used when the SDK encrypts DIDComm.
  // It does not expose or reuse the controller's private signing key.
  resolveRecipientJwk,

  // One application identity shared by every managed user/controller wallet.
  // This is not a wallet runtimeId, tenant id, profile id or user id.
  appInfo: {
    appId: 'https://professional.example.org',
    appType: 'Organization',
    sector: 'health-care',
  },
});
```

### 6.2 Choose exactly one organization-registration path

The two paths do **not** have the same first-controller continuation:

- canonical `_transaction` + Order returns the activation code used to enroll
  the modern controller device at [6.5](#65-activate-a-modern-controller-or-employee-device-without-authoring-dcr);
- legacy `_activate` receives `controllerBinding` with the historical
  representative's public key and binds that bootstrap controller during
  activation. Do not call profile enrollment, `Token/_exchange` or
  `Device/_dcr` again for that same legacy binding.

Canonical path for new integrations:

```ts
const registration = await hostOnboardingSdk
  .submitLegalOrganizationVerificationTransaction(
    hostOnboardingRoute,
    verificationInput,
  );

const offerId = readCommercialOfferId(registration);
const confirmed = await hostOnboardingSdk.confirmLegalOrganizationOrder(
  hostOnboardingRoute,
  { offerId },
);

const controllerActivationCode = readActivationCode(confirmed);
```

`verificationInput`, `readCommercialOfferId(...)` and
`readActivationCode(...)` come from exported shared authoring
and response readers. The portal must not copy Bundle traversal or claim paths.

Legacy compatibility path (no DCR continuation for the submitted historical
representative binding):

```text
ICA _verify -> GW _activate -> returned Offer -> Order/_batch
              -> historical representative key already bound
```

The legacy path preserves the verified historical representative as the first
controller by binding the key submitted in `controllerBinding` during
`_activate`. It must not register that same bootstrap controller again through
DCR. A separately designated technical controller still completes its own
`_issue`, activation-code exchange and device registration; the historical
representative key is never copied to that actor.

<a id="legacy-pdf-verify-activate"></a>

#### 6.2.1 Legacy `_activate` input

Use this when the integrator already has:

- `vpToken` from ICA or trust bootstrap
- presenter signing key id used to sign the VP
- controller alias only when the caller must still pass explicit demo bootstrap
  material
- controller DID if the request must carry explicit controller bootstrap material
- the professional-role public signing key (`publicSignKey`), for example the
  existing ES256K legal-representative key
- the controller wallet's public communication JWKS (`publicKeys`): a separate
  DIDComm signing key plus encryption key; these are optional in the ICA/GW
  binding shape but required when the portal will use encrypted communication
- business registration claims

Normal production expectation:

- the ICA-issued representative VC should already carry:
  - `credentialSubject.sameAs`
  - `credentialSubject.hasCredential.material`
- in that case, the client should treat `controller.sameAs` as optional and
  only send the normal activation input plus business claims

Demo/local fallback only:

- if the ICA VC still does not carry the representative contact/binding data,
  the caller may pass:
  - `additionalClaims[ClaimsPersonSchemaorg.email]` for GW admin bootstrap
  - `controller.sameAs` only as an explicit temporary bootstrap alias
- for email-based identity, canonical `sameAs` is `urn:multibase:z...`, not
  `mailto:...`

If your team needs the exact VP construction steps before this call, open
`gdc-common-utils-ts/docs/101-VP_TOKEN.md`. That file explains how to:

- assemble the VP payload
- append the organization and representative VCs
- prepare the `header.payload` signing input
- build the final compact `vp_token` string

Copy/paste example:

```ts
const orgControllerDid = 'did:web:people.acme.org:controllers:primary';
const emailControllerOrg = 'legal.rep@acme.org';
const controllerSameAs = normalizeSameAsHash(emailControllerOrg);

// One technical wallet per controller device/runtime. Keep this context and
// the KMS-encrypted seed stable. The portal does not persist private JWKs:
// NodeManagedWallet reconstructs them from the decrypted seed plus this same
// context after a restart.
const controllerWallet = new NodeManagedWallet();
const controllerWalletContext = {
  runtime: {
    // Application-owned stable id for this technical wallet/keyring. It is not
    // an email, DID, PIN, DCR client_id or OpenID sub. Store it beside the
    // encrypted seed and never generate a new value on each process start.
    runtimeId: 'globaldatacare:legal-representative:primary-device',
    // Descriptive runtime category; runtimeId is the stable owner selector.
    runtimeType: 'web-bff',
  },
};
const controllerCommunicationJwks =
  await controllerWallet.initializeCommunicationJsonWebKeySet(
    controllerWalletContext,
    {
      // Store this seed only in the portal's protected wallet storage. A PIN
      // may protect/unlock that stored seed, but neither PIN nor seed is sent
      // to ICA or GW. The product decides whether the PIN is user-entered or
      // managed internally under an equivalent protection policy.
      seedMaterial: protectedControllerWalletSeed,
    },
  );

const controllerBinding = buildControllerBindingInput({
  did: orgControllerDid,
  sameAs: controllerSameAs,
  // Professional-role key: proves/publishes the legal representative actor.
  publicSignKey,
  // Technical wallet keys: used later for signed/encrypted DIDComm traffic.
  // buildControllerBindingInput shapes controller.jwks; do not hand-author it.
  publicKeys: controllerCommunicationJwks,
});

const organizationActivation = await professionalSdk.activateOrganizationInGatewayFromIcaProof(
  hostOnboardingRoute,
  {
    vpToken: '<ica-proof-token>',
    controller: controllerBinding,
    service: {
      // Hosting URL selected by the controller during onboarding. This points
      // to the hosting operator/base connector location, not to the
      // portal/backend URL and not to the tenant public did:web identity.
      url: 'https://operator.example.net/acme-id/cds-es/v1/health-care',
      capabilities: [
        ServiceCapability.IndexProvider,
        ServiceCapability.IndexReader,
      ],
    },
    additionalClaims: {
      [ClaimsOrganizationSchemaorg.alternateName]: 'acme-health',
      [ClaimsOrganizationSchemaorg.legalName]: 'ACME HEALTH SL',
      [ClaimsOrganizationSchemaorg.identifierType]: 'taxID',
      [ClaimsOrganizationSchemaorg.identifierValue]: 'VATES-B00112233',
      [ClaimsOrganizationSchemaorg.numberOfEmployees]: 25,
      [ClaimsOrganizationSchemaorg.addressCountry]: hostOnboardingRoute.jurisdiction,
      [ClaimsOrganizationSchemaorg.taxId]: 'VATES-B00112233',
      // Demo/local fallback only. In production the ICA VC should already
      // carry representative sameAs / hasCredential.material from signed input.
      [ClaimsPersonSchemaorg.email]: emailControllerOrg,
      [ClaimsPersonSchemaorg.hasOccupationalRoleValue]: 'RESPRSN',
      [ClaimsServiceSchemaorg.category]: tenantContext.sector,
      [ClaimsServiceSchemaorg.identifier]: 'did:web:public.acme.org',
    },
  },
);
```

`controllerWalletContext` is a `WalletExecutionContext`: it tells the local
wallet which technical runtime owns the communication keyring. For this flow,
`context.runtime.runtimeId` is mandatory. The portal chooses and persists that
stable identifier; the SDK does not obtain it from GW or DCR. With deterministic
provisioning, the only secret that must be persisted is the seed encrypted by
the portal's KMS/KEK. The private keys are reconstructed and are not stored or
sent separately.

For the complete field contract, restart example and custody rules, see
[101-WALLET_CONTEXT_AND_KEY_CUSTODY.md](./101-WALLET_CONTEXT_AND_KEY_CUSTODY.md).
The behavior is executable in
[tests/node-managed-wallet.test.mjs](../tests/node-managed-wallet.test.mjs),
while the activation request is covered by
[tests/host-onboarding.test.mjs](../tests/host-onboarding.test.mjs).

`organizationActivation` completes the legacy representative key binding. The
next operation is the returned commercial Order when present, followed by the
normal controller business operations. There is no
`profileSessions.enroll(...)` call for this same historical representative.
That does not mean “no wallet”: `_activate` registers the professional role key
and the optional communication JWKS in the same bootstrap operation. The portal
must keep using the same KMS-encrypted seed and stable wallet context so the SDK
reconstructs that registered communication keyring. Changing the seed or
context produces new `kid` values and GW will correctly reject them as
unregistered.

Mandatory rule for this onboarding step:

- legal-organization activation always declares `service.url`
- legal-organization activation always declares `service.capabilities`
- `service.url` is the hosting URL selected by the controller during onboarding
- it identifies the hosting operator / connector location, not the portal URL
  and not the tenant public `did:web`
- the tenant public service identity is declared separately, for example in
  `ClaimsServiceSchemaorg.identifier`
- in the current activation examples, both are typically present:
  `service.url` for the selected hosting location and
  `ClaimsServiceSchemaorg.identifier` for the public tenant/service `did:web`
- import `service.capabilities` from `gdc-common-utils-ts` and let GW persist
  them as `org.schema.Service.serviceType`
- GW persists them in `org.schema.Service.serviceType` and uses them for DID
  discovery and DSP service-offering publication

What comes back:

- async submit result
- async poll result
- the organization activation outcome used by the next step

### 6.3 Confirm the organization order or offer

In the legal organization journey, order confirmation is a separate step.

Use the `offerId` returned by the accepted activation result. The current SDK
does not expose a dedicated legal-organization helper equivalent to
`registerIndividualOrganization(...).offerId`, so this guide should treat that
value as part of the activation response contract rather than invent a wrapper.

For the verification credentials returned by `_transaction`, do not copy local
reader functions from tests anymore. Use the shared helpers from
`gdc-common-utils-ts`:

- `readLegalOrganizationVerificationCredentialPairFromResponseBody(...)`
- `readLegalOrganizationVerificationTaxIdFromResponseBody(...)`
- `readLegalRepresentativeSameAsFromResponseBody(...)`
- `readLegalRepresentativeBindingFromResponseBody(...)`

Once you have that `offerId`, confirm the returned offer:

```ts
await client.confirmLegalOrganizationOrder(hostOnboardingRoute, {
  offerId: '<offer-id-from-organizationActivation>',
  jurisdiction: hostOnboardingRoute.jurisdiction,
  sector: hostOnboardingRoute.sector,
  timeoutSeconds: 12,
  intervalSeconds: 3,
});
```

Notes:

- the routing object is `hostOnboardingRoute`, not an organization-controller identity
- for the basic example there is no reason to inject controller identity into
  this route object
- before creating employees/professionals, declare the intended seat count in
  activation claims with `ClaimsOrganizationSchemaorg.numberOfEmployees`
  when your onboarding flow purchases or reserves licenses

#### Request and token identities

| Artifact | Issuer or sender | Subject |
| --- | --- | --- |
| Encrypted DIDComm request | The SDK sets `iss` to the registered `profile.actorDid`. It takes the tenant audience and DCR client ID from the opened profile. | Operation-specific |
| OIDC ID token sent as HTTP Bearer by `openOrganizationController` | The configured login identity provider | The authenticated account |
| Controller proof Bearer on routes that accept it | The registered controller DID in `iss`. The Gateway resolves the key by tenant, actor DID and JWT header `kid`. | As required by the proof contract |
| Client assertion sent when requesting SMART access | The DCR `clientId` in both `iss` and `sub` | The registered client |
| SMART access token returned by the Gateway | The issuing tenant DID | The authorized actor DID in `sub` |

A BFF using external KMS signing for a controller proof uses the same
registered controller DID and key identifier. Reuse `profile.actorDid` only
when that profile represents the exact actor bound to the KMS key. The
managed-wallet session's OIDC Bearer and its DIDComm sender each keep their
own identity contract.

### 6.4 Create an employee or professional under the organization

First reopen the already-enrolled modern controller profile. This is the
ordinary BFF surface after DCR: the SDK reconstructs the wallet, checks that
its public keys match the stored DCR profile, configures encrypted DIDComm and
binds `iss`, `aud` and `client_id` from that profile. Application code must not
instantiate `NodeManagedWallet`, `NodeHttpClient` or a transport adapter here.

```ts
const { sdk: organizationControllerSdk } =
  await profileSessions.openOrganizationController({
    ownerId: authenticatedPortalAccount.id,
    profileId: selectedControllerProfile.id,
    // Fresh signed OIDC account proof. A VP does not prove email ownership.
    idToken: signedPortalIdToken,

    // Choose exactly one server-side unlock path:
    pin: controllerWalletPin,
    // authorizedWalletSeed: seedUnsealedAfterPortalPasskeyAuthorization,
  });
```

`authorizedWalletSeed` is only for a BFF that has already authorized its own
passkey/session and unsealed the profile seed. It is never browser input and is
not returned by this method. If the SDK owns PIN verification, pass `pin`
instead. Both paths return the same role-scoped facade.

```ts
const authorityResolver = new StaticAuthorityResolver();

const authority = await authorityResolver.resolveAuthority({
  authorityBaseUrl: 'https://api.example.org',
  tenantId: tenantContext.tenantId,
  jurisdiction: tenantContext.jurisdiction,
  sector: tenantContext.sector,
});

const organizationDid = authority.tenantDidWeb!;

const emailProfessional = 'doctor@example.org';
const professionalRole =
  HealthcareActorRoles.GeneralistMedicalPractitioner;

const professionalActorDid = buildProfessionalDidWeb({
  organizationDidWeb: organizationDid,
  email: emailProfessional,
  role: professionalRole,
});

await organizationControllerSdk.createOrganizationEmployee(tenantContext, {
  employeeClaims: {
    '@context': 'org.schema',
    [ClaimsPersonSchemaorg.identifier]: professionalActorDid,
    [ClaimsPersonSchemaorg.email]: emailProfessional,
    [ClaimsPersonSchemaorg.hasOccupationalRoleValue]: professionalRole,
    [ClaimsPersonSchemaorg.memberOfOrgTaxId]: tenantContext.tenantId,
  },
});
```

Where each value comes from:

- `organizationDid`
  provider/organization lineage
- `emailProfessional`
  directory or HR/admin input
- `professionalActorDid`
  canonical professional DID built from organization lineage and role
- `employeeClaims`
  flattened claim view expected by the current runtime

#### 6.4.1 Reopen an employee/professional without OpenID plumbing

After that employee completes managed activation/DCR, the BFF authorizes its
PIN, passkey or short-lived server wallet session and opens the role runtime:

```ts
const professional = await profileSessions.openProfessional({
  ownerId: authenticatedPortalAccount.id,
  profileId: selectedProfessionalProfile.id,
  idToken: signedPortalIdToken,
  authorizedWalletSeed: seedUnsealedAfterPortalSessionAuthorization,
  professionalProof: {
    role: selectedProfessionalProfile.role,
    email: authenticatedPortalAccount.verifiedEmail,
  },
});

const smart = await professional.requestSmartToken({
  subjectDid: selectedSubjectDid,
  purpose: selectedPurpose,
  scopes: requestedCapabilities,
});
```

The BFF does not calculate a SMART audience, sign `private_key_jwt`, build a
professional VP, provision wallet keys or instantiate `NodeHttpClient`.
`requestDigitalTwinSmartToken(...)` retains the granted token inside the opened
runtime so `searchDigitalTwins(...)` can perform the later governed search
without returning that token to browser code. As with the controller method,
choose exactly one unlock input: `pin` or the server-only
`authorizedWalletSeed`.

### 6.5 Activate a modern controller or employee device without authoring DCR

The portal does not initialize cryptographic keys, construct `dcrPayload`,
select OpenID algorithms, or call `Token/_exchange` and `Device/_dcr`. It calls
the profile-session service with business identity and application parameters;
the SDK provisions and protects the wallet, registers its public keys and
persists the returned `client_id`.

This section applies to the canonical modern controller continuation, a later
service controller, and ordinary employees. It does not apply to the historical
representative key already bound by legacy `_activate` in 6.2.1.

#### Two proofs are required and they are not interchangeable

- The signed OIDC `id_token` proves that a GW-trusted identity provider
  authenticated the account and verified the email being bound to the
  activation code.
- The signed `vp_token` presents the controller/professional credential and
  proves role authority. It does **not** prove control of the email address.

Consequently, never pass the controller VP as `idToken`. `Token/_exchange`
uses the OIDC token as its Bearer credential; the SDK later retains and uses
the VP for role/proof operations.

If the portal already uses Firebase or another GW-trusted OpenID Provider, pass
the signed `id_token` returned by that provider. If the portal itself is the
OpenID Provider, `NodeManagedWallet` can manage the issuer signing key and
produce the compact signed JWT, but the wallet is only the cryptographic
component: the portal/BFF remains responsible for the OpenID Provider contract.

The issuer key is server-owned and separate from both the representative's
ES256K role key and each employee/device wallet. Provision it once in the BFF,
not once per employee:

```ts
const oidcIssuerContext = {
  runtime: {
    runtimeId: 'portal-oidc-issuer',
    runtimeType: 'web-bff',
  },
} as const;

const oidcIssuerWallet = new NodeManagedWallet();

await oidcIssuerWallet.provisionManagedKeys(oidcIssuerContext, {
  // This is the OpenID Provider's signing key, not an employee wallet key.
  ownerScope: 'runtime',
  purposes: ['openid-id-token-signing'],

  // Load stable server-only issuer material from protected custody. Never
  // generate a different OpenID issuer key for every login request.
  seedMaterial: oidcIssuerSeed,
  mode: 'deterministic',
});

const nowSeconds = Math.floor(Date.now() / 1000);
const signedEmailProofIdToken = await oidcIssuerWallet.signCompactJws!(
  oidcIssuerContext,
  {
    // NodeManagedWallet supplies the registered alg and kid automatically.
    header: { typ: 'JWT' },
    claims: {
      // Must exactly match the issuer trusted by GW and published in discovery.
      iss: portalOidcIssuer,

      // Stable account subject at this issuer; it is not the controller DID.
      sub: authenticatedPortalAccountId,

      // Must exactly match the audience configured as trusted by this GW.
      aud: gatewayTrustedOidcAudience,

      // Assert true only after the portal has actually verified this email.
      email: verifiedPortalEmail,
      email_verified: true,
      iat: nowSeconds,
      exp: nowSeconds + 300,
    },
    key: {
      ownerScope: 'runtime',
      purpose: 'openid-id-token-signing',
    },
  },
);
```

`signCompactJws(...)` creates `base64url(header).base64url(payload).signature`;
the integrator does not manually compact the JWT. When key custody belongs to
an external KMS/HSM, use the high-level `createJwtSigner(...).prepareJwt(...)`
and `.buildCompact(...)` sequence documented by `gdc-common-utils-ts`, signing
the returned bytes with the matching issuer key.

Publish the public half of that same issuer key, never an employee/device key:

```ts
const oidcIssuerJwks = {
  keys: (await oidcIssuerWallet.getPublicJwks(oidcIssuerContext, {
    ownerScope: 'runtime',
    purpose: 'openid-id-token-signing',
  })).map(({ publicJwk }) => publicJwk),
};

// GET `${portalOidcIssuer}/.well-known/openid-configuration`
const openIdProviderConfiguration = {
  // Exact value emitted as the id_token `iss` claim.
  issuer: portalOidcIssuer,

  // Public HTTPS endpoint returning `oidcIssuerJwks`.
  jwks_uri: `${portalOidcIssuer}/.well-known/jwks.json`,

  // Must include the algorithm selected for openid-id-token-signing.
  id_token_signing_alg_values_supported: ['ES384'],

  // Complete these capabilities/endpoints according to the portal's actual
  // OpenID login flow; do not publish capabilities it does not implement.
  response_types_supported: ['id_token'],
  subject_types_supported: ['public'],
  claims_supported: ['sub', 'email', 'email_verified'],
};

// GET `${portalOidcIssuer}/.well-known/jwks.json` returns oidcIssuerJwks.
```

The portal acting as OpenID Provider must also publish, over HTTPS:

- `/.well-known/openid-configuration`, whose `issuer` is exactly
  `portalOidcIssuer` and whose `jwks_uri` points to its public JWKS;
- the `jwks.json` addressed by `jwks_uri`, containing the public issuer key with
  the same `kid` inserted by `NodeManagedWallet` in the JWT header.

Publishing those files is necessary but not sufficient: the GW deployment must
also be configured to trust that exact issuer, audience and JWKS. A self-signed
JWT from an untrusted employee/device wallet is not email proof. An audience
error means the token's `aud` does not equal the audience configured by GW; it
must not be guessed from the GW DID or hostname.

See [tests/server-profile-session.test.mjs](../tests/server-profile-session.test.mjs)
for the executable separation between signed email `id_token`, actor
`vp_token`, PIN-unlocked wallet material and managed enrollment.

```ts
// ICA (or the governed Test Network reviewer) has returned the organization,
// legal-representative and ServiceControllerCredential VCs. The SDK selects
// them, builds the canonical three-VC VP and signs it with the same
// profile-owned actor key whose public commitment was registered during
// organization verification. No private JWK leaves the managed wallet.
const controllerVpBearer = await profileSessions.buildOrganizationControllerVpFromIcaProof({
  walletSeed: protectedBootstrapWalletSeed,
  walletKeyDerivationId: controllerWalletKeyDerivationId,
  verificationResponseBody: organizationVerification.poll.body,
  tenantId: tenantContext.tenantId,
  // This is the exact audience configured by the receiving GW/host policy;
  // it is not guessed from the portal origin or wallet runtimeId.
  audience: controllerVpAudience,
  // Supply only when the response contains more than one controller VC.
  controllerSameAs,
});

const registeredControllerProfile = await profileSessions.enroll({
  // Stable confidential account id from the portal session. It groups the
  // profiles visible to that account; it is not a DID or a DCR client_id.
  ownerId: authenticatedPortalAccountId,

  // Stable BFF/database id chosen for this wallet record. Reuse it when this
  // same profile is unlocked; do not confuse it with the GW-issued client_id.
  profileId: controllerProfileId,

  // Selects the SDK capability family. The portal does not derive OpenID
  // metadata or key purposes from this value itself.
  actorKind: ActorKinds.OrganizationController,

  // Authority already established for this profile. This is server-owned
  // state and must not be an arbitrary value accepted from the browser.
  actorMode: 'controller', // Organization controller, not an individual-self profile.

  // Exact professional-role/controller DID bound by the controller VC and
  // registered device. It represents the role, not the human personally.
  actorDid: controllerDid,

  // DID represented by this managed wallet. It equals actorDid in this
  // controller example, although other profile types can model them separately.
  profileDid: controllerDid,

  // Organization/provider DID whose route and policies this profile uses.
  providerDid: organizationDid,

  // Tenant, jurisdiction and sector previously derived and validated by the
  // BFF (including addressCountry for an EU organization), never by DCR code.
  routeContext: tenantContext,

  // Server-derived authorization boundary. Never copy arbitrary subject DIDs
  // selected by the frontend into this list.
  allowedSubjectDids: [organizationDid],

  // Unlocks the wallet seed protected by the SDK. It is not sent to GW and is
  // not stored by the SDK. See the PIN decision immediately below.
  pin: profilePin,

  // One-time code returned after organization/controller activation or a later
  // employee License/_issue operation.
  activationCode: controllerActivationCode,

  // Signed OIDC email/account proof consumed as Bearer by Token/_exchange.
  // Its iss, aud, kid and JWKS must match the OpenID Provider trusted by GW.
  idToken: signedEmailProofIdToken,

  // Signed controller proof retained inside the protected profile for later
  // proof/session operations. The SDK handles its use after enrollment.
  vpToken: controllerVpBearer,

  // Callback URLs owned by this particular portal installation.
  redirectUris: [`${portalOrigin}/auth/callback`],

  // Human-readable application name published during managed DCR.
  clientName: 'Organization Portal',
});
```

Configure the manager once with the portal application identity. This value is
shared by every profile/device wallet and is unrelated to `runtimeId`:

```ts
const profileSessions = new ServerProfileSessionManager({
  store: profileStore,
  sealer: profileSealer,
  gatewayBaseUrl,
  resolveRecipientJwk,
  // Portal-wide application identity used for AppId/AppVersion headers.
  appInfo: {
    appId: portalOrigin,
    appType: 'Organization',
    sector: routeContext.sector,
  },
});
```

The `vpToken` rule depends on the server-owned actor kind:

- organization controllers, employees/professionals and individual members
  supply their independently signed role/relationship VP;
- individual-controller profiles omit `vpToken`; the SDK sends the signed
  account `id_token`, registered-device `client_assertion` and no fabricated
  VP fallback;
- never assign `vpToken: idToken`.

For an invited employee, call the high-level
`enrollInvitedOrganizationEmployeeWithDeps(...)` helper with the server-owned
activation grant. The grant already contains the verified role and stable actor
alias. The helper passes those values as `professionalProof`; after DCR returns
the actual `client_id`, `ServerProfileSessionManager` creates and signs the
professional VP with the managed `vp-token-signing` key. The portal therefore
does not build the employee VP, choose a JWK or copy the login token.

#### PIN ownership and storage is a product decision

`profilePin` is a local wallet-unlock secret. It does **not** belong to OpenID,
is never included in DCR, and is never sent to GW. The SDK uses it together
with the configured host sealer (for example Cloud KMS in a BFF) to protect the
wallet seed. The SDK persists only the resulting protected envelope.

The integrating portal must deliberately choose one of these designs:

- **User-managed PIN:** ask the user for a PIN during enrollment and again when
  the durable profile must be unlocked. Keep it only for the active request or
  short-lived unlocked session; never log it or save it in plaintext.
- **Service-managed unlock secret:** for an unattended BFF, generate a random,
  high-entropy secret for each profile and keep it in a dedicated secret store,
  separately from the protected profile record. It must not be one constant PIN
  shared by every wallet or merely an environment variable reused by all users.

The SDK's six-character validation is only a technical lower bound, not a
recommended production policy. The portal owns PIN strength, retry/rate-limit,
recovery and rotation UX. In either design, `profilePin` must never be accepted
as an authority claim: the controller VP/credential establishes the role, while
the PIN only unlocks locally protected wallet material.

For an organization employee whose PIN is unavailable, use
`rotateEmployeeProfileWithOtp(...)` only after the portal has minted a fresh
email-OTP-marked `idToken`. This is key replacement, not recovery of the old
seed: the SDK calls the GW recovery action, performs DCR replacement for the
stored `clientInstanceId`, deletes old sessions and persists new keys under the
new PIN. The browser supplies the new PIN twice at the product layer and never
receives the replacement activation credential.

Where the values come from:

- `controllerActivationCode`: the completed canonical or legacy registration,
  or a later employee `License/_issue`
- `signedEmailProofIdToken`: signed token returned by a GW-trusted OpenID
  Provider, or issued by the portal only when it implements the provider
  discovery/JWKS and verified-email responsibilities described above
- `controllerVpBearer`: the signed VP proving the controller role
- `controllerDid`: exact controller DID used as the VP `iss`
- `profilePin`: user-entered PIN or separately stored, random per-profile BFF
  secret, according to the explicit product decision above
- `profileStore` and `profileSealer`: BFF infrastructure adapters configured
  once, not OpenID/DCR payloads supplied for every operation

The SDK derives a stable installation identity from its managed keys when the
caller does not provide one. Passing public JWKs or raw `dcrPayload` is an
advanced compatibility surface and is not part of the 101 flow. The same
enrollment service is used for a modern service controller and an ordinary
employee; actor kind, mode and activation-code origin are the business
differences. The historical representative bound by legacy `_activate` is the
explicit exception and is not enrolled again.

#### Same portal: reopen one BFF wallet across browsers and computers

For a server-managed wallet, opening the same portal on another computer does
not create another gateway device. If both browsers use the same account's
protected BFF profile, durable store and KMS custody, reuse that profile's keys,
`clientId` and `clientInstanceId`:

1. Authenticate the account again and select its existing server-owned profile.
2. Unlock that profile with its PIN, or the BFF's authorized passkey/session path.
3. Call `openOrganizationController(...)`; do not call `enroll(...)` again.
4. Perform the operation through its returned `sdk`; current GW authorization
   still applies.

```ts
import { ServerProfileSessionManager } from 'gdc-sdk-node-ts';

const profileSessions = new ServerProfileSessionManager({
  store: profileStore,
  sealer: profileSealer,
  gatewayBaseUrl,
  resolveRecipientJwk,
  appInfo,
});

const { profile, sdk: controllerSdk } = await profileSessions.openOrganizationController({
  ownerId: authenticatedPortalAccountId,
  profileId: storedControllerProfileId,
  idToken: signedEmailProofIdToken,
  pin: profilePin,
});

const employees = await controllerSdk.listOrganizationEmployeeLifecycle(profile.routeContext);
```

`profileStore`, `profileSealer`, `gatewayBaseUrl`, `resolveRecipientJwk` and
`appInfo` are the BFF infrastructure configured in section 6.1.
`authenticatedPortalAccountId` and `signedEmailProofIdToken` come from the fresh
verified login. `storedControllerProfileId` is selected from that account's
stored records; `profilePin` unlocks it. The returned `controllerSdk` reads the
employee lifecycle list through the profile's stored route. `employees` is the
operation result; return only its permitted product view to the browser.
Keep the protected profile and wallet material on the server. This example reopens an
already-enrolled modern organization-controller profile (`actorMode: 'controller'`).
The legacy representative created by `_activate` instead retains its original
bootstrap wallet and context, as explained in the [legacy walkthrough](#legacy-pdf-verify-activate).

Different portal URLs alone do not establish independent custody. Use the next
section when the second portal actually has a separate BFF wallet/store, or
when the product deliberately authorizes a separate installation. Browser-local
wallets have their own device-custody lifecycle; they are not this BFF example.

#### Add the same controller from a second portal (keep both devices)

Use this sequence when an organization controller already uses one portal and
wants to use another portal with its own independent managed wallet. When both
portals target the same provider DID, route and licensed role, you add a technical
installation to that existing binding. Do not copy the first portal's private
keys, seed or installation id.

**If the first portal uses legacy PDF -> ICA `_verify` -> host `_activate`:**
keep that original onboarding. Its initial representative binding is already
registered by `_activate`; do not enroll it again just to reopen the first
portal. See [the complete legacy input and wallet example](#legacy-pdf-verify-activate).
An additional installation is a separate enrollment only after the existing
controller has valid licence/device enrollment authority for it, as required
in step 2 below. The initial VP or possession of the old wallet alone is not
that additional-device grant.

1. **Resolve the existing authority on the server.** After verified OpenID login,
   resolve the existing organization, controller role DID and licence belonging
   to that authenticated contact. The same email is account evidence, not a
   controller grant. Keep the exact gateway-returned tenant, jurisdiction,
   sector and provider DID; a different portal does not create a different
   tenant merely because another URL is used. If the second portal uses a
   different sector or hosted organization, first resolve its actual provider
   DID, controller role DID and authorized route. The same legal company id
   does not make those bindings interchangeable. Its role licence must have
   active policy for that target sector; one existing licence covers both only
   when the gateway's actual policy authorizes both. Do not substitute a sector
   string or reuse another route's activation code to establish that authority.
2. **Use the actual code issued for that existing licence.** The original
   `provisionOrganizationEmployee(...)` result has `.activationCode`; original
   organization Order replies are read with `readActivationCode(...)`, and
   `License/_issue` replies with `readEmployeeActivationCode(...)`. The issuing
   BFF must retain/deliver that real credential under its custody. Current GW
   permits the same code for an active multi-device seat while it is valid,
   bound to the verified contact and within the device allowance. Do not repeat
   the commercial Order, provision another employee or create another seat
   merely to add a portal. If the code is unavailable/expired, authorized
   reissuance or recovery is a separate operation, not an email-based getter.
3. **Prepare this portal's storage and account proof.** Configure the durable
   profile store, the KMS-backed `ServerProfileSealer`, the gateway URL and the
   trusted recipient-key resolver. Obtain a fresh signed OpenID `idToken` whose
   issuer, audience and verification keys the gateway trusts. Do not use the
   controller VP as that token. Follow the PIN ownership rules above.
4. **Create a new local profile and wallet.** Use a new `profileId` for the new
   portal installation. Do not import the other portal's wallet seed, private
   keys or `clientInstanceId`. Normally omit `clientInstanceId`, `walletSeed` and
   `walletKeyDerivationId`: the SDK creates fresh wallet material and derives
   its stable installation identity. Persist the returned profile for reuse.
5. **Enroll through the SDK.** `ServerProfileSessionManager.enroll(...)` owns
   `Token/_exchange`, the initial access token, `Device/_dcr`, public-key
   registration and protected local profile persistence. Do not implement
   those HTTP requests or JWT/JWK payloads again in the portal. The same
   enrollment service handles a service controller and an employee; select the
   real actor kind and pass the server-resolved proof for that actor.
6. **Respect capacity.** The gateway default is five active devices per licence
   when that licence has no explicit `maxDevices`. An explicit value takes
   precedence, including an older value of two. The SDK/portal must use the
   effective licence allowance, not hard-code five. The gateway checks capacity
   during token exchange and DCR and rejects an additional installation when
   full. A constant in an older shared SDK helper is not permission to bypass
   the gateway. Do not change ICA credential status just to add a device.
7. **Check both installations.** Retain the returned `clientId` and
   `clientInstanceId` in their protected profile. Confirm that each portal can
   reopen its own stored profile and perform its authorized operation. A new
   login to an already enrolled profile unlocks that profile; it does not call
   `enroll(...)` again. Revoking one device must not retire the controller or
   the other device.

**Where the enrollment inputs come from:**

- The original completed `HostOnboardingSdk.confirmLegalOrganizationOrder(...)`
  reply supplies the controller's code through
  `readActivationCode(order)` from `gdc-sdk-core-ts`. Read the Offer first with
  `readCommercialOfferId(organizationActivation)`; both readers accept the
  complete submit/poll result. This is the original Order, not a new Order for
  every device. The separate `_issue` recovery/reverification reply uses
  `readLegalOrganizationCredentialReissuanceActivationCode(...)` from
  `gdc-sdk-node-ts` (`readOrganizationIssueActivationCode` is its older alias).
- The original professional invitation supplies
  `OrganizationControllerSdk.provisionOrganizationEmployee(...).activationCode`,
  or a `License/_issue` reply supplies
  `readEmployeeActivationCode(reply.poll.body)` from `gdc-common-utils-ts`.
  Neither method should be repeated just to add a second installation.
- The original successful `enroll(...)` returns a `ServerProfileRecord` with
  `actorDid`, `profileDid`, `providerDid`, `routeContext` and `allowedSubjectDids`.
  The authorized issuing BFF can provide that **public binding only** to the
  additional BFF. Do not transfer the complete record, its protected seed/VP,
  private keys or its old installation identity.
- A professional's role/contact proof comes from the original verified grant,
  such as `EmployeeActivationGrant` created by `createEmployeeActivationGrant(...)`.
  That grant contains `employeeDid`, `employeeRoleCode`,
  `employeeActorIdentifier`, `providerDid` and `routeContext`. A controller uses
  its verified designation and licence/contact binding; the canonical role
  constant is `HealthcareActorRoles.Controller` from
  `gdc-common-utils-ts/constants/healthcare`. A constant itself grants no role.
- `ServerProfileRecord` contains **neither** `professionalProof` **nor**
  `activationCode`. Retain those original grant/credential inputs separately
  under BFF custody. Do not decode a protected VP without authorization or
  assume an email yields all these values.
- The new BFF supplies its own authenticated `ownerId`, fresh signed `idToken`,
  new profile id, PIN and approved redirects. Its configured `profileStore`,
  `profileSealer`, gateway, public-key resolver and application identity belong
  to this BFF.

Current GW Core `IdentityTokenManager` requires `subject_token` (the real code)
for `Token/_exchange`. The SDK also declares an `employeeAuthorizationUrn`
input, but that alternative is not handled by the current gateway exchange;
it is not an operational replacement for the code in this walkthrough.
There is no public GDC method that discovers every existing actor/licence input
from an email. The integrating BFF must obtain its governed binding and original
credential through its organization/invitation integration. The
[shared input provenance table and original Order example](https://github.com/Global-DataCare/gdc-sdk-core-ts/blob/main/docs/ARCHITECTURE_CONTROLLER_DEVICE_LIFECYCLES.md#where-each-enrollment-input-comes-from)
show each field and its owning API explicitly.

`ServerActorMode` is the exported TypeScript union
`'self' | 'controller' | 'member'`; no enum is exported. Use the declared
`'controller'` mode for an organization controller and `'member'` for a
professional/employee. These mode selectors do not replace verified role
and licence authority.

**Addition versus replacement:** a different installation has a different
`clientInstanceId`. Reusing the previous installation id with different keys
selects replacement behavior. The `rotateEmployeeProfileWithOtp(...)` recovery
helper deliberately replaces that installation and must not be used to add a
second portal. Do not use a human email or organization DID as a shared
installation id. The same portal can also have multiple separately authorized
installations, each within the licence capacity.

Call the SDK directly with the verified values from steps 1 to 3.
`controllerBinding` contains only the authorized public actor/provider/route/
subject projection from the original profile. `verifiedControllerProof` is the
separately verified controller designation and licence/contact proof, including
the canonical role and verified contact; it supplies `professionalProof`.
Never fill either from arbitrary browser fields. This SDK path signs the
managed role proof with the enrolled wallet after DCR. Do not substitute
another controller's ICA credential or assume a credential bound to one key
is bound to all keys.

```ts
import { randomUUID } from 'node:crypto';
import { ActorKinds, ServerProfileSessionManager } from 'gdc-sdk-node-ts';

const profileSessions = new ServerProfileSessionManager({
  store: profileStore,
  sealer: profileSealer,
  gatewayBaseUrl,
  resolveRecipientJwk,
  appInfo,
});

const additionalControllerProfile = await profileSessions.enroll({
  ownerId: authenticatedPortalAccountId,
  profileId: randomUUID(),
  actorKind: ActorKinds.OrganizationController,
  actorMode: 'controller',
  actorDid: controllerBinding.actorDid,
  profileDid: controllerBinding.actorDid,
  providerDid: controllerBinding.providerDid,
  routeContext: controllerBinding.routeContext,
  allowedSubjectDids: controllerBinding.allowedSubjectDids,
  professionalProof: verifiedControllerProof,
  activationCode,
  idToken: signedEmailProofIdToken,
  pin: profilePin,
  redirectUris: portalRedirectUris,
  clientName: portalClientName,
});

// enroll has stored this portal's protected profile through profileStore.
// Use its id on later logins; do not enroll again.
const { profile, sdk: controllerSdk } = await profileSessions.openOrganizationController({
  ownerId: authenticatedPortalAccountId,
  profileId: additionalControllerProfile.profileId,
  idToken: signedEmailProofIdToken,
  pin: profilePin,
});

const employees = await controllerSdk.listOrganizationEmployeeLifecycle(profile.routeContext);
```

`profileStore` and `profileSealer` are this portal's durable storage and
KMS-sealing adapters. `gatewayBaseUrl`, `resolveRecipientJwk` and `appInfo` come
from its approved server configuration, as in section 6.1.
`authenticatedPortalAccountId` belongs to the new BFF's verified account;
`signedEmailProofIdToken` is its fresh trusted OpenID proof. `activationCode`
is the real credential retained by the issuing BFF. `profilePin` follows the
chosen user-managed or service-managed secret policy. `portalRedirectUris`
and `portalClientName` come from this portal's approved application configuration.

The SDK persists `additionalControllerProfile` through `profileStore`; reuse its
`profileId` on later logins. Opening it returns the role-scoped `controllerSdk`;
the example uses it to read `employees`. Return only the product's permitted
operation result to the browser, not the protected profile, tokens or wallet
material. The first portal keeps using its own existing profile.

For manual low-level integrations, preserve the same rules when using
`createProfileDeviceActivationRequest(...)` and
`activateProfileDeviceWithActivationRequest(...)`; they are not necessary for
this high-level example. Neither successful DCR nor a matching email alone
proves that the controller can perform every later protected operation.
Verify the role proof and current device binding in the receiving gateway.

The additional-installation mechanism also applies to professionals, with their
own employment, role and licence authority. The ICA's signed controller key
commitment is evidence of the issuing verification, not a synchronized device
inventory. The host maintains current DCR/DID/device state and, in a
Fabric-backed deployment, its public key/binding status on the ledger. A new
installation coexists with the first; replacement of the same installation
revokes that installation's previous keys. Do not reissue the ICA credential
merely because another operational wallet was added. See the
[shared device and credential lifecycle explanation](https://github.com/Global-DataCare/gdc-sdk-core-ts/blob/main/docs/ARCHITECTURE_CONTROLLER_DEVICE_LIFECYCLES.md#additional-device-for-the-same-controller-or-professional).

### 6.6 Request a SMART token for subject access

```ts
const subjectDid = '<subject-did-returned-by-individual-onboarding>';
const consentActions = [
  HealthcareConsentActions.PatientSummaryDocument,
  HealthcareConsentActions.AllergiesAndIntolerances,
];
const clientId = 'did:web:portal.example.org:acme';
const vpToken = professionalSdk.buildUnsignedIdentityVpJwt({
  clientId,
  actorDid: professionalActorDid,
  email: emailProfessional,
  role: professionalRole,
});

const token = await professionalSdk.requestSmartToken({
  actorDid: professionalActorDid,
  clientId,
  subjectDid,
  idToken: '<openid4vp-id-token>',
  vpToken,
  purpose: HealthcareConsentPurposes.Treatment,
  smartTokenKind: 'openid-smart',
  scopes: [
    buildScopeSmartCompositionAccess({
      subjectDid,
      sections: consentActions,
    }),
  ],
});
```

Mental model:

- `actorDid`
  who is asking
- `subjectDid`
  whose data is being requested
- `tenantContext`
  which tenant route issues the token

The example above only requests read access to the subject composition scope.

If your backend also needs consent management operations, the current shared
constant is:

```ts
SmartGatewayScopesFhirR4.ConsentCruds
```

Today that resolves to:

```ts
'organization/Consent.cruds'
```

Do not add that scope to the first read example unless you actually want
consent create/read/update/delete/search capabilities in the token request.

## 7. Journey B: Individual subject to IPS import and search

This journey starts after shared authoring in `gdc-common-utils-ts`.
In a real backend, the Node runtime first loads one protected profile and then
opens the actor facade from that loaded workspace.

### 7.1 Open the already authenticated controller facade used for registration

```ts
const workspace = await new ProfileRuntime(runtimeClient).loadProfile(loadRequest);
const individualSdk = workspace.asIndividualController();
```

This is the same `loadProfile(...) -> workspace/session -> actor facade` handoff
used in:

- [tests/101-backend-profile-runtime.test.mjs](../tests/101-backend-profile-runtime.test.mjs)
- [tests/live-profile-runtime-individual.e2e.test.mjs](../tests/live-profile-runtime-individual.e2e.test.mjs)

This workspace represents the already authenticated person or channel that is
allowed to request registration. It is not the new durable wallet/DCR profile
created for the individual organization below.

### 7.2 Register the personal organization and subject index

`registerIndividualOrganization(...)` submits and polls the asynchronous
registration of the personal organization/index hosted by the selected
provider. It does not initialize a UI profile, does not create a wallet, and
does not register a DCR client or device. This is also not legal-organization
activation.

`startIndividualOrganization(...)` is deprecated compatibility syntax. New BFF
code must use the explicit `registerIndividualOrganization(...)` name.

```ts
import { createIndividualOnboardingEditor } from 'gdc-sdk-node-ts';

// Optional verified KYC payload received by the BFF from its KYC provider.
// Synthetic example profile.id_number: "CERTIFICATE-SERIAL-EXAMPLE-001".
// It is not the controller/RESPRSN UUID.
const onboardingEditor = createIndividualOnboardingEditor()
  .setKyc(verifiedKycPayload, { self: true })
  .setSelf(true)
  .setControllerAlternateName('ana')
  .setControllerEmail('ana@example.org')
  .setSubjectAlternateName('ana');

// After the PDF-render and certificate-signing step, pass the resulting bytes
// back to the editor. The portal does not construct Bundle or attachments[].
// Example signedPdfBase64 starts with "JVBERi0x...".
onboardingEditor.setPdf({
  subject: authenticatedSubjectDid,
  identifier: signedPdfDocumentIdentifier,
  contentType: 'application/pdf',
  contentData: signedPdfBase64,
});

const individualOrganizationRegistration =
  await individualSdk.registerIndividualOrganization({
    tenantId: tenantContext.tenantId,
    jurisdiction: tenantContext.jurisdiction,
    sector: tenantContext.sector,
    onboardingDraft: onboardingEditor.buildDraft(),

    // Usually omitted: the SDK generates this stable UUID and sends it as
    // Organization.owner.identifier.value. GW reuses it for the automatic
    // RelatedPerson/RESPRSN. Example generated shape:
    // "033ceb35-2528-402e-8385-f22e12f57805".
    // controllerIdentifier: existingStableControllerUuid,
    timeoutSeconds: 7,
    intervalSeconds: 2,
  });
```

The high-level precedence is explicit: request claims are compatibility and
routing hints; verified KYC is the audited prefill/fallback; the verified
certificate-signed PDF is authoritative for the identity/form fields it
contains. `Person.identifier.value` may therefore contain the signer certificate
serial, while `Organization.owner.identifier.value` is the distinct stable
controller/RESPRSN UUID generated or accepted by the SDK.

`subjectAlternateName` is conditionally required during registration: it must
be present in the editor/KYC input when no signed PDF is supplied. It may be
omitted from the request when the verified signed PDF contains it. This field
never belongs to enrollment.

Current CORE note:

- this bootstrap example uses `controllerEmail` as the primary controller input
- if your integration already tracks a public controller DID, keep that
  variable as `individualControllerDid`, but do not invent a fake usage in this
  snippet when the current runtime call does not consume it directly

What you get back:

- async submit result
- async poll result
- `offerId`
- `offerPreview`
- `registrationStatus` and `orderConfirmationRequired`
- `identity`, projected from the GW receipt when available:
  - `resourceId`: technical UUID returned by GW
  - `individualId`: that UUID encoded from its 16 bytes as multibase base58btc
  - `providerDidWeb`: exact `Offer.offeredBy` returned by GW
  - `subjectDid`: canonical individual DID beneath that exact provider DID

### 7.3 Confirm the Offer

```ts
const individualOrganizationOrder =
  await individualSdk.confirmIndividualOrganizationOrder({
    tenantId: tenantContext.tenantId,
    jurisdiction: tenantContext.jurisdiction,
    sector: tenantContext.sector,
    offerId: individualOrganizationRegistration.offerId,
    timeoutSeconds: 9,
    intervalSeconds: 2,
  });

// The SDK reads the opaque activation code from the standardized
// `org.schema.IndividualProduct.serialNumber` claim and the controller from
// the matching Organization.owner.identifier.value / RelatedPerson.identifier.
// Application code passes this typed result unchanged to enrollment; it does
// not read Bundle entries, extract either value or construct an attester.
```

`confirmIndividualOrganizationOrder(...)` fails closed when a newly confirmed
Order does not contain both `activationCode` and the automatic principal
`controllerRelatedPersonIdentifier`. The latter is the stable identifier of the
principal `RelatedPerson/RESPRSN` automatically created by GW. Pass the whole
typed result server-side to
`ServerProfileSessionManager.enrollSelfIndividualController(...)` together
with the signed OIDC `idToken`. Never return its internals to browser storage. For an `IndividualController`,
the independent actor VP is optional; the `idToken` still remains mandatory
because DCR must bind the device to the verified login identifier.

The BFF does not need a `getLicense()` call and must not search or traverse the
terminal Bundle. `confirmIndividualOrganizationOrder(...)` extracts
`org.schema.IndividualProduct.serialNumber` and the sibling RelatedPerson
`resource.meta.claims` internally, then exposes the high-level
`activationCode` and `controllerRelatedPersonIdentifier` results. The latter
is an SDK projection, never a custom Order claim. The older
`controllerAssignmentIdentifier` property is a deprecated compatibility alias.
Its UUID is the same value originally sent as
`Organization.owner.identifier.value`; email and telephone are contact
channels, not creator identifiers. `getAttesterUriForDocs()` adds `urn:uuid:`
when a FHIR reference is needed.

### 7.3a First use only: enroll the wallet and DCR device

Registration, Order confirmation, enrollment and profile opening are four
different phases. Keep enrollment separate from normal profile opening:

#### Where every enrollment value comes from

Do not invent any value at this step. The BFF already has four authoritative
sources: its verified login session, its pending profile record, the selected
GW route, and its deployed OAuth/DCR application configuration.

| Enrollment field | Exact source | What it is not |
| --- | --- | --- |
| `ownerId` | Stable identifier of the authenticated BFF account after the portal has verified the signed login token. Use the same account key that owns the encrypted profiles in the BFF store. | A subject DID, email copied from an unverified request, or GW `client_id`. |
| `profileId` | Identifier created once for the pending encrypted wallet/profile record and persisted by the BFF before enrollment. Reuse this stored value on every later login. | The registered individual UUID, `RelatedPerson` UUID, or a new value generated on every request. |
| `registration` | The complete value returned by `registerIndividualOrganization(...)` in step 7.2. | A reconstructed object or selected claims from its Bundle. |
| `order` | The complete value returned by `confirmIndividualOrganizationOrder(...)` in step 7.3. | Only the activation code or a hand-built `RelatedPerson`. |
| `routeContext` | The same validated tenant, jurisdiction and sector route used for registration and Order confirmation. | A route inferred from the subject DID. |
| `pin` | The profile-enrollment PIN entered by the user over the authenticated portal flow. The SDK uses it to protect the wallet seed; it is not sent to GW. | The login password, activation code, subject identifier, or a documentation default. |
| `idToken` | The signed OIDC `id_token` returned by the portal login provider and verified for the current account. | A VP, SMART token, unsigned JWT, email, or DID. |
| `redirectUris` | The real OAuth callback URI list from this deployed portal/app's DCR configuration. GW will only redirect to a registered value. | The GW URL, subject URL, arbitrary example URL, or webhook. |
| `clientName` | Human-readable name of the OAuth client application from the same deployed DCR configuration. | The subject's name or nickname, controller name, role, DID, or device nickname. |

`deviceName` is a separate optional description of one app/device installation.
The current high-level `enrollSelfIndividualController(...)` surface does not
ask for it separately, so its DCR adapter uses `clientName` as the fallback
`device_name`. Do not put the subject's nickname into `clientName` to compensate.

If an integration already reached the GW DCR route and received HTTP 403, it
already supplied the account, profile, route, login and DCR configuration.
After upgrading the SDK for the controller-DID fix, do not change those working
values and do not add a manually built DID.

```ts
const enrolledIndividualControllerProfile =
  await profileSessions.enrollSelfIndividualController({
  ownerId: profileAccountId,
  profileId: individualControllerProfileId,
  registration: individualOrganizationRegistration,
  order: individualOrganizationOrder,
  routeContext: tenantContext,
  pin: profilePin,
  idToken,
  redirectUris,
  clientName,
});
// Example enrolledIndividualControllerProfile.profileId:
// "individual-controller-profile-001". Enrollment persists the protected
// wallet/DCR profile but does not leave it open for normal calls.
// The SDK alone extracts the activation code, carries the controller
// identifier and creates protected attester metadata. The portal does none of
// those operations.
```

Enrollment consumes the governed RelatedPerson identifier returned by the
Order result and stores it as the profile attester. GW derived the principal
controller from the individual Organization owner and created the assignment
in the same transition that issued the `RESPRSN` licence. Email and telephone
use the same path; the portal does not ingest or search for this assignment.

`ServerProfileSessionManager.enrollSelfIndividualController(...)` owns the wallet and activation
plumbing. It generates or restores the server-managed wallet, sends the
one-time activation code through `Token/_exchange`, uses the returned initial
access token for `Device/_dcr`, registers the wallet public keys, and persists
the protected profile. The browser never receives the activation code, wallet
seed, initial access token or private keys.

Use `enrollSelfIndividualController(...)` only when controller and subject are
the same person. It takes `actorDid` and `profileDid` from
`registration.identity.controllerActorDid`; it keeps the distinct
`registration.identity.subjectDid` only as the individual whose data that
controller profile may manage. The portal passes the complete typed
registration result and never performs this mapping itself.

For a child, dependent adult or animal, use the represented-subject operation.
It requires the real controller/member DID and optionally accepts a
product-governed subject alias. It does not accept `alternateName` or other
demographics because those were already resolved during registration:

```ts
await profileSessions.enrollIndividualController({
  ownerId: profileAccountId,
  profileId: individualControllerProfileId,
  controllerActorDid,
  subjectDid: representedSubjectDid,
  registration: individualOrganizationRegistration,
  order: individualOrganizationOrder,
  routeContext: tenantContext,
  pin: profilePin,
  idToken,
  redirectUris,
  clientName,
});
```

### 7.3b Every later login: unlock and open the already enrolled profile

Opening is a later operation. First `unlock(...)` obtains a short-lived,
subject-scoped SMART session from the protected profile; then
`openIndividualController(...)` returns the high-level SDK facade. Neither
call repeats enrollment, confirms an Order, consumes another activation code or
searches for a RelatedPerson.

```ts
const storedIndividualControllerProfiles =
  await profileSessions.listProfiles(profileAccountId);
const storedIndividualControllerProfile =
  storedIndividualControllerProfiles.find(
    (profile) => profile.profileId === individualControllerProfileId,
  );
if (!storedIndividualControllerProfile) {
  throw new Error('The enrolled individual-controller profile was not found.');
}
const [selectedSubjectDid] = storedIndividualControllerProfile.allowedSubjectDids;
if (!selectedSubjectDid) {
  throw new Error('The enrolled profile has no authorized subject.');
}

const individualControllerScopes = [
  buildScopeSmartCompositionAccess({
    subjectDid: selectedSubjectDid,
    accessVerb: 'cruds',
  }),
];

const individualControllerSession = await profileSessions.unlock({
  ownerId: profileAccountId,
  profileId: storedIndividualControllerProfile.profileId,
  subjectDid: selectedSubjectDid,
  scopes: individualControllerScopes,
  pin: profilePin,
  idToken,
});
// Example sessionId shape:
// "Fm8EpxJg0S6gHh8mL4q2KcXvB7aN9tRyUw3dZi1oP5Q" (random base64url).
// It is a short-lived handle, not the RelatedPerson URN or access token.

const openedIndividualController =
  await profileSessions.openIndividualController({
    ownerId: profileAccountId,
    sessionId: individualControllerSession.sessionId,
  });

// Only now, while authoring or cloning a new clinical Bundle/document, use the
// RESPRSN identity recovered from the protected profile as the attester.
// This applies to any supported FHIR Bundle; it is not restricted to IPS.
const controllerAttesterUriForThisDocument =
  openedIndividualController.getAttesterUriForDocs();
const documentAttester = openedIndividualController.getDocumentAttester();
// Example derived from Organization.owner.identifier.value:
// "urn:uuid:033ceb35-2528-402e-8385-f22e12f57805".
```

### 7.3c Create one allergy with the high-level Bundle editor

Clinical authoring starts only after the enrolled profile has been unlocked and
opened. It does not belong to registration, Order confirmation or enrollment.

```ts
import {
  BundleEditor,
  BundleEditableResourceTypes,
  BundleTypes,
  HealthcareSummarySections,
} from 'gdc-common-utils-ts';

// Build one simple allergy after the profile is open. These application values
// come from the form and terminology selector, not from copied test data.
const allergyCreateBundle = new BundleEditor()
  .setBundleType(BundleTypes.batch);

allergyCreateBundle
  .newEntryAs(
    BundleEditableResourceTypes.allergyIntolerance,
    newAllergy.resourceId,
  )
  .create()
  .setIdentifier(newAllergy.identifier)
  .setSubject(openedIndividualController.profile.profileDid)
  .setCode(newAllergy.codeSystem, newAllergy.codeValue)
  .setCodeTextLocal(newAllergy.localText)
  .setClinicalStatus(newAllergy.clinicalStatus)
  .doneEntry();

await openedIndividualController.sdk.updateSubjectSection(tenantContext, {
  subject: openedIndividualController.profile.profileDid,
  section: HealthcareSummarySections.AllergiesAndIntolerances.attributeValue,
  dataAuthorReference: controllerAttesterUriForThisDocument,
  attester: documentAttester,
  bundle: allergyCreateBundle.build(),
});
```

The editor keeps the FHIR token contract without making the UI concatenate it:
`getCode()` returns only `codeValue`, `getCodeSystem()` returns `codeSystem`,
and `getSystemAndCode()` returns `system|code`. Existing
`setCode(systemAndCode)` calls remain valid.

`unlock(...)` is a later authenticated operation: it opens the protected wallet
and obtains the subject-scoped SMART session. Only then does
`openIndividualController(...)` return the enrolled high-level facade used for
normal reads, writes and consent operations.

An `already_exists` receipt refers to an active registration whose original
Offer was already confirmed. Confirming that same Offer again correctly finds
a non-pending record. For create-or-resume channel flows, prefer
`ensureFamilyOrganizationRegistration(...)`, which searches before starting.

### 7.3d Identity layers after individual bootstrap

Keep these two layers separate:

- controller/person identity
  - represents the human who decides and authorizes
  - covers controller binding, VC material, actor DID, and claims such as
    `hasCredential.material`
- device/app/BFF identity
  - represents the runtime that will later talk to GW
  - covers DCR, OAuth client identity, and DIDComm/JWE/JWS transport keys

Practical rule:

- successful individual bootstrap does not mean the runtime client is already
  registered
- later `Token/_exchange` + `Device/_dcr` still belongs to the technical client
  layer
- do not reuse controller/person signing keys as if they were automatically the
  app/device/BFF transport keys

### 7.3c Build controller and subject VC material

Use the identity helpers according to which entity you need to prove:

- `individualSdk.getIdentityVC(...)`
  - use this for the actor who is acting now
  - examples: parent, guardian, spouse, caregiver, pet owner
- `individualSdk.getSubjectVC(...)`
  - use this for the represented/dependent subject
  - examples: child, animal, dependent adult
- `individualSdk.getIdentityVC(...) + individualSdk.getSubjectVC(...)`
  - use both when the eventual VP should carry both the controller proof and
    the dependent subject proof

Keep the semantics separate:

- controller VC answers who is acting and on what authority basis
- subject VC answers who the represented subject is
- both VCs may carry `evidence[]` such as DNI, family book, guardianship, or
  pet-ownership verification

```ts
const controllerVc = individualSdk.getIdentityVC({
  actorDid: controllerDid,
  subjectDid,
  relationship: 'v3-RoleCode|RESPRSN',
  authorityBasis: 'parental-authority',
  email: 'ana.parent@example.org',
  credentialMaterial: `${controllerDid}#signing-key-1`,
  evidence: [{
    type: ['DocumentVerification'],
    evidenceDocument: 'LibroDeFamilia',
    verifier: 'did:web:kyc.example.org',
  }],
});

const subjectVc = individualSdk.getSubjectVC({
  subjectDid,
  evidence: [{
    type: ['DocumentVerification'],
    evidenceDocument: 'DNI',
    verifier: 'did:web:kyc.example.org',
  }],
  additionalCredentialSubject: {
    alternateName: 'Ana',
  },
});
```

For an individual controller, `actorDid` and `profileDid` must be the same
complete member DID. Do not construct a new `clinicalCreatorBinding` for
section writes. The profile attester comes from the governed RelatedPerson
identifier returned automatically by `confirmIndividualOrganizationOrder(...)`.
The licensed individual's `registration.identity.resourceId`, the
subject DID, actor DID, profile id and OAuth client id are different identities
and none is a substitute for that RelatedPerson assignment.

Legacy profile records may still contain `actorIdentifier`,
`assignmentIdentifier`/the old serialized `authorIdentifier`, and
`ownerIdentifier`. They remain readable for compatibility, but
`actorIdentifier` is not section authorship and new application snippets use
the explicit `dataAuthorReference` plus the profile `attester` instead.

Practical rule:

- do not use `getSubjectVC(...)` as a replacement for the controller identity
- do not overload the controller VC with child/pet-only claims when a subject
  VC is the clearer model

### 7.4 Build the subject DID

Prefer the identity already projected by the high-level bootstrap call:

```ts
const subjectDid = individualStart.identity?.subjectDid;
if (!subjectDid) {
  throw new Error('GW registration receipt did not expose the subject identity.');
}
```

`Offer.offeredBy` is the authoritative provider lineage. Preserve it exactly.
The hosted provider path is colon-delimited, including
`:organization:taxid:`; a semicolon in that position was an SDK helper typo,
not an alternative DID representation.

For an older response that must be adapted manually, use the exported
`readIndividualOrganizationBootstrapIdentity(responseBody)` helper. Do not
hand-invent a `did:web` string or encode the textual UUID characters: the
helper encodes the UUID's 16 bytes.

The jurisdiction used in the individual Offer URN does not describe the
individual's country. It identifies the data-space/blockchain network selected
by `RouteContext.jurisdiction` and the `cds-<jurisdiction>` route. Consequently,
individual bootstrap does not synthesize `Organization.addressCountry`.

### 7.5 Create a permission for a professional

```ts
await individualSdk.grantProfessionalAccess(tenantContext, {
  subjectDid,
  actorId: professionalActorDid,
  actorRole: professionalRole,
  purpose: HealthcareConsentPurposes.Treatment,
  actions: consentActions,
});
```

This is the minimum permission-grant example most new integrators need first.
The grant, professional VP and SMART request must reuse the exact same
`professionalActorDid`. A previous email-addressed grant must be recreated for
that DID. Do not append `organization/Consent.cruds` to the clinical scope
unless another rule grants that capability.

### 7.6 Disable the hosted individual

Use this when the individual/family subject should become inactive while
remaining auditable.

```ts
import { IndividualOrganizationLifecycleEditor } from 'gdc-common-utils-ts';

const individualEditor = new IndividualOrganizationLifecycleEditor()
  .setIdentifier(subjectDid)
  .setAlternateName('ana')
  .setOwnerEmail('ana.parent@example.org');

await individualSdk.disableIndividual(tenantContext, {
  individualEditor,
});
```

### 7.7 Purge the hosted individual

Use this after disable when the hosted individual/family registration should be
purged from the active set.

```ts
await individualSdk.purgeIndividual(tenantContext, {
  individualEditor,
});
```

Practical rule:

- disable first, then purge
- prefer `individualEditor`
- `organizationEditor` remains only as a legacy deprecated alias

### 7.8 Create or update a `RelatedPerson`

Use this when the actor is a caregiver, guardian, grandparent, or another
non-employee subject-side relation.

In this journey, keep using the same subject/controller facade:
`individualSdk`.

```ts
import {
  BundleEditableResourceTypes,
  BundleEditor,
  BundleOperations,
  BundleTypes,
} from 'gdc-common-utils-ts';
import {
  attachBundleToCommMsgExtendedDraft,
  createCommMsgExtendedDraft,
  createCommunicationOutboxJobFromCommMsgExtendedDraft,
} from 'gdc-sdk-node-ts';

const contacts = new BundleEditor()
  .setBundleOperation(BundleOperations.create)
  .setBundleType(BundleTypes.batch)
  .setAllowedResourceType(BundleEditableResourceTypes.relatedPerson);

contacts
  .newEntryAs(BundleEditableResourceTypes.relatedPerson)
  .setIdentifier(existingRelationship.identifier)
  .setActive(true)
  .setSubject(subjectDid)
  .setRelationship(existingRelationship.relationship)
  .setName(existingRelationship.name)
  .setTelecom(`mailto:${existingRelationship.email}`)
  .doneEntry();

// The browser may stop after this edit or add more contacts before sending the
// command Bundle to its authenticated BFF.
const contactsBundle = contacts.buildJsonApi();

// Backend/BFF only from this point onward.
let communicationDraft = createCommMsgExtendedDraft({
  subject: subjectDid,
  sender: subjectDid,
  recipient: organizationDid,
});
communicationDraft = attachBundleToCommMsgExtendedDraft(
  communicationDraft,
  contactsBundle,
);

const communicationJob =
  createCommunicationOutboxJobFromCommMsgExtendedDraft(communicationDraft);

await backendIndividualSdk.ingestCommunicationAndUpdateIndex(tenantContext, {
  communicationJob,
});
```

`upsertRelatedPersonAndPoll(...)` remains internal compatibility plumbing for
the older direct GW route. Do not use it as the 101 authoring contract.

### 7.9 Disable a `RelatedPerson`

Use this when a caregiver or family relationship should stop being active, but
you still want the record to remain auditable.

```ts
import {
  EXAMPLE_INTEROPERABLE_CONTEXT_FHIR_API,
  RelatedPersonClaim,
} from 'gdc-common-utils-ts';

const relationshipIdentifier = existingRelationship.identifier;

await individualSdk.disableIndividualMember(
  tenantContext,
  {
    memberClaims: {
      '@context': EXAMPLE_INTEROPERABLE_CONTEXT_FHIR_API,
      [RelatedPersonClaim.IdentifierValue]: relationshipIdentifier,
    },
    resourceId: existingRelationship.resourceId,
  },
);
```

### 7.10 Purge a disabled `RelatedPerson`

Use this after disable when the relationship should be fully purged from the
active subject-side membership set.

```ts
import {
  EXAMPLE_INTEROPERABLE_CONTEXT_FHIR_API,
  RelatedPersonClaim,
} from 'gdc-common-utils-ts';

const relationshipIdentifier = existingRelationship.identifier;

await individualSdk.purgeIndividualMember(
  tenantContext,
  {
    memberClaims: {
      '@context': EXAMPLE_INTEROPERABLE_CONTEXT_FHIR_API,
      [RelatedPersonClaim.IdentifierValue]: relationshipIdentifier,
    },
    resourceId: existingRelationship.resourceId,
  },
);
```

Practical rule:

- disable first, then purge
- keep the same relationship business identifier in
  `RelatedPerson.identifier.value`
- `resourceId` is optional metadata; the canonical business locator is the
  `RelatedPerson` identifier

Optional narrower facade:

- `IndividualMemberSdk` is available for an already-authorized member to send
  Communication jobs and request subject-scoped token access
- the relationship lifecycle operations
  `disableIndividualMember(...)` and `purgeIndividualMember(...)`
  remain owned by `IndividualControllerSdk`

### 7.11 Update exactly one subject section

For the complete Node BFF decision table, actor authorization matrix, mixed
create/update/delete example, document import boundary and current test versus
Playwright evidence, read
[101-BFF_CLINICAL_WRITES.md](./101-BFF_CLINICAL_WRITES.md).

Use `updateSubjectSection(...)` when every entry belongs to one section. The
Bundle is `batch` or `collection`; the method puts the exact section on the
outer Communication. The current storage contract also indexes the independent
`dataAuthorReference` and profile `attester` as Composition-compatible claims.
The facade returned by `openIndividualController(...)` supplies its protected
profile attester automatically, so the caller omits `attester`.

The complete, type-checked call is maintained in
[`snippets/subject-section-writes.ts`](./snippets/subject-section-writes.ts), so
integrators do not have to reconstruct profile identifiers from partial
examples in this broader guide.

Important:

- every resource in this Bundle belongs to the one declared section
- `sender` is the authenticated submitter;
- `dataAuthorReference` is specific to this write;
- `attester` is returned by the unlocked profile and is not rebuilt;
- the GW must not infer a default section
- individual resource `upsert*` calls are internal compatibility plumbing
- this flow does not replace a multi-section IPS document

The same section batch can create one fact and remove another. Each entry
selects its own operation; a delete has no resource body:

```ts
import {
  buildAllergyCreate,
  buildAllergyDelete,
  buildAllergyUpdate,
} from './snippets/subject-section-writes.js';
```

These functions receive every resource id, business identifier, subject,
version and code as an explicit input. See the linked type-checked source for
the complete calls; no example UUID is intended to be copied into production.

The professional flow uses the same write helper. Its attester is not supplied
as a made-up variable: `enrollProfessionalProfile(...)` reads the contained
`PractitionerRole.id` from the real Employee creation receipt and stores that
profile attester. `openProfessionalProfile(...)` is the separate normal-login
step and does not depend on the Employee creation receipt or an Order.

The linked canonical snippet contains the separate enrollment and open calls,
plus `updateSubjectSection(...)`, using only values returned by the SDK or
supplied as explicit BFF inputs.

For the principal individual controller profile the attester comes instead
from the automatic Order result. Additional caregivers or members may be
selected later through `RelatedPerson/_search`; a personal flow never creates
or expects a `PractitionerRole`.

GW permits deletion only for the resource creator and the same subject. If
that person linked verified phone and email access, either login may authorize
the operation without putting phone, email, or their hashes in the resource;
the resource stores only the creator DID.

### 7.12 Update one or several summary sections

The complete copyable loaded-profile journeys live in
[101-HIGH_LEVEL_CLINICAL_PROFILE_WRITES](./101-HIGH_LEVEL_CLINICAL_PROFILE_WRITES.md).
That focused 101 is a subset of this end-to-end guide and keeps these flows
separate:

- a professional writes provider-authored content to an individual's index;
- an individual controller/member writes personal content;
- an individual controller imports one external IPS without rewriting its
  source provenance.

Use its linked TypeScript snippet instead of reconstructing a partial example
from different sections of this larger guide.

`updateClinicalSummary(...)` requires `Bundle.type=document`, Composition in
`entry[0]`, and `Composition.section[].entry[]` references. It is the
multi-section document boundary. Consent, employee, RelatedPerson and
Appointment Bundles keep their own aggregate contracts.

This call returns the remote operation result; it does not replace the
frontend's subject ViewModel. After optimistic rendering, the frontend handles
per-entry failures and refreshes through the `_search` that belongs to the
displayed aggregate:

- `Composition/_search` / `searchClinicalBundle(...)` for the clinical
  document and its sections;
- the subject permission/Consent search for the full permission list;
- `RelatedPerson/_search` for the full contacts/related-entities list.

Those are distinct searches. There is no generic reconciliation endpoint.
The normalized result replaces only its corresponding local working copy.

For an editable local copy of an imported IPS, the focused 101 shows the exact
role-specific profile load, protected creator export, clone, write and
authoritative readback. A normal external import deliberately skips the clone
so the source author and attesters remain unchanged.

This is the converged runtime path for:

- auditable `Communication`
- `DocumentReference` projection
- `Composition` projection
- IPS-aligned resource indexing

Scope note:

- this path is for clinical document-style bundles that arrive through
  `Communication`
- it is not a blanket rule for every value written to confidential storage
- appointment-only or other non-document flows should use their own route and
  should not be taught here as if they were the main clinical bundle path
- the Communication path is what updates the individual/subject index
- blockchain certification is a separate ledger-side concern; `_seal` is not
  the same thing as index ingestion
- current and future employee/consent manager flows can reuse the same
  content-hash anchoring pattern when they need it, but they are separate
  manager contracts

### 7.13 Read the available clinical summary

```ts
const allergySectionCode =
  HealthcareBasicSections.AllergiesAndIntolerances.attributeValue;
const medicationSectionCode =
  HealthcareBasicSections.HistoryOfMedicationUse.attributeValue;
const requestedSectionCodes = [allergySectionCode, medicationSectionCode];

const summary = await individualControllerProfile.sdk.requestClinicalSummary(
  tenantContext,
  {
    subjectId: subjectDid,
    requesterId: actorDid,
    // This sets what the screen requests. It never widens SMART authorization.
    filterSections: requestedSectionCodes,
  },
);

// Composition.section structure for navigation and unfiltered badges.
const sections = summary.reader.getDocumentSections();
const numberOfSections = summary.reader.getDocumentSectionCount();
const allergySection =
  summary.reader.getDocumentSectionByCode(allergySectionCode);
const declaredAllergyCount =
  summary.reader.getDocumentSectionResourceCount(allergySectionCode);
const allergyReferences =
  summary.reader.getDocumentSectionResourceReferences(allergySectionCode);

// Stable IDs or complete Bundle entries for a selected section.
const allergyIds = summary.reader.getDocumentSectionResourceIds(
  allergySectionCode,
);
const allergyEntries = summary.reader.getDocumentSectionResourceEntries(
  allergySectionCode,
);

// Structural visibility: all flat entries versus top-level UI resources.
const totalEntryCount = summary.reader.getEntryCount();
const visibleResourceCount = summary.reader.getVisibleResourceCount();
const visibleResourceIds = summary.reader.getVisibleResourceIds();

// Resolved FHIR resources for cards and filtered badges.
const allergyView = summary.document
  .filterBySections([allergySectionCode])
  .filterByTypes([ResourceTypesFhirR4.AllergyIntolerance])
  .filterByClinicalDateRange('2026-01-01', '2026-12-31');
const recentAllergies = allergyView.getResources();
const filteredAllergyCount = allergyView.getResourceCount();

// Other local reads over the same returned Bundle.
const allResources = summary.document.getResources();
const allAllergies =
  summary.document.getResources(ResourceTypesFhirR4.AllergyIntolerance);
const allergiesContainingIbuprofen =
  summary.document.getContainingTextOrDisplay(
    ResourceTypesFhirR4.AllergyIntolerance,
    'ibuprofeno',
  );

// Composition.section is the exact set disclosed by GW after SMART
// authorization. Compare it with the requested set before offering a normal
// permission request for any missing section.
const returnedSectionCodes = summary.reader
  .getDocumentSections()
  .map((section) => section.claim ?? section.code);
const missingSectionCodes = requestedSectionCodes.filter(
  (requested) => !summary.reader.getDocumentSectionByCode(requested),
);

// Only documents belonging to the authorized document graph are present.
// That membership may be direct or transitive through another FHIR resource.
const authorizedDocuments = summary.document.getResources(
  ResourceTypesFhirR4.DocumentReference,
);
```

This is the canonical 101 read flow:

`Communication -> Subject/$summary -> FHIR Parameters -> Bundle document`.

All-sections rule:

- omit `filterSections` to request every available section
- do not send `filterSections: ['*']`
- `section=*` is the SMART permission wildcard; it is not the application-level
  `$summary` section selector

Authorization rule:

- omitting `filterSections` returns every section authorized by the SMART
  token, not every section stored for the subject
- supplying `filterSections` returns `requested ∩ authorized`
- the returned `Composition.section`/`getDocumentSections()` result is the
  disclosed set; compare it with the requested set to identify permissions
  that must be requested separately
- use `getDocumentSectionByCode(requestedToken)` for that comparison because it
  normalizes `LOINC|code` and `http://loinc.org|code`; do not compare a plain
  `.code` field with a `system|code` token
- an empty intersection or a token for another subject fails with `403`
- there is deliberately no `setAuthorizedSections(...)`: Consent and the SMART
  token establish authorization, while `filterSections` only selects the
  requested subset

It does not call `ingestCommunicationAndUpdateIndex(...)`. That method is
reserved for writes whose resources must be persisted/projected. The summary
result exposes two complementary readers:

- `summary.reader` is the shared `BundleReader`: section enumeration, section
  counts, resource references and generic bundle navigation
- `summary.document` is the SDK Core `FhirDocumentFacade`: resource retrieval,
  combined section/type/date filters, text search and typed clinical helpers

The counts answer different questions:

- `declaredAllergyCount` counts references declared in `Composition.section`
- `totalEntryCount` includes every flat Bundle entry, including imported
  children that represent native FHIR `contained[]`
- `visibleResourceCount` excludes those contained children so a UI does not
  render them as independent top-level cards
- `filteredAllergyCount` counts resources after section/type/date filters

Structural visibility is not active/inactive clinical status. Use all entries
for audit, debugging or rebuilding `contained[]`; use visible resources for UI
navigation.

`filterByClinicalDateRange(from, to)` describes the query window, not one
specific FHIR property shape. A point-valued FHIR `date`, `dateTime` or
`instant` matches when it falls inside the window. A FHIR `Period` matches when
it overlaps the window. Date-only upper bounds include that complete day.

All reader/facade calls after `requestClinicalSummary(...)` are local reads over
`summary.bundle`. They do not trigger more GW requests. Missing sections
produce `undefined`, `0` or `[]` as appropriate, so the UI can render an empty
state without inventing a section.

Document graph rule:

- absence from the immediate `Composition.section[].entry[]` does not by itself
  make a Bundle resource orphaned
- GW follows references transitively; for example,
  `Composition -> Consent -> DocumentReference` keeps that document in the
  originating authorized section
- the returned Composition re-links authorized section documents so
  `getDocumentSectionResourceEntries(...)` remains useful to high-level code
- a separate DocumentReference created for a Communication attachment is an
  index/transport record; it is returned only if the clinical document graph
  establishes membership in an authorized section

Use `summary.document.resetFilters()` to return to an unfiltered immutable
document view. `clearFilters()` remains available as a compatibility alias.

An application can apply this same document model in its clinical viewer: section cards
come from `Composition.section`, the badge is the visible resource length, and
global or per-section type/text/date filters narrow the in-memory card list.

`LifecycleResultReader` has a different responsibility: analyze operation
outcomes, response statuses and issues. It is not the clinical document reader.

### 7.14 Compatibility: direct indexed Bundle search

This is deliberately below the canonical application boundary. The direct
`Bundle/_search` HTTP route remains available for migration, diagnostics and
specialized index queries; it is not how a portal requests the subject's
available clinical document. That flow is:

`BFF actor facade -> Communication/_batch -> internal Subject/$summary -> Communication result`.

```ts
const bundleSearch = await client.searchClinicalBundle(tenantContext, {
  subject: subjectDid,
  section: HealthcareBasicSections.PatientSummaryDocument.claim,
  includedTypes: [
    ResourceTypesFhirR4.Composition,
    ResourceTypesFhirR4.DocumentReference,
    ResourceTypesFhirR4.Observation,
  ],
});
```

Keep `searchClinicalBundle(...)` and `getLatestIps(...)` for compatibility or
specialized index queries. Do not teach them as the primary way for portal,
telephone or mobile channels to load the individual's available clinical
summary.

`searchClinicalBundle(...)` returns the raw submit/poll search result, not a
`ClinicalSummaryReadResult`. Therefore `document.resetFilters()` belongs to the
`requestClinicalSummary(...)` result; it cannot repair an empty remote index
search.

### 7.14.1 Vital signs as a measurement batch, not always as an immediate ledger write

Frequent device measurements can be accumulated first in a dedicated
vital-signs batch container and only projected into the IPS when the user,
professional, or system decides they are ready.

Recommended mental model:

- `Observation` resources such as heart rate, blood pressure, or similar
  smartwatch/device measurements are the atomic facts
- a day-level or session-level vital-signs batch groups those facts together as
  one atomic clinical artifact
- that batch can be ingested into the IPS as a measurement bundle
- the batch hash/CID can be anchored on-chain later, when policy says it is
  meaningful to certify the set, using the ledger certification path rather
  than the Communication ingestion path
- the individual measurements do not need to hit blockchain one by one

Multi-caregiver rule:

- a different caregiver, professional, or device may own a different batch for
  the same individual on the same day
- recover the actor-owned batch id first when it exists
- if no actor-owned batch exists for that day, create a new UUID-backed batch
  and start appending entries there
- do not assume the individual has only one mutable batch per day unless the
  product explicitly chooses that shared-log model
- several day batches from the same actor are a collection of atomic batch
  artifacts, not a single flat list of raw observations

In other words:

- document-oriented clinical bundles may anchor immediately
- high-frequency vital signs may stay off-ledger until they are aggregated
- the ledger should record the meaningful bundle hash, not every noisy sample

### 7.15 Register a blockchain artifact before sending the follow-up communication

Use the artifact registration path when the clinical bundle you are writing to
confidential storage also needs an on-chain CID/hash artifact.
The SDK call submits a `DocumentReference/_batch` payload and keeps the
canonical content hash separate from the business identifier.

Important:

- this helper is a current GW/SDK runtime path for document registration and
  index update
- it is not the `_seal` endpoint
- use `_seal` only for ledger-side certification when you do not want to
  mutate the individual's index through Communication

```ts
const artifactResult = await client.registerBlockchainArtifactAndUpdateIndex(
  tenantContext,
  {
    subject: subjectDid,
    resource: documentReferenceResource,
    contentType: 'application/pdf',
    contentDataBase64: pdfBase64,
    identifier: 'docref-2026-00042',
    title: 'Clinical attachment before communication',
    description: 'Anchored before the user-facing communication is sent',
  },
);
```

Use this pattern for:

- FHIR `DocumentReference` artifacts that are already materialized as a
  clinical document resource
- raw attached bytes such as PDF or image payloads associated with that
  clinical document
- FHIR-like payloads that still need a ledger-backed content CID once they are
  treated as a document-oriented clinical bundle

Routing note:

- the SDK does not invent sector/jurisdiction values on its own
- if your provider resolver derives them from `countryAddress` and
  `makesOffer.category`, do that before calling the SDK
- if that resolver fails, fall back to the individual-index provider
  sector/jurisdiction that already exists in the runtime context
- appointment-only flows should not be forced into this document path unless
  they really carry a clinical bundle that the system wants to certify
- if a future `individual/.../Bundle/_seal` route is exposed, it should keep
  the same ledger-only contract and still avoid index mutation

The result is the same ledger contract the GW layer expects:

- content hash/CID is the ledger artifact key
- business identifier stays separate
- the backend can then decide whether the anchored artifact belongs to a
  clinical-document follow-up, an employee batch, or a consent batch

## 8. Permissions and invitation model

The documentation split today is:

- permission creation and runtime submission:
  `gdc-sdk-node-ts`
- permission evaluation and missing-permission helpers:
  `gdc-sdk-core-ts`
- permission examples and shared constants:
  `gdc-common-utils-ts`

Read these together:

- [gdc-sdk-core-ts/docs/101-SDK_FLOWS.md](https://github.com/Global-DataCare/gdc-sdk-core-ts/blob/main/docs/101-SDK_FLOWS.md)
- [gdc-common-utils-ts/docs/101-CONSENT_ACCESS.md](https://github.com/Global-DataCare/gdc-common-utils-ts/blob/main/docs/101-CONSENT_ACCESS.md)

Important:

- explicit deny for a direct actor target wins first
- direct permit wins over broader organization or jurisdiction rules
- default is deny

About invitation flows:

- relationship invitation, OTP, and PIN helpers already live in `gdc-sdk-core-ts`
- they are part of the intended onboarding model
- for Node integrators, they should be treated as the next layer after basic
  permission creation, not as the first teaching step

## 9. Lifecycle 101

Use this as the current GW CORE lifecycle map.

Employee today:

- `createOrganizationEmployee(...)`
  creates or reactivates
- `disableEmployee(...)`
  uses the current `Employee/_batch` plus entry `request.method = DELETE`
- `purgeEmployee(...)`
  uses the current explicit `Employee/_purge` route
- for `disableEmployee(...)` and `purgeEmployee(...)`, pass the concrete
  `resourceId` returned by employee create/search as the lifecycle target; the
  SDK rejects lifecycle calls without that technical id
  keep `org.schema.Person.identifier` in claims as the exported identity value
- actor:
  only `OrganizationControllerSdk`

Individual/family today:

- `registerIndividualOrganization(...)`
  uses the current `Organization/_transaction` alias
- `confirmIndividualOrganizationOrder(...)`
  confirms the returned order/offer
- `disableIndividual(...)`
  uses the current explicit `Organization/_disable` route
- `purgeIndividual(...)`
  uses the current explicit `Organization/_purge` route
- lifecycle locator input:
  prefer `individualEditor`; `organizationEditor` remains as a legacy deprecated alias
- actor:
  only `IndividualControllerSdk`

Member and consent boundaries:

- typed RelatedPerson Bundle authoring in the UI, followed in the backend by
  `ingestCommunicationAndUpdateIndex(...)` manages the
  membership/caregiver record
- `disableIndividualMember(...)` and `purgeIndividualMember(...)`
  are real controller lifecycle operations today:
  `disableIndividualMember(...)` uses the current `RelatedPerson/_batch` path,
  and `purgeIndividualMember(...)` uses the explicit `RelatedPerson/_purge`
  path
- `grantProfessionalAccess(...)`
  creates the consent record used by SMART/data access
- `Communication`
  is the canonical auditable exchange envelope for individual index data,
  including consent-related data
- attached `Bundle`
  carries the real resources such as `Consent`, `Composition`, or `DocumentReference`
- standalone employee or host/onboarding lifecycle should still not be taught as if it were a `Communication` flow

Business semantics the SDK now preserves:

- disable does not release licenses
- purge requires inactive status first
- purge releases/disassociates licenses and preserves traceability

Canonical shared example sources for lifecycle payload data:

```ts
import {
  EXAMPLE_EMPLOYEE_DISABLE_MESSAGE,
  EXAMPLE_INDIVIDUAL_DISABLE_MESSAGE,
  EXAMPLE_LIFECYCLE_REFERENCE,
} from 'gdc-common-utils-ts/examples';
```

Practical rule:

- disable first, then purge
- keep the same relationship business identifier in
  `RelatedPerson.identifier.value`
- these member lifecycle operations are current runtime behavior, not part of
  the forward-looking TODO migrations below

Current forward-looking TODOs intentionally left in the SDK source:

- `TODO(gw-core-lifecycle-target-patch-employee-disable)`
- `TODO(gw-core-lifecycle-target-patch-individual-disable)`

### Resolve and match before requesting a federated token

Before requesting a federated SMART token for a human whose index provider is
not yet known, resolve only `indexProviderDid` through the public subject
identifier contract. Then use IHE PDQm `POST Patient/$match`; never forward the
opaque Fabric hash to the provider. The high-level Node call, its single
`Parameters` body and its FHIR, DIDComm plain and strict representations are in
[101-PDQM_PATIENT_MATCH.md](./101-PDQM_PATIENT_MATCH.md).

## 10. Common mistakes to avoid

- Do not teach legal organization activation and individual bootstrap as if they
  were the same flow.
- Do not start docs from raw GW wire payloads.
- Do not invent `did:web` values manually when a builder already exists.
- Do not hardcode raw purpose, role, or section literals when shared constants
  already exist.
- Do not force a beginner to jump first into archived `dataspace-client-sdk-node`
  material.
- Do not describe individual bootstrap as `individual _activate`.
- Do not mix controller-person keys with technical app/device keys.

## 11. Copy/paste checklist for docs and examples

A new example is in good shape when it satisfies all of these:

- starts from variables the integrator already knows
- explains where each variable comes from
- uses shared constants and builders
- calls a real exported SDK method
- makes clear which returned value is used by the next step

Preferred teaching names:

- `emailProfessional`
- `emailControllerOrg`
- `emailControllerIndividual`
- `emailRelatedPerson`
- `organizationDid`
- `professionalDid`
- `subjectDid`
- `orgControllerDid`
- `individualControllerDid`

## 12. Source files behind these examples

If you need the exact reference files used to maintain this guide, open:

- [README.md](../README.md)
- [101-SDK_INTEGRATION.md](./101-SDK_INTEGRATION.md)
- [101-WALLET_CONTEXT_AND_KEY_CUSTODY.md](./101-WALLET_CONTEXT_AND_KEY_CUSTODY.md)
- [tests/host-onboarding.test.mjs](../tests/host-onboarding.test.mjs)
- [tests/individual-start.test.mjs](../tests/individual-start.test.mjs)
- [tests/individual-onboarding.test.mjs](../tests/individual-onboarding.test.mjs)
- [tests/device-activation.test.mjs](../tests/device-activation.test.mjs)
- [tests/resource-operations.test.mjs](../tests/resource-operations.test.mjs)
- [tests/smart-token.test.mjs](../tests/smart-token.test.mjs)
- [gdc-common-utils-ts/src/examples/organization-controller.ts](https://github.com/Global-DataCare/gdc-common-utils-ts/blob/main/src/examples/organization-controller.ts)
- [gdc-common-utils-ts/src/examples/individual-controller.ts](https://github.com/Global-DataCare/gdc-common-utils-ts/blob/main/src/examples/individual-controller.ts)
- [gdc-common-utils-ts/src/examples/professional.ts](https://github.com/Global-DataCare/gdc-common-utils-ts/blob/main/src/examples/professional.ts)
- [gdc-common-utils-ts/src/examples/relationship-access.ts](https://github.com/Global-DataCare/gdc-common-utils-ts/blob/main/src/examples/relationship-access.ts)
