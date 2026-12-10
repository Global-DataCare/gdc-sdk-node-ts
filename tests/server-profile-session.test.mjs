// Flow contract: reuse shared test fixtures and canonical types; do not introduce duplicated literals.
// The server-owned profile sends activation and registration data inside the canonical DIDComm body.
// Server wallets remain open behind opaque sessions; authorized PIN replacement preserves keys, while fresh OTP recovery rotates keys, revokes prior sessions, and never needs the old PIN.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

import {
  ActorKinds,
  CatalogueKind,
  ClinicalSourceAuthorSelections,
  DigitalTwinSdk,
  FhirIpsCreatorKinds,
  IndividualControllerSdk,
  NodeManagedWallet,
  ProfessionalSdk,
  ServerProfileSessionManager,
  buildProfileAttester,
  buildRelatedPersonProfileAttester,
  TransportProfiles,
  exportServerProfileClinicalCreatorIps,
  openServerProfileSecret,
  protectServerProfileSecret,
} from '../dist/index.js';
import {
  EXAMPLE_ACCOUNT_OWNER_ID,
  EXAMPLE_DCR_REDIRECT_URI,
  EXAMPLE_DEMO_PORTAL_ID_TOKEN,
  EXAMPLE_EMPLOYEE_ACTIVATION_CODE,
  EXAMPLE_EMPLOYEE_DCR_CLIENT_NAME,
  EXAMPLE_GENERIC_SUBJECT_DID,
  EXAMPLE_HOSTED_INDIVIDUAL_CONTROLLER_DID,
  EXAMPLE_HOSTED_INDIVIDUAL_DID,
  EXAMPLE_PROFILE_ID,
  EXAMPLE_PROFILE_PIN,
  EXAMPLE_PROFILE_PROVIDER_DID,
  EXAMPLE_PROVIDER_ORGANIZATION_AUTHORIZATION_URN_CDS,
  EXAMPLE_RELATED_PERSON_MEMBER_DID,
  EXAMPLE_RELATED_PERSON_ROLE,
  EXAMPLE_SUBJECT_DID,
  EXAMPLE_TENANT_ROUTE_CONTEXT,
  EXAMPLE_HEALTHCARE_ACTOR_ROLE_PHYSICIAN,
  EXAMPLE_KYC_CONTROLLER_USER_UUID,
  EXAMPLE_KYC_CONTROLLER_UUID,
  EXAMPLE_PRIVATE_INDIVIDUAL_UUID,
} from 'gdc-common-utils-ts/examples/shared';
import { IdentityDcrMetadataFields } from 'gdc-common-utils-ts/constants/identity-auth';
import {
  HealthcareActorRoleCodes,
  HealthcareActorRoles,
} from 'gdc-common-utils-ts/constants/healthcare';
import { HL7_CODING_SYSTEM_V3_ROLE_CODE } from 'gdc-common-utils-ts/constants/hl7-roles';
import { UrnPrefixes } from 'gdc-common-utils-ts/constants/urn';
import { CompositionAttesterModes } from 'gdc-common-utils-ts/models/interoperable-claims/composition-claims';
import { EXAMPLE_INTER_TENANT_ACCESS_CONTRACT_CREDENTIAL } from 'gdc-common-utils-ts/examples/inter-tenant-access-contract';
import { EXAMPLE_RELATED_PERSON_LIST_RESPONSE_BODY, cloneExample } from 'gdc-common-utils-ts/examples';
import { RelatedPersonClaim } from 'gdc-common-utils-ts/models/interoperable-claims/related-person-claims';

test('telephone/member directory selection returns the exact RelatedPerson profile attester', () => {
  const directory = cloneExample(EXAMPLE_RELATED_PERSON_LIST_RESPONSE_BODY);
  directory.body.data[0].resource.meta.claims[RelatedPersonClaim.IdentifierValue] =
    `${UrnPrefixes.Uuid}${EXAMPLE_KYC_CONTROLLER_UUID}`;
  const attester = buildRelatedPersonProfileAttester(directory, {
    name: directory.body.data[0].resource.meta.claims[RelatedPersonClaim.Name],
    activeOnly: true,
  });

  assert.deepEqual(attester, {
    mode: CompositionAttesterModes.Personal,
    party: { reference: `${UrnPrefixes.Uuid}${EXAMPLE_KYC_CONTROLLER_UUID}` },
  });
});

test('self individual enrollment is SDK-owned and exposes the document attester only after open', async () => {
  const manager = Object.create(ServerProfileSessionManager.prototype);
  let lowLevelEnrollment;
  manager.enroll = async (input) => {
    lowLevelEnrollment = input;
    return {
      ...input,
      attester: buildProfileAttester({
        assignmentIdentifier: input.controllerRelatedPersonIdentifier,
        mode: CompositionAttesterModes.Personal,
      }),
    };
  };

  const ownerIdentifier = `${UrnPrefixes.Uuid}${EXAMPLE_KYC_CONTROLLER_UUID}`;
  await manager.enrollSelfIndividualController({
    ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
    profileId: EXAMPLE_PROFILE_ID,
    registration: {
      identity: {
        subjectDid: EXAMPLE_HOSTED_INDIVIDUAL_DID,
        controllerActorDid: EXAMPLE_HOSTED_INDIVIDUAL_CONTROLLER_DID,
        providerDidWeb: EXAMPLE_PROFILE_PROVIDER_DID,
      },
    },
    order: {
      activationCode: EXAMPLE_EMPLOYEE_ACTIVATION_CODE,
      controllerRelatedPersonIdentifier: ownerIdentifier,
    },
    routeContext: EXAMPLE_TENANT_ROUTE_CONTEXT,
    pin: EXAMPLE_PROFILE_PIN,
    idToken: EXAMPLE_DEMO_PORTAL_ID_TOKEN,
    redirectUris: [EXAMPLE_DCR_REDIRECT_URI],
    clientName: EXAMPLE_EMPLOYEE_DCR_CLIENT_NAME,
  });

  assert.equal(lowLevelEnrollment.actorKind, ActorKinds.IndividualController);
  assert.equal(lowLevelEnrollment.actorMode, 'self');
  assert.equal(lowLevelEnrollment.actorDid, EXAMPLE_HOSTED_INDIVIDUAL_CONTROLLER_DID);
  assert.equal(lowLevelEnrollment.profileDid, EXAMPLE_HOSTED_INDIVIDUAL_CONTROLLER_DID);
  assert.deepEqual(lowLevelEnrollment.allowedSubjectDids, [EXAMPLE_HOSTED_INDIVIDUAL_DID]);
  assert.equal(lowLevelEnrollment.controllerRelatedPersonIdentifier, ownerIdentifier);
  assert.equal('attester' in lowLevelEnrollment, false);

  await assert.rejects(
    manager.enrollSelfIndividualController({
      ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
      profileId: EXAMPLE_PROFILE_ID,
      registration: {},
      order: {
        activationCode: EXAMPLE_EMPLOYEE_ACTIVATION_CODE,
        controllerRelatedPersonIdentifier: ownerIdentifier,
      },
      routeContext: EXAMPLE_TENANT_ROUTE_CONTEXT,
      pin: EXAMPLE_PROFILE_PIN,
      idToken: EXAMPLE_DEMO_PORTAL_ID_TOKEN,
      redirectUris: [EXAMPLE_DCR_REDIRECT_URI],
      clientName: EXAMPLE_EMPLOYEE_DCR_CLIENT_NAME,
    }),
    /registered individual identity/,
  );
});

test('represented individual enrollment keeps controller and subject identities distinct', async () => {
  const manager = Object.create(ServerProfileSessionManager.prototype);
  let lowLevelEnrollment;
  manager.enroll = async (input) => {
    lowLevelEnrollment = input;
    return input;
  };

  const controllerActorDid = 'did:web:controller.example:member:controller';
  await manager.enrollIndividualController({
    ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
    profileId: EXAMPLE_PROFILE_ID,
    controllerActorDid,
    registration: {
      identity: {
        subjectDid: EXAMPLE_GENERIC_SUBJECT_DID,
        providerDidWeb: EXAMPLE_PROFILE_PROVIDER_DID,
      },
    },
    order: {
      activationCode: EXAMPLE_EMPLOYEE_ACTIVATION_CODE,
      controllerRelatedPersonIdentifier: EXAMPLE_KYC_CONTROLLER_UUID,
    },
    routeContext: EXAMPLE_TENANT_ROUTE_CONTEXT,
    pin: EXAMPLE_PROFILE_PIN,
    idToken: EXAMPLE_DEMO_PORTAL_ID_TOKEN,
    redirectUris: [EXAMPLE_DCR_REDIRECT_URI],
    clientName: EXAMPLE_EMPLOYEE_DCR_CLIENT_NAME,
  });

  assert.equal(lowLevelEnrollment.actorMode, 'controller');
  assert.equal(lowLevelEnrollment.actorDid, controllerActorDid);
  assert.equal(lowLevelEnrollment.profileDid, controllerActorDid);
  assert.deepEqual(lowLevelEnrollment.allowedSubjectDids, [EXAMPLE_GENERIC_SUBJECT_DID]);
  assert.equal(
    lowLevelEnrollment.controllerRelatedPersonIdentifier,
    EXAMPLE_KYC_CONTROLLER_UUID,
  );
  assert.equal('subjectAlternateName' in lowLevelEnrollment, false);

  await assert.rejects(
    manager.enrollIndividualController({
      ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
      profileId: EXAMPLE_PROFILE_ID,
      controllerActorDid: '',
      registration: {
        identity: {
          subjectDid: EXAMPLE_GENERIC_SUBJECT_DID,
          providerDidWeb: EXAMPLE_PROFILE_PROVIDER_DID,
        },
      },
      order: {
        activationCode: EXAMPLE_EMPLOYEE_ACTIVATION_CODE,
        controllerRelatedPersonIdentifier: EXAMPLE_KYC_CONTROLLER_UUID,
      },
      routeContext: EXAMPLE_TENANT_ROUTE_CONTEXT,
      pin: EXAMPLE_PROFILE_PIN,
      idToken: EXAMPLE_DEMO_PORTAL_ID_TOKEN,
      redirectUris: [EXAMPLE_DCR_REDIRECT_URI],
      clientName: EXAMPLE_EMPLOYEE_DCR_CLIENT_NAME,
    }),
    /requires controllerActorDid/,
  );
});

/**
 * Flow contract exercised by this suite:
 * 1. Registration publishes only deterministic public keys and stores the
 *    private wallet seed behind a random DEK, the host KEK and the user's PIN.
 * 2. Unlock proves that PIN locally before invoking the host/KMS boundary,
 *    then signs SMART `client_assertion` with the DCR-registered wallet key.
 * 3. A short session contains a host-sealed copy of the already-unlocked seed;
 *    the persisted profile never becomes KMS-only decryptable.
 * 4. Actor mode and allowed subjects come from the stored profile, never from
 *    a clinical request made by a portal or telephone channel.
 * 5. Every encrypted action, including a poll containing only `thid`, is
 *    signed with the actor DID stored in the profile as its `iss` claim.
 * 6. The same protected seed deterministically restores a distinct ML-KEM
 *    document-at-rest key, while each document receives a fresh AES CEK.
 * 7. Enrollment uses encrypted DIDComm for activation-code exchange and DCR;
 *    a trusted signed OIDC id_token binds the account/email, while the stored
 *    VP proves actor/role authority.
 * 8. Unlock requests and polls its first SMART token through the same
 *    registered wallet and encrypted DIDComm boundary required by strict GW.
 * 9. Clinical provenance comes from the protected binding: CDS organization
 *    plus PractitionerRole for professionals, or RelatedPerson for a member;
 *    browser values and transport identities cannot select either field.
 */
function memoryDeps() {
  const profiles = new Map();
  const sessions = new Map();
  const unsealCalls = [];
  return {
    profiles,
    sessions,
    unsealCalls,
    store: {
      async listProfiles(ownerId) { return [...profiles.values()].filter((value) => value.ownerId === ownerId); },
      async getProfile(id) { return profiles.get(id); },
      async putProfile(value) {
        assert.equal(
          Object.hasOwn(value, 'lockedUntil') && value.lockedUntil === undefined,
          false,
          'persistent profile records must omit undefined lockedUntil values',
        );
        profiles.set(value.profileId, value);
      },
      async getSession(id) { return sessions.get(id); },
      async putSession(value) { sessions.set(value.sessionId, value); },
      async deleteSession(id) { sessions.delete(id); },
      async deleteSessionsForProfile(profileId) {
        for (const [id, session] of sessions) {
          if (session.profileId === profileId) sessions.delete(id);
        }
      },
    },
    sealer: {
      async seal(value, aad) { return `${aad}:${Buffer.from(value).toString('base64url')}`; },
      async unseal(value, aad) {
        unsealCalls.push(aad);
        assert.ok(value.startsWith(`${aad}:`));
        return Buffer.from(value.slice(aad.length + 1), 'base64url').toString();
      },
    },
  };
}

test('one personal actor profile unlocks before directory discovery and selects multiple subjects without another PIN', async () => {
  // Step 1. Persist one DCR-registered personal actor wallet. Subject cards are
  // authorizations of that actor; they are not separate wallets or PINs.
  const deps = memoryDeps();
  const walletSeed = Buffer.alloc(32, 31).toString('base64url');
  const walletKeyDerivationId = 'personal-actor-profile';
  const wallet = new NodeManagedWallet();
  const context = {
    profile: { profileId: walletKeyDerivationId },
    runtime: { runtimeId: `${walletKeyDerivationId}:server-runtime`, runtimeType: 'backend-service' },
  };
  await wallet.provisionManagedKeys(context, {
    ownerScope: 'profile', purposes: ['actor-signing', 'document-at-rest'], mode: 'deterministic', seedMaterial: walletSeed,
  });
  await wallet.provisionManagedKeys(context, {
    ownerScope: 'runtime', purposes: ['openid-id-token-signing', 'vp-token-signing', 'comm-signing', 'comm-encryption'], mode: 'deterministic', seedMaterial: walletSeed,
  });
  const publicJwks = (await wallet.getPublicJwks(context, {}))
    .filter((entry) => entry.purpose !== 'document-at-rest')
    .map((entry) => entry.publicJwk);
  const [profileEncryptionKey] = await wallet.getPublicJwks(context, {
    ownerScope: 'runtime', purpose: 'comm-encryption',
  });
  deps.profiles.set(walletKeyDerivationId, {
    profileId: walletKeyDerivationId,
    walletKeyDerivationId,
    ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
    actorKind: ActorKinds.IndividualController,
    actorMode: 'self',
    actorDid: EXAMPLE_HOSTED_INDIVIDUAL_CONTROLLER_DID,
    profileDid: EXAMPLE_HOSTED_INDIVIDUAL_CONTROLLER_DID,
    providerDid: EXAMPLE_PROFILE_PROVIDER_DID,
    routeContext: EXAMPLE_TENANT_ROUTE_CONTEXT,
    // The enrollment grant binds both the private canonical subject used by
    // DCR/SMART and the public card alias shown by the portal directory.
    allowedSubjectDids: [EXAMPLE_HOSTED_INDIVIDUAL_DID, EXAMPLE_GENERIC_SUBJECT_DID],
    clientId: 'personal-dcr-client',
    deviceDid: 'did:key:personal-device',
    publicJwks,
    protectedWalletSeed: await protectServerProfileSecret(
      walletSeed,
      EXAMPLE_PROFILE_PIN,
      `${walletKeyDerivationId}:wallet-seed`,
      deps.sealer,
      { cost: 1_024 },
    ),
    failedUnlocks: 0,
    createdAt: '2026-09-15T00:00:00.000Z',
    updatedAt: '2026-09-15T00:00:00.000Z',
  });

  const publicOwnCardDid = EXAMPLE_GENERIC_SUBJECT_DID;
  const representedSubjectDid = EXAMPLE_SUBJECT_DID;
  const calls = [];
  const ownerDirectoryResponse = {
    body: {
      data: [{
        resource: {
          resourceType: 'Bundle',
          entry: [{
            resource: {
              id: 'own-subject',
              meta: { claims: {
                '@context': 'org.schema',
                'org.schema.Organization.owner.email': 'person@example.org',
                'org.schema.Organization.sameAs': publicOwnCardDid,
                'org.schema.Organization.member.role': 'ONESELF',
                'org.schema.Organization.owner.identifier.value': 'urn:uuid:00000000-0000-4000-8000-000000000041',
              } },
            },
          }],
        },
      }],
    },
  };
  const licenseDirectoryResponse = {
    body: { data: [{ resource: { data: [{ meta: {
      authorizedSubjectDid: representedSubjectDid,
      relatedPersonId: 'urn:uuid:00000000-0000-4000-8000-000000000042',
      claims: { 'RelatedPerson.role': 'RESPRSN' },
    } }] } }] },
  };
  const representedSubjectResponse = {
    body: { data: [{ meta: { claims: {
      '@context': 'org.schema',
      'org.schema.Organization.sameAs': representedSubjectDid,
    } } }] },
  };
  const transport = await createGatewayTransport([
    new Response('', { status: 202 }),
    Response.json(ownerDirectoryResponse),
    new Response('', { status: 202 }),
    Response.json(licenseDirectoryResponse),
    new Response('', { status: 202 }),
    Response.json(representedSubjectResponse),
    new Response('', { status: 202 }),
    Response.json({ access_token: `token-for:${EXAMPLE_HOSTED_INDIVIDUAL_DID}` }),
    new Response('', { status: 202 }),
    Response.json({ access_token: `token-for:${representedSubjectDid}` }),
  ], calls);
  transport.setResponseRecipientJwk(profileEncryptionKey.publicJwk);
  const manager = new ServerProfileSessionManager({
    ...deps,
    gatewayBaseUrl: 'https://gw.example',
    resolveRecipientJwk: transport.resolveRecipientJwk,
    fetchImpl: transport.fetchImpl,
    profileProtection: { cost: 1_024 },
  });

  // Step 2. The PIN unlocks the actor wallet before any card is selected. The
  // encrypted directory refresh then records both exact GW-authorized cards.
  const actorSession = await manager.unlockActorProfile({
    ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
    profileId: walletKeyDerivationId,
    pin: EXAMPLE_PROFILE_PIN,
  });
  assert.equal(actorSession.profile.profileId, walletKeyDerivationId);
  assert.equal('subjectDid' in actorSession, false);
  const directory = await manager.refreshAuthorizedSubjects({
    ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
    sessionId: actorSession.sessionId,
    idToken: EXAMPLE_DEMO_PORTAL_ID_TOKEN,
    verifiedContact: { email: 'person@example.org' },
  });
  assert.deepEqual(directory.subjects.map((subject) => subject.subjectDid), [
    publicOwnCardDid,
    representedSubjectDid,
  ]);
  assert.equal(directory.subjects[0].organizationId, 'own-subject');
  assert.equal(
    Object.values(deps.sessions.get(actorSession.sessionId)).includes(undefined),
    false,
    'persistent actor sessions omit cleared optional fields',
  );

  // Step 3. Selecting either card exchanges only its SMART authorization. The
  // wallet, profile id, DCR client and unlocked session remain the same and no
  // second PIN is accepted by this operation.
  const own = await manager.selectAuthorizedSubject({
    ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
    sessionId: actorSession.sessionId,
    subjectDid: publicOwnCardDid,
    scopes: [`organization/Composition.rs?subject=${encodeURIComponent(publicOwnCardDid)}`],
    idToken: EXAMPLE_DEMO_PORTAL_ID_TOKEN,
  });
  const represented = await manager.selectAuthorizedSubject({
    ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
    sessionId: actorSession.sessionId,
    subjectDid: representedSubjectDid,
    scopes: ['patient/Composition.rs'],
    idToken: EXAMPLE_DEMO_PORTAL_ID_TOKEN,
  });
  assert.equal(own.profile.profileId, represented.profile.profileId);
  assert.equal(own.profile.clientId, represented.profile.clientId);
  assert.equal(own.sessionId, represented.sessionId);
  assert.equal(own.accessToken, `token-for:${EXAMPLE_HOSTED_INDIVIDUAL_DID}`);
  assert.equal(represented.accessToken, `token-for:${representedSubjectDid}`);
  assert.equal(own.subjectDid, EXAMPLE_HOSTED_INDIVIDUAL_DID);
  assert.equal(own.selectedSubjectDid, publicOwnCardDid);
  assert.equal(represented.selectedSubjectDid, representedSubjectDid);
  assert.equal(own.actorMode, 'self');
  assert.equal(
    own.attester?.party.reference,
    'urn:uuid:00000000-0000-4000-8000-000000000041',
  );
  assert.equal(represented.actorMode, 'controller');
  assert.equal(
    represented.attester?.party.reference,
    'urn:uuid:00000000-0000-4000-8000-000000000042',
  );
  assert.equal(calls.length, 10);
  const ownSmartRequest = calls.find((call) =>
    /\/identity\/openid\/smart\/token$/.test(new URL(String(call.url)).pathname)
    && call.decodedRequest)?.decodedRequest;
  assert.ok(ownSmartRequest, JSON.stringify(calls.map((call) => String(call.url))));
  assert.equal(ownSmartRequest.body.sub, EXAMPLE_HOSTED_INDIVIDUAL_CONTROLLER_DID);
  assert.match(ownSmartRequest.body.scope, new RegExp(`subject=${encodeURIComponent(EXAMPLE_HOSTED_INDIVIDUAL_DID)}`));
  assert.doesNotMatch(ownSmartRequest.body.scope, new RegExp(encodeURIComponent(publicOwnCardDid)));
  for (const call of calls) {
    assert.equal(
      new Headers(call.init.headers).get('content-type'),
      TransportProfiles.DidcommEncryptedForm,
    );
  }
  await assert.rejects(manager.selectAuthorizedSubject({
    ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
    sessionId: actorSession.sessionId,
    subjectDid: 'did:web:not-authorized.example',
    scopes: ['patient/Composition.rs'],
    idToken: EXAMPLE_DEMO_PORTAL_ID_TOKEN,
  }), /not authorized for this personal actor profile/i);
});

async function createGatewayTransport(responses, calls = []) {
  let responseRecipientJwk;
  const wallet = new NodeManagedWallet();
  const context = { runtime: { runtimeId: 'gateway-test-runtime', runtimeType: 'backend-service' } };
  await wallet.provisionManagedKeys(context, {
    ownerScope: 'runtime',
    purposes: ['comm-signing', 'comm-encryption'],
    mode: 'deterministic',
    seedMaterial: 'gateway-test-seed',
  });
  const [recipientKey] = await wallet.getPublicJwks(context, {
    ownerScope: 'runtime',
    purpose: 'comm-encryption',
  });
  return {
    calls,
    recipientWallet: wallet,
    recipientContext: context,
    setResponseRecipientJwk(value) { responseRecipientJwk = value; },
    resolveRecipientJwk: async () => recipientKey.publicJwk,
    fetchImpl: async (url, init) => {
      const call = { url, init };
      calls.push(call);
      const response = responses.shift();
      if (!response) throw new Error('Gateway test transport has no queued response.');
      const isEncrypted = new Headers(init.headers).get('content-type') === TransportProfiles.DidcommEncryptedForm;
      if (!isEncrypted) return response;
      const requestJwe = new URLSearchParams(String(init.body)).get('request');
      assert.ok(requestJwe);
      call.decodedRequest = (await wallet.unpackWithContext(requestJwe, { context })).content;
      if (response.status === 202) return response;
      const requestHeader = JSON.parse(Buffer.from(requestJwe.split('.')[0], 'base64url').toString());
      const recipientJwk = requestHeader.jwk || responseRecipientJwk;
      assert.ok(recipientJwk);
      const responseJwe = await wallet.packForRecipientWithContext(
        await response.json(),
        recipientJwk,
        { context },
      );
      return new Response(`response=${encodeURIComponent(responseJwe)}`, {
        status: response.status,
        headers: { 'content-type': TransportProfiles.DidcommEncryptedForm },
      });
    },
  };
}

test('production profile flow enrolls DCR, unlocks with registered-key assertion and returns SMART session', async () => {
  const deps = memoryDeps();
  const calls = [];
  const recipientDids = [];
  const walletSeed = Buffer.alloc(32, 7).toString('base64url');
  const recipientWallet = new NodeManagedWallet();
  const recipientContext = { runtime: { runtimeId: 'gw-recipient', runtimeType: 'backend-service' } };
  await recipientWallet.provisionManagedKeys(recipientContext, {
    ownerScope: 'runtime', purposes: ['comm-signing', 'comm-encryption'], mode: 'deterministic', seedMaterial: 'gw-recipient-seed',
  });
  const [recipientKey] = await recipientWallet.getPublicJwks(recipientContext, {
    ownerScope: 'runtime', purpose: 'comm-encryption',
  });
  const recipientPublicJwk = recipientKey.publicJwk;
  const profileWalletReplica = new NodeManagedWallet();
  const profileContext = {
    profile: { profileId: EXAMPLE_PROFILE_ID },
    runtime: { runtimeId: `${EXAMPLE_PROFILE_ID}:server-runtime`, runtimeType: 'backend-service' },
  };
  await profileWalletReplica.provisionManagedKeys(profileContext, {
    ownerScope: 'profile', purposes: ['actor-signing', 'document-at-rest'], mode: 'deterministic', seedMaterial: walletSeed,
  });
  await profileWalletReplica.provisionManagedKeys(profileContext, {
    ownerScope: 'runtime', purposes: ['openid-id-token-signing', 'vp-token-signing', 'comm-signing', 'comm-encryption'], mode: 'deterministic', seedMaterial: walletSeed,
  });
  const [profileEncryptionKey] = await profileWalletReplica.getPublicJwks(profileContext, {
    ownerScope: 'runtime', purpose: 'comm-encryption',
  });
  const terminalResponses = [
    { access_token: 'initial-access-token' },
    { client_id: 'device-client-1', device_did: 'did:key:device-1' },
    { access_token: 'smart-access-token', token_type: 'Bearer', scope: 'patient/Composition.rs' },
    { access_token: 'renewed-smart-access-token', token_type: 'Bearer', scope: 'patient/Composition.rs' },
  ];
  const manager = new ServerProfileSessionManager({
    ...deps,
    gatewayBaseUrl: 'https://gw.example',
    resolveRecipientJwk: async (did) => {
      recipientDids.push(did);
      return recipientPublicJwk;
    },
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      if (calls.length % 2 === 1) return Response.json({}, { status: 202 });
      const terminalResponse = terminalResponses.shift();
      if (new Headers(init.headers).get('content-type') !== TransportProfiles.DidcommEncryptedForm) {
        return Response.json(terminalResponse);
      }
      const compactResponse = await recipientWallet.packForRecipientWithContext(
        terminalResponse,
        profileEncryptionKey.publicJwk,
        { context: recipientContext },
      );
      return new Response(`response=${encodeURIComponent(compactResponse)}`, {
        status: 200,
        headers: { 'content-type': TransportProfiles.DidcommEncryptedForm },
      });
    },
    requiredConfidentialStorageProfile: 'confidential-pqc-v1',
    appInfo: {
      appId: 'https://portal.example',
      appType: 'Family',
      sector: 'health-care',
    },
    profileProtection: { cost: 1_024 },
  });
  const base = {
    ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
    profileId: EXAMPLE_PROFILE_ID,
    actorKind: ActorKinds.IndividualController,
    actorMode: 'self',
    actorDid: 'did:web:actor.example',
    profileDid: 'did:web:profile.example',
    providerDid: EXAMPLE_PROFILE_PROVIDER_DID,
    routeContext: EXAMPLE_TENANT_ROUTE_CONTEXT,
    allowedSubjectDids: [EXAMPLE_GENERIC_SUBJECT_DID],
    pin: EXAMPLE_PROFILE_PIN,
    idToken: EXAMPLE_DEMO_PORTAL_ID_TOKEN,
    activationCode: EXAMPLE_EMPLOYEE_ACTIVATION_CODE,
    redirectUris: [EXAMPLE_DCR_REDIRECT_URI],
    clientName: EXAMPLE_EMPLOYEE_DCR_CLIENT_NAME,
    walletSeed,
    attester: buildProfileAttester({
      assignmentIdentifier: EXAMPLE_KYC_CONTROLLER_UUID,
      mode: CompositionAttesterModes.Personal,
    }),
    clinicalCreatorBinding: {
      kind: FhirIpsCreatorKinds.IndividualMember,
      actorIdentifier: EXAMPLE_KYC_CONTROLLER_USER_UUID,
      assignmentIdentifier: EXAMPLE_KYC_CONTROLLER_UUID,
      ownerIdentifier: EXAMPLE_PRIVATE_INDIVIDUAL_UUID,
      role: HealthcareActorRoleCodes.Controller,
    },
  };
  const enrolled = await manager.enroll(base);
  assert.equal(enrolled.clientId, 'device-client-1');
  assert.equal(enrolled.deviceDid, 'did:key:device-1');
  assert.ok(enrolled.publicJwks.length >= 5);
  assert.equal(enrolled.publicJwks.some((key) => key.kid === enrolled.storagePublicJwk.kid), false);
  assert.equal(enrolled.storagePublicJwk.crv, 'ML-KEM-768');
  assert.equal(enrolled.confidentialStorageProfile, 'confidential-pqc-v1');
  assert.deepEqual(enrolled.attester, {
    mode: CompositionAttesterModes.Personal,
    party: { reference: `${UrnPrefixes.Uuid}${EXAMPLE_KYC_CONTROLLER_UUID}` },
  });
  // Token/_exchange receives only the trusted OIDC email proof as Bearer. The
  // independent role VP is protected in the profile and used later for SMART.
  assert.equal(
    new Headers(calls[0].init.headers).get('authorization'),
    `Bearer ${base.idToken}`,
  );
  assert.equal(
    new Headers(calls[0].init.headers).get('content-type'),
    TransportProfiles.DidcommEncryptedForm,
  );
  assert.equal(new Headers(calls[0].init.headers).get('AppId'), 'example.portal');
  assert.equal(new Headers(calls[0].init.headers).get('AppVersion'), 'v1.0');
  assert.equal(
    new Headers(calls[2].init.headers).get('content-type'),
    TransportProfiles.DidcommEncryptedForm,
  );
  const encryptedDcr = new URLSearchParams(String(calls[2].init.body)).get('request');
  assert.ok(encryptedDcr);
  const dcrJweHeader = JSON.parse(Buffer.from(encryptedDcr.split('.')[0], 'base64url').toString());
  assert.deepEqual(dcrJweHeader.jwk, profileEncryptionKey.publicJwk);
  const compactDcrJws = Buffer.from(await recipientWallet.decryptCompactJwe(
    encryptedDcr,
    recipientContext,
    { key: { ownerScope: 'runtime', purpose: 'comm-encryption' } },
  )).toString();
  const dcrJwsHeader = JSON.parse(Buffer.from(compactDcrJws.split('.')[0], 'base64url').toString());
  assert.ok(dcrJwsHeader.jwk);
  const dcrRequest = JSON.parse(Buffer.from(compactDcrJws.split('.')[1], 'base64url').toString());
  assert.equal(dcrRequest.iss, base.actorDid);
  assert.deepEqual(dcrRequest.body[IdentityDcrMetadataFields.RedirectUris], [EXAMPLE_DCR_REDIRECT_URI]);
  assert.equal(dcrRequest.body[IdentityDcrMetadataFields.ClientName], EXAMPLE_EMPLOYEE_DCR_CLIENT_NAME);
  assert.deepEqual(dcrRequest.body[IdentityDcrMetadataFields.ClinicalCreatorBinding], {
    kind: FhirIpsCreatorKinds.IndividualMember,
    actorIdentifier: `${UrnPrefixes.Uuid}${EXAMPLE_KYC_CONTROLLER_USER_UUID}`,
    authorIdentifier: `${UrnPrefixes.Uuid}${EXAMPLE_KYC_CONTROLLER_UUID}`,
    ownerIdentifier: `${UrnPrefixes.Uuid}${EXAMPLE_PRIVATE_INDIVIDUAL_UUID}`,
    role: `${HL7_CODING_SYSTEM_V3_ROLE_CODE}|${HealthcareActorRoleCodes.Controller}`,
  });
  assert.deepEqual(
    clinicalCreatorStableFields(enrolled.clinicalCreatorBinding),
    dcrRequest.body[IdentityDcrMetadataFields.ClinicalCreatorBinding],
  );

  const unlocked = await manager.unlock({
    ownerId: base.ownerId,
    profileId: base.profileId,
    subjectDid: base.allowedSubjectDids[0],
    scopes: ['patient/Composition.rs'],
    pin: base.pin,
    idToken: base.idToken,
  });
  assert.equal(unlocked.accessToken, 'smart-access-token');
  assert.equal(unlocked.profile.actorMode, 'self');
  assert.deepEqual(unlocked.attester, enrolled.attester);
  const openedIndividual = await manager.openIndividualController({
    ownerId: base.ownerId,
    sessionId: unlocked.sessionId,
  });
  assert.equal(openedIndividual.session.sessionId, unlocked.sessionId);
  assert.equal(openedIndividual.profile, unlocked.profile);
  assert.ok(openedIndividual.sdk instanceof IndividualControllerSdk);
  assert.equal(
    openedIndividual.getAttesterUriForDocs(),
    `${UrnPrefixes.Uuid}${EXAMPLE_KYC_CONTROLLER_UUID}`,
  );
  assert.deepEqual(
    openedIndividual.getDocumentAttester(),
    enrolled.attester,
  );
  assert.equal(
    new Headers(calls[4].init.headers).get('content-type'),
    TransportProfiles.DidcommEncryptedForm,
  );
  const smartRequestJwe = new URLSearchParams(String(calls[4].init.body)).get('request');
  assert.ok(smartRequestJwe);
  const smartRequestJws = Buffer.from(await recipientWallet.decryptCompactJwe(
    smartRequestJwe,
    recipientContext,
    { key: { ownerScope: 'runtime', purpose: 'comm-encryption' } },
  )).toString();
  const smartRequest = JSON.parse(Buffer.from(smartRequestJws.split('.')[1], 'base64url').toString());
  assert.match(smartRequest.body.client_assertion, /^[^.]+\.[^.]+\.[^.]+$/);
  const claims = JSON.parse(Buffer.from(smartRequest.body.client_assertion.split('.')[1], 'base64url').toString());
  assert.equal(claims.iss, 'device-client-1');
  assert.equal('vp_token' in smartRequest.body, false);
  assert.equal(smartRequest.body.acr_values, 'urn:antifraud:acr:openid4vp:individual');
  assert.ok(deps.sessions.get(unlocked.sessionId).sealedUnlockedWalletSeed);
  const packedPoll = await unlocked.secureTransportAdapter.pack({ thid: 'message-1' });
  const compactPollJws = Buffer.from(await recipientWallet.decryptCompactJwe(
    packedPoll,
    recipientContext,
    { key: { ownerScope: 'runtime', purpose: 'comm-encryption' } },
  )).toString();
  const pollClaims = JSON.parse(Buffer.from(compactPollJws.split('.')[1], 'base64url').toString());
  assert.deepEqual(pollClaims, {
    thid: 'message-1',
    iss: base.actorDid,
    client_id: unlocked.profile.clientId,
  });
  assert.deepEqual([...new Set(recipientDids)], [base.providerDid]);
  const protectedDocument = await unlocked.confidentialStorageAdapter.protect({ id: 'health-1', content: { note: 'private' } });
  assert.equal(typeof protectedDocument.jwe, 'string');
  const resolvedAgain = await manager.resolveSession(base.ownerId, unlocked.sessionId);
  assert.deepEqual(
    await resolvedAgain.confidentialStorageAdapter.unprotect(protectedDocument),
    { id: 'health-1', content: { note: 'private' } },
  );
  const refreshed = await manager.refreshSession(base.ownerId, unlocked.sessionId, 'fresh-firebase-id-token');
  assert.equal(refreshed.sessionId, unlocked.sessionId);
  assert.equal(refreshed.accessToken, 'renewed-smart-access-token');
  assert.equal(deps.sessions.size, 1);
});

test('authorized wallet material replaces the PIN without rotating keys or contacting GW', async () => {
  const deps = memoryDeps();
  const manager = new ServerProfileSessionManager({
    ...deps,
    gatewayBaseUrl: 'https://gw.example',
    fetchImpl: async () => { throw new Error('PIN replacement must not call GW.'); },
    profileProtection: { cost: 1_024 },
  });
  const walletSeed = Buffer.alloc(32, 21).toString('base64url');
  const walletKeyDerivationId = 'profile-pin-replacement';
  const wallet = new NodeManagedWallet();
  const walletContext = {
    profile: { profileId: walletKeyDerivationId },
    runtime: { runtimeId: `${walletKeyDerivationId}:server-runtime`, runtimeType: 'backend-service' },
  };
  await wallet.provisionManagedKeys(walletContext, {
    ownerScope: 'profile', purposes: ['actor-signing', 'document-at-rest'], mode: 'deterministic', seedMaterial: walletSeed,
  });
  await wallet.provisionManagedKeys(walletContext, {
    ownerScope: 'runtime', purposes: ['openid-id-token-signing', 'vp-token-signing', 'comm-signing', 'comm-encryption'], mode: 'deterministic', seedMaterial: walletSeed,
  });
  const publicJwks = (await wallet.getPublicJwks(walletContext, {}))
    .filter(entry => entry.purpose !== 'document-at-rest')
    .map(entry => entry.publicJwk);
  const profile = {
    profileId: 'profile-pin-replacement', walletKeyDerivationId, ownerId: 'owner-1',
    actorKind: ActorKinds.IndividualController, actorMode: 'self',
    actorDid: 'did:web:actor.example', profileDid: 'did:web:actor.example', providerDid: 'did:web:provider.example',
    routeContext: { tenantId: 'tenant-1', jurisdiction: 'ES', sector: 'health-care' },
    allowedSubjectDids: ['did:web:actor.example'], clientId: 'client-1',
    deviceDid: 'did:key:device-1', publicJwks,
    protectedWalletSeed: await protectServerProfileSecret(walletSeed, '123456', 'profile-pin-replacement:wallet-seed', deps.sealer, { cost: 1_024 }),
    failedUnlocks: 4, lockedUntil: '2099-01-01T00:00:00.000Z',
    createdAt: '2026-08-27T00:00:00.000Z', updatedAt: '2026-08-27T00:00:00.000Z',
  };
  deps.profiles.set(profile.profileId, profile);
  deps.sessions.set('old-session', {
    sessionId: 'old-session', ownerId: profile.ownerId, profileId: profile.profileId,
    subjectDid: profile.profileDid, scopes: [], sealedUnlockedWalletSeed: 'old', sealedAccessToken: 'old',
    expiresAt: '2099-01-01T00:00:00.000Z',
  });

  const replaced = await manager.replaceProfilePinFromAuthorizedSecrets({
    ownerId: profile.ownerId,
    profileId: profile.profileId,
    authorizedWalletSeed: walletSeed,
    newPin: '654321',
  });

  assert.deepEqual(replaced.publicJwks, publicJwks);
  assert.equal(replaced.clientId, profile.clientId);
  assert.equal(replaced.deviceDid, profile.deviceDid);
  assert.equal(replaced.failedUnlocks, 0);
  assert.equal(replaced.lockedUntil, undefined);
  assert.equal(deps.sessions.size, 0);
  assert.equal(
    await openServerProfileSecret(replaced.protectedWalletSeed, '654321', `${profile.profileId}:wallet-seed`, deps.sealer),
    walletSeed,
  );
  await assert.rejects(
    openServerProfileSecret(replaced.protectedWalletSeed, '123456', `${profile.profileId}:wallet-seed`, deps.sealer),
    /Profile PIN rejected/,
  );
});

test('PIN replacement rejects a seed that does not match the registered device keys', async () => {
  const deps = memoryDeps();
  const manager = new ServerProfileSessionManager({ ...deps, gatewayBaseUrl: 'https://gw.example', profileProtection: { cost: 1_024 } });
  deps.profiles.set('profile-1', {
    profileId: 'profile-1', ownerId: 'owner-1', actorKind: ActorKinds.IndividualController, actorMode: 'self',
    actorDid: 'did:web:actor.example', profileDid: 'did:web:actor.example', providerDid: 'did:web:provider.example',
    routeContext: { tenantId: 'tenant-1', jurisdiction: 'ES', sector: 'health-care' }, allowedSubjectDids: [],
    clientId: 'client-1', deviceDid: 'did:key:device-1', publicJwks: [{ kid: 'registered-key' }],
    protectedWalletSeed: await protectServerProfileSecret(Buffer.alloc(32, 1).toString('base64url'), '123456', 'profile-1:wallet-seed', deps.sealer, { cost: 1_024 }),
    failedUnlocks: 0, createdAt: '2026-08-27T00:00:00.000Z', updatedAt: '2026-08-27T00:00:00.000Z',
  });
  await assert.rejects(manager.replaceProfilePinFromAuthorizedSecrets({
    ownerId: 'owner-1', profileId: 'profile-1', authorizedWalletSeed: Buffer.alloc(32, 2).toString('base64url'), newPin: '654321',
  }), /does not match registered profile keys/);
});

test('profile enrollment does not accept a controller VP as a replacement for the signed email id_token', async () => {
  const deps = memoryDeps();
  const manager = new ServerProfileSessionManager({
    store: deps.store,
    sealer: deps.sealer,
    gatewayBaseUrl: 'https://gw.example',
    fetchImpl: async () => {
      throw new Error('GW must not be called without the email-proof id_token.');
    },
  });

  // Supplying a valid-looking VP is deliberately insufficient: this check
  // must fail before any Token/_exchange or DCR network request is attempted.
  await assert.rejects(manager.enroll({
    ownerId: 'owner-1',
    profileId: 'profile-1',
    actorKind: ActorKinds.OrganizationController,
    actorMode: 'controller',
    actorDid: 'did:web:actor.example',
    profileDid: 'did:web:actor.example',
    providerDid: 'did:web:provider.example',
    routeContext: { tenantId: 'VATES-TEST', jurisdiction: 'ES', sector: 'health-care' },
    allowedSubjectDids: ['did:web:provider.example'],
    pin: '123456',
    activationCode: 'activation-code',
    vpToken: 'signed-controller-vp',
    idToken: '',
  }), /requires idToken/);
});

test('organization and professional enrollment requires an independent signed VP', async () => {
  const deps = memoryDeps();
  const manager = new ServerProfileSessionManager({
    store: deps.store,
    sealer: deps.sealer,
    gatewayBaseUrl: 'https://gw.example',
    resolveRecipientJwk: async () => ({}),
    fetchImpl: async () => { throw new Error('GW must not be called without the actor VP.'); },
  });
  await assert.rejects(manager.enroll({
    ownerId: 'owner-1', profileId: 'profile-1',
    actorKind: ActorKinds.OrganizationController, actorMode: 'controller',
    actorDid: 'did:web:actor.example', profileDid: 'did:web:actor.example',
    providerDid: 'did:web:provider.example',
    routeContext: { tenantId: 'VATES-TEST', jurisdiction: 'ES', sector: 'health-care' },
    allowedSubjectDids: ['did:web:provider.example'], pin: '123456',
    activationCode: 'activation-code', idToken: 'signed-email-id-token',
  }), /requires vpToken for this actor kind/);
});

test('professional profile rejects a creator assignment whose role differs from its proof', async () => {
  const deps = memoryDeps();
  const manager = new ServerProfileSessionManager({
    store: deps.store,
    sealer: deps.sealer,
    gatewayBaseUrl: 'https://gw.example',
    fetchImpl: async () => { throw new Error('GW must not be called for a mismatched role.'); },
  });
  await assert.rejects(manager.enroll({
    ownerId: EXAMPLE_ACCOUNT_OWNER_ID,
    profileId: EXAMPLE_PROFILE_ID,
    actorKind: ActorKinds.OrganizationEmployee,
    actorMode: 'member',
    actorDid: EXAMPLE_PROFILE_PROVIDER_DID,
    profileDid: EXAMPLE_PROFILE_PROVIDER_DID,
    providerDid: EXAMPLE_PROFILE_PROVIDER_DID,
    routeContext: EXAMPLE_TENANT_ROUTE_CONTEXT,
    allowedSubjectDids: [EXAMPLE_PROFILE_PROVIDER_DID],
    pin: EXAMPLE_PROFILE_PIN,
    activationCode: EXAMPLE_EMPLOYEE_ACTIVATION_CODE,
    idToken: EXAMPLE_DEMO_PORTAL_ID_TOKEN,
    professionalProof: { role: HealthcareActorRoles.Veterinarian },
    clinicalCreatorBinding: {
      kind: FhirIpsCreatorKinds.Professional,
      actorIdentifier: EXAMPLE_KYC_CONTROLLER_USER_UUID,
      assignmentIdentifier: EXAMPLE_KYC_CONTROLLER_UUID,
      ownerIdentifier: EXAMPLE_PROVIDER_ORGANIZATION_AUTHORIZATION_URN_CDS,
      role: EXAMPLE_HEALTHCARE_ACTOR_ROLE_PHYSICIAN,
    },
  }), /creator binding role must equal professionalProof.role/);
});

test('employee enrollment builds its signed role VP after DCR instead of copying idToken', async () => {
  const deps = memoryDeps();
  const calls = [];
  const responses = [
    Response.json({}, { status: 202 }),
    Response.json({ access_token: 'initial-access-token' }),
    Response.json({}, { status: 202 }),
    Response.json({ client_id: 'employee-device-client', device_did: 'did:key:employee-device' }),
  ];
  const gateway = await createGatewayTransport(responses, calls);
  const manager = new ServerProfileSessionManager({
    ...deps,
    gatewayBaseUrl: 'https://gw.example',
    resolveRecipientJwk: gateway.resolveRecipientJwk,
    fetchImpl: gateway.fetchImpl,
    profileProtection: { cost: 1_024 },
  });
  const profile = await manager.enroll({
    ownerId: 'employee-owner', profileId: 'employee-profile',
    actorKind: ActorKinds.OrganizationEmployee, actorMode: 'member',
    actorDid: 'did:web:clinic.example:employees:zStableActor',
    profileDid: 'did:web:clinic.example:employees:zStableActor',
    providerDid: 'did:web:clinic.example',
    routeContext: { tenantId: 'CA-BC-CLINIC', jurisdiction: 'CA-BC', sector: 'animal-care' },
    allowedSubjectDids: ['did:web:clinic.example:employees:zStableActor'],
    pin: '123456', idToken: 'signed-oidc-email-token', activationCode: 'employee-activation-code',
    professionalProof: { role: 'ISCO-08|2250', sameAs: 'urn:multibase:zStableActor' },
    redirectUris: [EXAMPLE_DCR_REDIRECT_URI],
    clientName: EXAMPLE_EMPLOYEE_DCR_CLIENT_NAME,
    clinicalCreatorBinding: {
      kind: FhirIpsCreatorKinds.Professional,
      actorIdentifier: EXAMPLE_KYC_CONTROLLER_USER_UUID,
      assignmentIdentifier: EXAMPLE_KYC_CONTROLLER_UUID,
      ownerIdentifier: EXAMPLE_PROVIDER_ORGANIZATION_AUTHORIZATION_URN_CDS,
      role: HealthcareActorRoleCodes.Veterinarian,
    },
  });
  assert.equal(profile.clinicalCreatorBinding.actorIdentifier, `urn:uuid:${EXAMPLE_KYC_CONTROLLER_USER_UUID}`);
  assert.equal(profile.clinicalCreatorBinding.authorIdentifier, `urn:uuid:${EXAMPLE_KYC_CONTROLLER_UUID}`);
  assert.deepEqual(profile.clinicalCreatorBinding.actorDids, [profile.actorDid]);
  assert.ok(profile.clinicalCreatorBinding.dcrClientIds.includes(profile.clientId));
  assert.ok(profile.clinicalCreatorBinding.dcrClientIds.includes(profile.clientInstanceId));
  assert.ok(profile.clinicalCreatorBinding.keyIds.includes(profile.clientInstanceId));
  const encryptedDcr = new URLSearchParams(String(calls[2].init.body)).get('request');
  const compactDcrJws = Buffer.from(await gateway.recipientWallet.decryptCompactJwe(
    encryptedDcr,
    gateway.recipientContext,
    { key: { ownerScope: 'runtime', purpose: 'comm-encryption' } },
  )).toString();
  const dcrRequest = JSON.parse(Buffer.from(compactDcrJws.split('.')[1], 'base64url').toString());
  assert.deepEqual(
    dcrRequest.body[IdentityDcrMetadataFields.ClinicalCreatorBinding],
    clinicalCreatorStableFields(profile.clinicalCreatorBinding),
  );
  const ipsCreator = exportServerProfileClinicalCreatorIps(profile);
  assert.equal(ipsCreator.provenance.authorReference, profile.clinicalCreatorBinding.ownerIdentifier);
  assert.deepEqual(ipsCreator.provenance.attesters, [{
    mode: CompositionAttesterModes.Professional,
    party: { reference: profile.clinicalCreatorBinding.authorIdentifier },
  }]);
  assert.equal(ipsCreator.author.authorReference, profile.clinicalCreatorBinding.authorIdentifier);
  const managerIpsCreator = await manager.exportClinicalCreatorIps({
    ownerId: profile.ownerId,
    profileId: profile.profileId,
  });
  assert.deepEqual(managerIpsCreator.provenance, ipsCreator.provenance);
  const professionallyAttested = await manager.exportClinicalCreatorIps({
    ownerId: profile.ownerId,
    profileId: profile.profileId,
    sourceAuthor: ClinicalSourceAuthorSelections.Creator,
  });
  // The provider is the document author; the authenticated PractitionerRole attests it.
  assert.equal(
    professionallyAttested.provenance.authorReference,
    profile.clinicalCreatorBinding.ownerIdentifier,
  );
  assert.equal(
    professionallyAttested.provenance.attesters[0].party.reference,
    profile.clinicalCreatorBinding.authorIdentifier,
  );
  await assert.rejects(() => manager.exportClinicalCreatorIps({
    ownerId: profile.ownerId,
    profileId: profile.profileId,
    sourceAuthor: 'urn:uuid:browser-supplied-author',
  }), /sourceAuthor/);
  const vpToken = await openServerProfileSecret(
    profile.protectedVpToken,
    '123456',
    'employee-profile:vp-token',
    deps.sealer,
  );
  assert.notEqual(vpToken, 'signed-oidc-email-token');
  const [encodedHeader, encodedPayload, signature] = vpToken.split('.');
  const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString());
  const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString());
  assert.equal(header.alg, 'ES384');
  assert.ok(header.kid);
  assert.ok(signature.length > 20);
  assert.equal(payload.sub, 'did:web:clinic.example:employees:zStableActor');
  assert.equal(payload.vp.holder, 'employee-device-client');
  assert.equal(payload.vp.verifiableCredential[0].credentialSubject.hasOccupation, 'ISCO-08|2250');
});

function clinicalCreatorStableFields(binding) {
  return {
    kind: binding.kind,
    actorIdentifier: binding.actorIdentifier,
    authorIdentifier: binding.authorIdentifier,
    ownerIdentifier: binding.ownerIdentifier,
    role: binding.role,
  };
}

test('member provenance keeps the selected personal author separate from its attester', () => {
  const clinicalCreatorBinding = {
    kind: FhirIpsCreatorKinds.IndividualMember,
    actorIdentifier: `urn:uuid:${EXAMPLE_KYC_CONTROLLER_USER_UUID}`,
    authorIdentifier: `urn:uuid:${EXAMPLE_KYC_CONTROLLER_UUID}`,
    ownerIdentifier: EXAMPLE_SUBJECT_DID,
    role: EXAMPLE_RELATED_PERSON_ROLE,
    actorDids: [EXAMPLE_RELATED_PERSON_MEMBER_DID],
  };
  const protectedProfile = {
    actorDid: EXAMPLE_RELATED_PERSON_MEMBER_DID,
    clinicalCreatorBinding,
  };

  // The member creates the content through its protected assignment.
  const memberAuthored = exportServerProfileClinicalCreatorIps(protectedProfile);
  assert.equal(memberAuthored.provenance.authorReference, clinicalCreatorBinding.authorIdentifier);
  assert.equal(
    memberAuthored.provenance.attesters[0].party.reference,
    clinicalCreatorBinding.authorIdentifier,
  );

  // A member-originated fact uses the RelatedPerson as author and attester.
  const memberAttested = exportServerProfileClinicalCreatorIps(protectedProfile, {
    sourceAuthor: ClinicalSourceAuthorSelections.Creator,
  });
  assert.equal(memberAttested.provenance.authorReference, clinicalCreatorBinding.authorIdentifier);
  assert.equal(
    memberAttested.provenance.attesters[0].party.reference,
    clinicalCreatorBinding.authorIdentifier,
  );

  // A fact dictated or originated by the individual keeps the individual as
  // author; the registered RelatedPerson is still the explicit attester.
  const individualAuthored = exportServerProfileClinicalCreatorIps(protectedProfile, {
    sourceAuthor: ClinicalSourceAuthorSelections.Owner,
  });
  assert.equal(individualAuthored.provenance.authorReference, clinicalCreatorBinding.ownerIdentifier);
  assert.equal(
    individualAuthored.provenance.attesters[0].party.reference,
    clinicalCreatorBinding.authorIdentifier,
  );
});

test('fresh OTP recovery rotates employee wallet keys, invalidates old sessions and opens with the new PIN', async () => {
  const deps = memoryDeps();
  const oldProfile = {
    profileId: 'employee-profile', ownerId: 'employee-owner',
    actorKind: ActorKinds.OrganizationEmployee, actorMode: 'member',
    actorDid: 'did:web:clinic.example:employees:zStableActor',
    profileDid: 'did:web:clinic.example:employees:zStableActor',
    providerDid: 'did:web:clinic.example',
    routeContext: { tenantId: 'CA-BC-CLINIC', jurisdiction: 'CA-BC', sector: 'animal-care' },
    allowedSubjectDids: ['did:web:clinic.example:employees:zStableActor'],
    clientId: 'old-client', clientInstanceId: 'browser-installation', deviceDid: 'did:key:old-device',
    clinicalCreatorBinding: {
      kind: FhirIpsCreatorKinds.Professional,
      actorIdentifier: `urn:uuid:${EXAMPLE_KYC_CONTROLLER_USER_UUID}`,
      authorIdentifier: `urn:uuid:${EXAMPLE_KYC_CONTROLLER_UUID}`,
      ownerIdentifier: EXAMPLE_PROVIDER_ORGANIZATION_AUTHORIZATION_URN_CDS,
      role: HealthcareActorRoles.MedicalSecretary,
      actorDids: ['did:web:clinic.example:employees:zStableActor'],
      dcrClientIds: ['old-client', 'browser-installation'],
      keyIds: ['old-signing-key'],
    },
    publicJwks: [{ kid: 'old-signing-key' }],
    protectedWalletSeed: await protectServerProfileSecret(
      Buffer.alloc(32, 1).toString('base64url'), 'old-pin', 'employee-profile:wallet-seed', deps.sealer, { cost: 1_024 },
    ),
    failedUnlocks: 3,
    createdAt: '2026-08-01T00:00:00.000Z', updatedAt: '2026-08-01T00:00:00.000Z',
  };
  deps.profiles.set(oldProfile.profileId, oldProfile);
  deps.sessions.set('old-session', {
    sessionId: 'old-session', ownerId: oldProfile.ownerId, profileId: oldProfile.profileId,
    subjectDid: oldProfile.actorDid, scopes: ['patient/Composition.rs'],
    sealedUnlockedWalletSeed: 'old', sealedAccessToken: 'old', expiresAt: '2099-01-01T00:00:00.000Z',
  });
  const calls = [];
  const responses = [
    Response.json({}, { status: 202 }),
    Response.json({
      activation_code: 'lic-replacement',
      license_id: 'license-1',
      employee_role: 'ISCO-08|3344',
      employee_same_as: 'urn:multibase:zStableActor',
    }),
    Response.json({}, { status: 202 }),
    Response.json({ access_token: 'replacement-initial-access-token' }),
    Response.json({}, { status: 202 }),
    Response.json({ client_id: 'new-client', device_did: 'did:key:new-device' }),
    Response.json({}, { status: 202 }),
    Response.json({ access_token: 'new-smart-access-token', token_type: 'Bearer', scope: 'patient/Composition.rs' }),
  ];
  const gateway = await createGatewayTransport(responses, calls);
  const manager = new ServerProfileSessionManager({
    ...deps,
    gatewayBaseUrl: 'https://gw.example',
    resolveRecipientJwk: gateway.resolveRecipientJwk,
    fetchImpl: gateway.fetchImpl,
    profileProtection: { cost: 1_024 },
  });

  const rotatedProfile = await manager.rotateEmployeeProfileWithOtp({
    ownerId: oldProfile.ownerId,
    profileId: oldProfile.profileId,
    idToken: 'fresh-marked-email-otp-id-token',
    newPin: '654321',
    redirectUris: [EXAMPLE_DCR_REDIRECT_URI],
    clientName: EXAMPLE_EMPLOYEE_DCR_CLIENT_NAME,
  });
  gateway.setResponseRecipientJwk(rotatedProfile.publicJwks.find((jwk) => jwk.crv === 'ML-KEM-768'));
  const rotatedSession = await manager.unlock({
    ownerId: oldProfile.ownerId,
    profileId: oldProfile.profileId,
    subjectDid: oldProfile.actorDid,
    scopes: ['patient/Composition.rs'],
    pin: '654321',
    idToken: 'fresh-marked-email-otp-id-token',
  });

  assert.match(calls[0].url, /\/identity\/auth\/_recover$/);
  assert.equal(JSON.parse(String(calls[0].init.body)).client_instance_id, 'browser-installation');
  assert.equal(rotatedProfile.clientId, 'new-client');
  assert.equal(rotatedProfile.deviceDid, 'did:key:new-device');
  assert.notDeepEqual(rotatedProfile.publicJwks, oldProfile.publicJwks);
  assert.equal(rotatedProfile.clinicalCreatorBinding.actorIdentifier, oldProfile.clinicalCreatorBinding.actorIdentifier);
  assert.equal(rotatedProfile.clinicalCreatorBinding.authorIdentifier, oldProfile.clinicalCreatorBinding.authorIdentifier);
  assert.ok(!rotatedProfile.clinicalCreatorBinding.dcrClientIds.includes('old-client'));
  assert.ok(rotatedProfile.clinicalCreatorBinding.dcrClientIds.includes(rotatedProfile.clientId));
  assert.equal(rotatedSession.accessToken, 'new-smart-access-token');
  assert.equal(deps.sessions.has('old-session'), false);
  assert.equal(deps.profiles.get(oldProfile.profileId).failedUnlocks, 0);
  await assert.rejects(openServerProfileSecret(
    rotatedProfile.protectedWalletSeed, 'old-pin', 'employee-profile:wallet-seed', deps.sealer,
  ), /PIN rejected/);
  await assert.doesNotReject(openServerProfileSecret(
    rotatedProfile.protectedWalletSeed, '654321', 'employee-profile:wallet-seed', deps.sealer,
  ));
});

test('server-only bootstrap seed and stable derivation id reproduce controller public keys', async () => {
  const bootstrapSeed = Buffer.alloc(32, 7).toString('base64url');
  const derivationId = 'organization-controller:stable-actor-1:v1';
  const enroll = async (profileId) => {
    const deps = memoryDeps();
    const responses = [
      Response.json({}, { status: 202 }),
      Response.json({ access_token: 'initial-access-token' }),
      Response.json({}, { status: 202 }),
      Response.json({ client_id: `client-${profileId}` }),
    ];
    const gateway = await createGatewayTransport(responses);
    const manager = new ServerProfileSessionManager({
      ...deps,
      gatewayBaseUrl: 'https://gw.example',
      resolveRecipientJwk: gateway.resolveRecipientJwk,
      fetchImpl: gateway.fetchImpl,
      profileProtection: { cost: 1_024 },
    });
    return manager.enroll({
      ownerId: `owner-${profileId}`,
      profileId,
      walletSeed: bootstrapSeed,
      walletKeyDerivationId: derivationId,
      actorKind: ActorKinds.OrganizationController,
      actorMode: 'controller',
      actorDid: 'did:web:controller.example',
      profileDid: 'did:web:controller.example',
      providerDid: 'did:web:tenant.example',
      routeContext: { tenantId: 'VATES-TEST', jurisdiction: 'ES', sector: 'health-research' },
      allowedSubjectDids: ['did:web:tenant.example'],
      pin: '123456',
      idToken: 'id-token',
      activationCode: 'activation-code',
      vpToken: 'vp-token',
      redirectUris: ['https://portal.example.org/auth/callback'],
      clientName: 'Example Organization Portal',
    });
  };
  const first = await enroll('firebase-profile-a');
  const second = await enroll('firebase-profile-b');
  assert.equal(first.walletKeyDerivationId, derivationId);
  assert.deepEqual(first.publicJwks, second.publicJwks);
  assert.deepEqual(first.storagePublicJwk, second.storagePublicJwk);
});

test('server profile enrollment rejects malformed recovery seeds', async () => {
  const deps = memoryDeps();
  const manager = new ServerProfileSessionManager({
    ...deps, gatewayBaseUrl: 'https://gw.example', resolveRecipientJwk: async () => ({}),
  });
  await assert.rejects(manager.enroll({
    ownerId: 'owner', profileId: 'profile', walletSeed: 'not-a-32-byte-seed',
    actorKind: ActorKinds.OrganizationController, actorMode: 'controller',
    actorDid: 'did:web:actor', profileDid: 'did:web:profile', providerDid: 'did:web:provider',
    routeContext: { tenantId: 'tenant', jurisdiction: 'ES', sector: 'health-research' },
    allowedSubjectDids: ['did:web:tenant'], pin: '123456', idToken: 'id',
    activationCode: 'code', vpToken: 'vp',
  }), /32-byte base64url/);
});

test('server bootstrap derives public controller binding material without a gateway call', async () => {
  const deps = memoryDeps();
  const manager = new ServerProfileSessionManager({
    ...deps, gatewayBaseUrl: 'https://gw.example', resolveRecipientJwk: async () => ({}),
    fetchImpl: async () => { throw new Error('network must not be used'); },
  });
  const keys = await manager.prepareEnrollmentPublicKeys({
    walletSeed: Buffer.alloc(32, 9).toString('base64url'),
    walletKeyDerivationId: 'organization-controller:cto@example.org:v1',
  });
  const actorKey = keys.find((entry) => entry.purpose === 'actor-signing');
  assert.equal(actorKey.alg, 'ES384');
  assert.match(actorKey.kid, /^urn:ietf:params:oauth:jwk-thumbprint:sha-256:/);
  assert.equal('d' in actorKey.publicJwk, false);
});

test('high-level manager opens the organization-controller facade without transport plumbing', async () => {
  const deps = memoryDeps();
  const walletSeed = Buffer.alloc(32, 12).toString('base64url');
  const walletKeyDerivationId = 'organization-controller:profile-1:wallet-v1';
  const providerDid = 'did:web:gw.example:tenant-1';
  const gatewayWallet = new NodeManagedWallet();
  const gatewayContext = { runtime: { runtimeId: 'gateway-runtime', runtimeType: 'backend-service' } };
  await gatewayWallet.provisionManagedKeys(gatewayContext, {
    ownerScope: 'runtime', purposes: ['comm-signing', 'comm-encryption'], mode: 'deterministic', seedMaterial: 'gateway-seed',
  });
  const [gatewayEncryption] = await gatewayWallet.getPublicJwks(gatewayContext, {
    ownerScope: 'runtime', purpose: 'comm-encryption',
  });
  const calls = [];
  let terminalResponseJwe = '';
  const manager = new ServerProfileSessionManager({
    ...deps,
    gatewayBaseUrl: 'https://gw.example',
    appInfo: { appId: 'https://professional.example', appType: 'Organization', sector: 'health-care' },
    resolveRecipientJwk: async (did) => {
      assert.equal(did, providerDid);
      return gatewayEncryption.publicJwk;
    },
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      if (!new URL(String(url)).pathname.endsWith('-response')) return Response.json({}, { status: 202 });
      return new Response(`response=${encodeURIComponent(terminalResponseJwe)}`, {
        status: 200,
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
      });
    },
  });
  const enrollmentKeys = await manager.prepareEnrollmentPublicKeys({ walletSeed, walletKeyDerivationId });
  const profile = {
    profileId: 'controller-profile-1',
    walletKeyDerivationId,
    ownerId: 'firebase-owner-1',
    actorKind: ActorKinds.OrganizationController,
    actorMode: 'controller',
    actorDid: 'did:web:gw.example:tenant-1:controllers:primary',
    profileDid: 'did:web:gw.example:tenant-1:controllers:primary',
    providerDid,
    routeContext: { tenantId: 'tenant-1', jurisdiction: 'ES', sector: 'health-care' },
    allowedSubjectDids: [providerDid],
    clientId: 'dcr-client-1',
    clientInstanceId: enrollmentKeys.find((entry) => entry.purpose === 'openid-id-token-signing').kid,
    deviceDid: 'did:key:device-1',
    publicJwks: enrollmentKeys.filter((entry) => entry.purpose !== 'document-at-rest').map((entry) => entry.publicJwk),
    storagePublicJwk: enrollmentKeys.find((entry) => entry.purpose === 'document-at-rest').publicJwk,
    protectedWalletSeed: await protectServerProfileSecret(
      walletSeed, '123456', 'controller-profile-1:wallet-seed', deps.sealer, { cost: 1_024 },
    ),
    failedUnlocks: 0,
    createdAt: '2026-08-26T00:00:00.000Z',
    updatedAt: '2026-08-26T00:00:00.000Z',
  };
  deps.profiles.set(profile.profileId, profile);
  const portalEncryption = enrollmentKeys.find((entry) => entry.purpose === 'comm-encryption');
  terminalResponseJwe = await gatewayWallet.packForRecipientWithContext({
    data: [{ response: { status: '200' } }],
  }, portalEncryption.publicJwk, { context: gatewayContext });

  // A BFF that lets this manager own PIN verification gets the same facade;
  // opening it is local and must not contact GW.
  const pinOpened = await manager.openOrganizationController({
    ownerId: profile.ownerId,
    profileId: profile.profileId,
    idToken: 'fresh-signed-id-token',
    pin: '123456',
  });
  assert.equal(pinOpened.profile, profile);
  assert.equal(calls.length, 0);

  // A product-managed passkey/session may unseal the seed itself, but a wrong
  // seed must fail against the registered public keys before network traffic.
  await assert.rejects(manager.openOrganizationController({
    ownerId: profile.ownerId,
    profileId: profile.profileId,
    idToken: 'fresh-signed-id-token',
    authorizedWalletSeed: Buffer.alloc(32, 13).toString('base64url'),
  }), /does not match registered profile keys/);
  assert.equal(calls.length, 0);

  const opened = await manager.openOrganizationController({
    ownerId: profile.ownerId,
    profileId: profile.profileId,
    idToken: 'fresh-signed-id-token',
    authorizedWalletSeed: walletSeed,
  });
  const result = await opened.sdk.createOrganizationEmployee(profile.routeContext, {
    employeeClaims: {
      '@context': 'org.schema',
      'org.schema.Person.email': 'employee@example.test',
      'org.schema.Person.hasOccupation.identifier.value': 'ISCO-08|3344',
    },
  }, { intervalMs: 1, timeoutMs: 100 });

  assert.equal(opened.profile, profile);
  assert.equal(result.poll.status, 200);
  assert.equal(calls.length, 2);
  assert.equal(new Headers(calls[0].init.headers).get('AppId'), 'example.professional');
  const compactRequest = new URLSearchParams(String(calls[0].init.body)).get('request');
  const compactRequestJws = Buffer.from(await gatewayWallet.decryptCompactJwe(
    compactRequest,
    gatewayContext,
    { key: { ownerScope: 'runtime', purpose: 'comm-encryption' } },
  )).toString();
  const message = JSON.parse(Buffer.from(compactRequestJws.split('.')[1], 'base64url').toString());
  assert.equal(message.iss, profile.actorDid);
  assert.equal(message.aud, profile.providerDid);
  assert.equal(message.client_id, profile.clientId);

  // Exercise the same registered wallet, bearer, and encrypted transport for a catalogue write.
  const { v4 } = JSON.parse(readFileSync(new URL('./fixtures/ocean-catalogue.json', import.meta.url), 'utf8'));
  const operationId = randomUUID();
  terminalResponseJwe = await gatewayWallet.packForRecipientWithContext({
    type: 'org.w3.dcat.catalog-publication', thid: operationId, body: { total: 1 },
  }, portalEncryption.publicJwk, { context: gatewayContext });
  const publication = await opened.sdk.publishCatalogue({ kind: CatalogueKind.Dataset, operationId, sources: [{ ddo: v4 }] });
  assert.deepEqual(publication.ids, [v4.id]);
  assert.match(calls[2].url, /\/tenant-1\/cds-ES\/v1\/health-care\/organization\/org.w3.dcat\/Catalog\/_upsert$/u);
  assert.equal(new Headers(calls[2].init.headers).get('Authorization'), 'Bearer fresh-signed-id-token');
  const publicationJwe = new URLSearchParams(String(calls[2].init.body)).get('request');
  const publicationJws = Buffer.from(await gatewayWallet.decryptCompactJwe(
    publicationJwe, gatewayContext, { key: { ownerScope: 'runtime', purpose: 'comm-encryption' } },
  )).toString();
  const publicationMessage = JSON.parse(Buffer.from(publicationJws.split('.')[1], 'base64url').toString());
  assert.equal(publicationMessage.iss, profile.actorDid);
  assert.equal(publicationMessage.aud, profile.providerDid);
  assert.equal(publicationMessage.client_id, profile.clientId);
  assert.equal(publicationMessage.body.data[0].id, v4.id);
});

test('high-level manager opens a professional and owns SMART proof plumbing', async () => {
  const deps = memoryDeps();
  const walletSeed = Buffer.alloc(32, 14).toString('base64url');
  const walletKeyDerivationId = 'organization-employee:profile-1:wallet-v1';
  const calls = [];
  const gateway = await createGatewayTransport([
    Response.json({}, { status: 202 }),
    Response.json({ access_token: 'professional-smart-token', token_type: 'Bearer', scope: 'patient/Composition.rs' }),
  ], calls);
  const manager = new ServerProfileSessionManager({
    ...deps,
    gatewayBaseUrl: 'https://gw.example',
    appInfo: { appId: 'https://professional.example', appType: 'Organization', sector: 'animal-care' },
    resolveRecipientJwk: gateway.resolveRecipientJwk,
    fetchImpl: gateway.fetchImpl,
  });
  const enrollmentKeys = await manager.prepareEnrollmentPublicKeys({ walletSeed, walletKeyDerivationId });
  gateway.setResponseRecipientJwk(enrollmentKeys.find((entry) => entry.purpose === 'comm-encryption').publicJwk);
  const profile = {
    profileId: 'employee-profile-1',
    walletKeyDerivationId,
    ownerId: 'firebase-owner-1',
    actorKind: ActorKinds.OrganizationEmployee,
    actorMode: 'member',
    actorDid: 'did:web:gw.example:tenant-1:employee:opaque:ISCO-08%7C2250',
    profileDid: 'did:web:gw.example:tenant-1:employee:opaque:ISCO-08%7C2250',
    providerDid: 'did:web:gw.example:tenant-1',
    routeContext: { tenantId: 'tenant-1', jurisdiction: 'CA-BC', sector: 'animal-care' },
    allowedSubjectDids: ['did:web:animal.example:subject-1'],
    clientId: 'employee-dcr-client-1',
    clientInstanceId: enrollmentKeys.find((entry) => entry.purpose === 'openid-id-token-signing').kid,
    deviceDid: 'did:key:employee-device-1',
    publicJwks: enrollmentKeys.filter((entry) => entry.purpose !== 'document-at-rest').map((entry) => entry.publicJwk),
    storagePublicJwk: enrollmentKeys.find((entry) => entry.purpose === 'document-at-rest').publicJwk,
    protectedWalletSeed: await protectServerProfileSecret(
      walletSeed, '123456', 'employee-profile-1:wallet-seed', deps.sealer, { cost: 1_024 },
    ),
    failedUnlocks: 0,
    createdAt: '2026-08-26T00:00:00.000Z',
    updatedAt: '2026-08-26T00:00:00.000Z',
  };
  deps.profiles.set(profile.profileId, profile);

  const opened = await manager.openProfessional({
    ownerId: profile.ownerId,
    profileId: profile.profileId,
    idToken: 'fresh-signed-id-token',
    authorizedWalletSeed: walletSeed,
    professionalProof: { role: 'ISCO-08|2250', email: 'professional@example.test' },
    target: {
      providerDid: 'did:web:gw.example:provider-tenant',
      routeContext: { tenantId: 'provider-tenant', jurisdiction: 'CA-BC', sector: 'animal-care' },
    },
    accessCredentials: [EXAMPLE_INTER_TENANT_ACCESS_CONTRACT_CREDENTIAL],
  });
  const token = await opened.requestSmartToken({
    subjectDid: profile.allowedSubjectDids[0],
    purpose: 'emergency-treatment',
    scopes: ['patient/Composition.rs'],
    requestBodyClaims: { expires_in: 900, break_glass: { incident_id: 'incident-1' } },
    tokenCacheKey: 'professional-profile-1:subject-1',
  });

  assert.ok(opened.sdk instanceof ProfessionalSdk);
  assert.ok(opened.digitalTwin instanceof DigitalTwinSdk);
  const cachedChannel = await opened.confidentialStorageAdapter.protect({
    id: 'channel-cache-1', content: { messages: [{ id: 'message-1', text: 'private' }] },
  });
  assert.equal(JSON.stringify(cachedChannel).includes('private'), false);
  assert.deepEqual(
    await opened.confidentialStorageAdapter.unprotect(cachedChannel),
    { id: 'channel-cache-1', content: { messages: [{ id: 'message-1', text: 'private' }] } },
  );
  // The opened professional authors clinical data with the registered employee
  // wallet. Its high-level SDK must therefore use the same encrypted DIDComm
  // transport as the Digital Twin facade; plain transport is never a fallback.
  assert.equal(opened.sdk.client.transportProfile, TransportProfiles.DidcommEncryptedForm);
  assert.equal(typeof opened.sdk.client.secureTransportAdapter?.pack, 'function');
  assert.equal(token.accessToken, 'professional-smart-token');
  assert.equal(calls.length, 2);
  assert.equal(new Headers(calls[0].init.headers).get('AppId'), 'example.professional');
  assert.equal(
    new Headers(calls[0].init.headers).get('content-type'),
    TransportProfiles.DidcommEncryptedForm,
  );
  const requestJwe = new URLSearchParams(String(calls[0].init.body)).get('request');
  assert.ok(requestJwe);
  const requestJws = Buffer.from(await gateway.recipientWallet.decryptCompactJwe(
    requestJwe,
    gateway.recipientContext,
    { key: { ownerScope: 'runtime', purpose: 'comm-encryption' } },
  )).toString();
  const request = JSON.parse(Buffer.from(requestJws.split('.')[1], 'base64url').toString());
  assert.equal(request.body.id_token, 'fresh-signed-id-token');
  assert.match(request.body.client_assertion, /^[^.]+\.[^.]+\.[^.]+$/);
  assert.match(request.body.vp_token, /^[^.]+\.[^.]+\.[^.]+$/);
  assert.equal(request.body.audience, undefined);
  const vpPayload = JSON.parse(Buffer.from(request.body.vp_token.split('.')[1], 'base64url').toString());
  assert.equal(vpPayload.vp.verifiableCredential.length, 2);
  assert.equal(vpPayload.vp.verifiableCredential[0].credentialSubject.hasOccupation, 'ISCO-08|2250');
  assert.deepEqual(vpPayload.vp.verifiableCredential[1], EXAMPLE_INTER_TENANT_ACCESS_CONTRACT_CREDENTIAL);
  assert.equal(request.aud, 'did:web:gw.example:provider-tenant');
  const assertionClaims = JSON.parse(Buffer.from(request.body.client_assertion.split('.')[1], 'base64url').toString());
  assert.equal(assertionClaims.iss, profile.clientId);
  assert.match(assertionClaims.aud, /\/provider-tenant\/cds-CA-BC\/v1\/animal-care\/identity\/openid\/smart\/token$/);
  assert.match(calls[0].url, /\/provider-tenant\/cds-CA-BC\/v1\/animal-care\/identity\/openid\/smart\/token$/);
});

test('server bootstrap builds the signed controller VP from ICA credentials without exposing private keys', async () => {
  const deps = memoryDeps();
  const manager = new ServerProfileSessionManager({
    ...deps, gatewayBaseUrl: 'https://gw.example', resolveRecipientJwk: async () => ({}),
    fetchImpl: async () => { throw new Error('network must not be used'); },
  });
  const walletSeed = Buffer.alloc(32, 8).toString('base64url');
  const walletKeyDerivationId = 'organization-controller:legal-representative:v1';
  const responseBody = {
    data: [{
      vc: [
        { type: ['VerifiableCredential', 'OrganizationCredential'], credentialSubject: { id: 'did:web:clinic.example' } },
        { type: ['VerifiableCredential', 'LegalRepresentativeCredential'], credentialSubject: { id: 'did:web:representative.example' } },
        { type: ['VerifiableCredential', 'ServiceControllerCredential'], credentialSubject: { owner: { sameAs: 'sha256:representative' } } },
      ],
    }],
  };

  const vpToken = await manager.buildOrganizationControllerVpFromIcaProof({
    walletSeed,
    walletKeyDerivationId,
    verificationResponseBody: responseBody,
    tenantId: 'CA-BC-CLINIC-1',
    audience: 'did:web:vet-gw.example',
    controllerSameAs: 'sha256:representative',
  });
  const [encodedHeader, encodedPayload, signature] = vpToken.split('.');
  const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString());
  const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString());
  const keys = await manager.prepareEnrollmentPublicKeys({ walletSeed, walletKeyDerivationId });
  const actorKey = keys.find((entry) => entry.purpose === 'actor-signing');

  assert.equal(header.alg, 'ES384');
  assert.equal(header.kid, actorKey.kid);
  assert.deepEqual(header.jwk, actorKey.publicJwk);
  assert.ok(signature.length > 20);
  assert.equal(payload.iss, actorKey.kid);
  assert.equal(payload.sub, 'CA-BC-CLINIC-1');
  assert.equal(payload.aud, 'did:web:vet-gw.example');
  assert.equal(payload.vp.holder, actorKey.kid);
  assert.equal(payload.vp.verifiableCredential.length, 3);
});

test('server bootstrap submits organization reissue through encrypted DIDComm form transport', async () => {
  const deps = memoryDeps();
  const calls = [];
  const recipientWallet = new NodeManagedWallet();
  const recipientContext = { runtime: { runtimeId: 'organization-recipient', runtimeType: 'backend-service' } };
  await recipientWallet.provisionManagedKeys(recipientContext, {
    ownerScope: 'runtime', purposes: ['comm-encryption'], mode: 'deterministic', seedMaterial: 'organization-recipient-seed',
  });
  const [recipientKey] = await recipientWallet.getPublicJwks(recipientContext, {
    ownerScope: 'runtime', purpose: 'comm-encryption',
  });
  const manager = new ServerProfileSessionManager({
    ...deps,
    gatewayBaseUrl: 'https://gw.example',
    resolveRecipientJwk: async () => recipientKey.publicJwk,
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return calls.length === 1
        ? Response.json({}, { status: 202 })
        : Response.json({ error: 'terminal-test-response' }, { status: 400 });
    },
  });

  const result = await manager.submitLegalOrganizationCredentialReissuanceWithBootstrapWallet({
    walletSeed: Buffer.alloc(32, 7).toString('base64url'),
    walletKeyDerivationId: 'organization-controller:cto@example.org:v1',
    bearerToken: 'firebase-id-token',
    providerDid: 'did:web:gw.example:tenant',
    routeContext: { tenantId: 'tenant', jurisdiction: 'ES', sector: 'health-research' },
    hostContext: { jurisdiction: 'ES', hostNetwork: 'test-network' },
    verificationInput: {
      claims: { 'org.schema.Service.category': 'health-research' },
      controller: { publicKeyJwk: { kty: 'EC', kid: 'controller-key' } },
      verification: { resourceType: 'contract' },
      attachments: [{ id: 'contract', media_type: 'application/pdf', data: { base64: 'cGRm' } }],
    },
  });
  assert.equal(result.poll.status, 400);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].init.headers['Content-Type'], 'application/x-www-form-urlencoded');
  assert.match(String(calls[0].init.body), /^request=/);
  assert.equal(calls[1].init.headers['Content-Type'], 'application/x-www-form-urlencoded');
  assert.match(String(calls[1].init.body), /^request=/);
});

test('profile unlock rejects subjects outside the stored profile and rejects a bad PIN before host KMS', async () => {
  const deps = memoryDeps();
  const now = new Date('2026-07-16T12:00:00.000Z');
  const protectedWalletSeed = await protectServerProfileSecret('seed', '654321', 'profile-1:wallet-seed', deps.sealer, { cost: 1_024 });
  const protectedVpToken = await protectServerProfileSecret('vp', '654321', 'profile-1:vp-token', deps.sealer, { cost: 1_024 });
  deps.profiles.set('profile-1', {
    profileId: 'profile-1', ownerId: 'owner-1', actorKind: ActorKinds.IndividualController,
    actorMode: 'controller', actorDid: 'did:web:actor', profileDid: 'did:web:profile', providerDid: 'did:web:provider',
    routeContext: { tenantId: 'tenant', jurisdiction: 'ES', sector: 'health-care' }, allowedSubjectDids: ['did:web:allowed'],
    clientId: 'client', deviceDid: 'did:key:device', publicJwks: [],
    protectedWalletSeed, protectedVpToken, failedUnlocks: 0,
    createdAt: now.toISOString(), updatedAt: now.toISOString(),
  });
  const manager = new ServerProfileSessionManager({
    ...deps, gatewayBaseUrl: 'https://gw.example',
    resolveRecipientJwk: async () => ({}), maxFailedUnlocks: 1, now: () => now,
  });
  await assert.rejects(manager.unlock({ ownerId: 'owner-1', profileId: 'profile-1', subjectDid: 'did:web:not-allowed', scopes: [], pin: '123456', idToken: 'id' }), /not linked/);
  const hostCallsBeforeBadPin = deps.unsealCalls.length;
  await assert.rejects(manager.unlock({ ownerId: 'owner-1', profileId: 'profile-1', subjectDid: 'did:web:allowed', scopes: [], pin: '123456', idToken: 'id' }), /PIN rejected/);
  assert.equal(deps.unsealCalls.length, hostCallsBeforeBadPin, 'wrong PIN must fail before invoking host KMS');
  assert.ok(deps.profiles.get('profile-1').lockedUntil);
});

test('profile envelope requires the same PIN, host KEK and AAD', async () => {
  const deps = memoryDeps();
  const envelope = await protectServerProfileSecret('private material', '123456', 'profile:a', deps.sealer, { cost: 1_024 });

  await assert.rejects(openServerProfileSecret(envelope, '000000', 'profile:a', deps.sealer), /PIN rejected/);
  await assert.rejects(openServerProfileSecret(envelope, '123456', 'profile:b', deps.sealer));
  assert.equal(await openServerProfileSecret(envelope, '123456', 'profile:a', deps.sealer), 'private material');
});
