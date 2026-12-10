// Copyright 2026 Antifraud Services Inc. under the Apache License, Version 2.0.

import {
  buildCataloguePrimaryDocument,
  projectOceanDatasetEntries,
  type CatalogueEntry,
} from 'gdc-common-utils-ts/convert/ocean-catalogue';
import { GatewayRouteFormats } from 'gdc-common-utils-ts/constants/gateway-response';
import { buildGwCatalogArtifactPath } from 'gdc-common-utils-ts/utils/dataspace-protocol';
import { buildV1Path } from '../runtime-paths.js';
import { ActorCapabilities, ActorKinds } from 'gdc-common-utils-ts/constants/actor-session';
import {
  requireClientMethod,
  submitAndPollWithClient,
  type NodeOrganizationDidBindingInput,
  type NodeLegalOrganizationVerificationTransactionInput,
  type NodeRuntimeClient,
  type PollOptions,
  type SubmitAndPollResult,
  type SubmitPayload,
} from './client-port.js';
import { assertFacadeCapability } from './capability-guard.js';
import type { RouteContext } from '../individual-onboarding.js';
import type { HostRouteContext, HostedTenantLifecycleInput } from '../host-onboarding.js';
import type { EmployeeDeviceActivationResult, EmployeeDeviceActivationRequestInput, EmployeeDeviceRevocationInput } from '../device-activation.js';
import type { SmartTokenExchangeResult, SmartTokenRequestInput } from '../smart-token.js';
import type { OrganizationLicenseOrderConfirmInput } from '../organization-license-order.js';
import type { NodeCapability } from '../session.js';
import type {
  LicenseListRuntimeSearchInput,
  LicenseOfferRuntimeSearchInput,
  LicenseOrderRuntimeSearchInput,
  OrganizationEmployeeCreationInput,
  OrganizationEmployeeLicenseAddInput,
  OrganizationEmployeeLicenseOfferInput,
  OrganizationEmployeeLicenseInvitationInput,
  OrganizationEmployeeLifecycleInput,
  OrganizationEmployeeSearchInput,
} from '../resource-operations.js';
import type {
  OrganizationEmployeeProvisioningInput,
  OrganizationEmployeeProvisioningResult,
} from '../organization-employee-lifecycle.js';
import type { OrganizationEmployeeLifecycleRecord } from 'gdc-common-utils-ts/models/organization-employee-lifecycle';

export const CatalogueKind = Object.freeze({ Dataset: 'dataset', Product: 'product', Service: 'service' } as const);
export type CatalogueKind = (typeof CatalogueKind)[keyof typeof CatalogueKind];

const catalogueResourceTypes = {
  [CatalogueKind.Dataset]: 'Dataset',
  [CatalogueKind.Product]: 'Product',
  [CatalogueKind.Service]: 'Service',
} as const;
type CatalogueReference = Readonly<{ type: (typeof catalogueResourceTypes)[CatalogueKind]; id: string }>;

export type CataloguePublishInput = Readonly<{ operationId: string }> & (
  | Readonly<{
      kind: typeof CatalogueKind.Dataset;
      sources: readonly Parameters<typeof projectOceanDatasetEntries>[0][];
      entries?: never;
    }>
  | Readonly<{ kind: typeof CatalogueKind.Dataset; entries: readonly CatalogueEntry[]; sources?: never }>
  | Readonly<{ kind: Exclude<CatalogueKind, typeof CatalogueKind.Dataset>; entries: readonly CatalogueEntry[] }>
);

export type CatalogueWithdrawInput = Readonly<{ operationId: string; kind: CatalogueKind; id: string }>;
export type CataloguePublicationResult = Readonly<{ ids: readonly string[]; catalogPath: string }>;

/**
 * Organization-controller oriented facade over a `NodeRuntimeClient`.
 *
 * Use this class when the caller already knows it is acting as an organization
 * controller/admin and wants the smallest API surface for that role.
 */
export class OrganizationControllerSdk {
  /**
   * @param client Runtime client implementation used to submit and poll GW flows.
   */
  constructor(
    private readonly client: NodeRuntimeClient,
    private readonly capabilities?: readonly NodeCapability[],
    private readonly catalogueRouteContext?: RouteContext,
  ) {}

  /**
   * Starts the host-side legal-organization verification transaction that GW
   * CORE forwards to ICA `_verify`.
   *
   * This is intentionally distinct from the older host `_activate` step:
   * - `_transaction` carries signed evidence and controller business binding
   * - `_transaction` is complete on its own for the new flow
   * - `_activate` remains only for the legacy ICA `_verify` compatibility path
   */
  public submitLegalOrganizationVerificationTransaction(
    hostCtx: HostRouteContext,
    input: NodeLegalOrganizationVerificationTransactionInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'submitLegalOrganizationVerificationTransaction')(hostCtx, input, pollOptions);
  }

  /**
   * Starts the host-side existing-tenant legal-organization reissue flow that
   * refreshes verification and reissues one controller activation code.
   */
  public submitLegalOrganizationCredentialReissuance(
    hostCtx: HostRouteContext,
    input: NodeLegalOrganizationVerificationTransactionInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    if (this.client.submitLegalOrganizationCredentialReissuance) {
      return requireClientMethod(this.client, 'submitLegalOrganizationCredentialReissuance')(
        hostCtx, input, pollOptions,
      );
    }
    return requireClientMethod(this.client, 'submitLegalOrganizationIssue')(
      hostCtx, input, pollOptions,
    );
  }

  /**
   * @deprecated Use `submitLegalOrganizationCredentialReissuance`.
   * The old name mirrors the transport route rather than the credential
   * reissuance business operation.
   */
  public submitLegalOrganizationIssue(
    hostCtx: HostRouteContext,
    input: NodeLegalOrganizationVerificationTransactionInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    return this.submitLegalOrganizationCredentialReissuance(hostCtx, input, pollOptions);
  }

  /**
   * Binds the current tenant organization DID document to one public alias
   * view.
   *
   * Contract:
   * - the tenant path identifies the organization
   * - `organization.url`, when present, provides the public aliases/domains to
   *   bind
   * - `controller.sameAs` is optional corroborating identity evidence
   */
  public submitOrganizationDidBinding(
    ctx: RouteContext,
    input: NodeOrganizationDidBindingInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'submitOrganizationDidBinding')(ctx, input, pollOptions);
  }

  /**
   * Creates an employee/professional under the current organization tenant.
   */
  public createOrganizationEmployee(
    ctx: RouteContext,
    input: OrganizationEmployeeCreationInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationCreateEmployee, ActorKinds.OrganizationController, 'createOrganizationEmployee');
    return requireClientMethod(this.client, 'createOrganizationEmployee')(ctx, input, pollOptions);
  }

  /** Re-enables one suspended employee while retaining its identity and assigned licence. */
  public reactivateEmployee(
    ctx: RouteContext,
    input: OrganizationEmployeeLifecycleInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationCreateEmployee, ActorKinds.OrganizationController, 'reactivateEmployee');
    return requireClientMethod(this.client, 'reactivateEmployee')(ctx, input, pollOptions);
  }

  /** Creates the employee and issues its reusable multi-installation credential. */
  public provisionOrganizationEmployee(
    ctx: RouteContext,
    input: OrganizationEmployeeProvisioningInput,
  ): Promise<OrganizationEmployeeProvisioningResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationCreateEmployee, ActorKinds.OrganizationController, 'provisionOrganizationEmployee');
    return requireClientMethod(this.client, 'provisionOrganizationEmployee')(ctx, input);
  }

  /** Reserves the employee seat and returns its bounded multi-device activation credential. */
  public issueOrganizationEmployeeLicense(
    ctx: RouteContext,
    input: OrganizationEmployeeLicenseInvitationInput,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'issueOrganizationEmployeeLicense')(ctx, input);
  }

  /**
   * Disables an employee using the current GW CORE lifecycle contract.
   */
  public disableOrganizationEmployee(
    ctx: RouteContext,
    input: OrganizationEmployeeLifecycleInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationDisableEmployee, ActorKinds.OrganizationController, 'disableOrganizationEmployee');
    return requireClientMethod(this.client, 'disableOrganizationEmployee')(ctx, input, pollOptions);
  }

  /**
   * Preferred public alias for employee disable.
   */
  public disableEmployee(
    ctx: RouteContext,
    input: OrganizationEmployeeLifecycleInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationDisableEmployee, ActorKinds.OrganizationController, 'disableEmployee');
    return requireClientMethod(this.client, 'disableEmployee')(ctx, input, pollOptions);
  }

  /**
   * Searches employees/professionals under the current organization tenant.
   */
  public searchOrganizationEmployees(
    ctx: RouteContext,
    input: OrganizationEmployeeSearchInput,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'searchOrganizationEmployees')(ctx, input);
  }

  /** Lists employees with typed license and device lifecycle state. */
  public listOrganizationEmployeeLifecycle(
    ctx: RouteContext,
  ): Promise<OrganizationEmployeeLifecycleRecord[]> {
    return requireClientMethod(this.client, 'listOrganizationEmployeeLifecycle')(ctx);
  }

  /**
   * Searches organization-owned license seats using semantic license filters.
   */
  public searchLicenses(
    ctx: RouteContext,
    input: LicenseListRuntimeSearchInput,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'searchOrganizationLicenses')(ctx, input);
  }

  /**
   * Lists organization-owned license seats with optional filters.
   */
  public listLicenses(
    ctx: RouteContext,
    input: LicenseListRuntimeSearchInput = {},
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'listOrganizationLicenses')(ctx, input);
  }

  /** @deprecated Professional seats use Employee Offer and confirmed Order. */
  public addFreeEmployeeLicenses(
    ctx: RouteContext,
    input: OrganizationEmployeeLicenseAddInput,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'addFreeOrganizationEmployeeLicenses')(ctx, input);
  }

  /** Requests an Offer for additional employee seats before invitations. */
  public requestEmployeeLicenseOffer(
    ctx: RouteContext,
    input: OrganizationEmployeeLicenseOfferInput,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'requestOrganizationEmployeeLicenseOffer')(ctx, input);
  }

  /**
   * Searches commercial license offers known for the current organization.
   */
  public searchLicenseOffers(
    ctx: RouteContext,
    input: LicenseOfferRuntimeSearchInput,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'searchOrganizationLicenseOffers')(ctx, input);
  }

  /**
   * Lists commercial license offers known for the current organization.
   */
  public listLicenseOffers(
    ctx: RouteContext,
    input: LicenseOfferRuntimeSearchInput = {},
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'listOrganizationLicenseOffers')(ctx, input);
  }

  /**
   * Searches commercial license orders/payment records known for the current
   * organization.
   */
  public searchLicenseOrders(
    ctx: RouteContext,
    input: LicenseOrderRuntimeSearchInput,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'searchOrganizationLicenseOrders')(ctx, input);
  }

  /**
   * Lists commercial license orders/payment records known for the current
   * organization.
   */
  public listLicenseOrders(
    ctx: RouteContext,
    input: LicenseOrderRuntimeSearchInput = {},
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'listOrganizationLicenseOrders')(ctx, input);
  }

  /**
   * Confirms an already paid organization-side license order so GW CORE can
   * activate additional tenant seats.
   *
   * The commercial/payment step happens outside GW CORE. This method models
   * the follow-up confirmation that should materialize new seats from the
   * accepted order.
   *
   * Security/routing contract:
   * - the request is routed through the host `Order/_batch` endpoint
   * - the signed `iss` is still the exact controller DID registered by DCR for
   *   `ctx.tenantId`; its `kid`/`skid` keys belong to that tenant, not the host
   * - the configured runtime transport profile applies unchanged, including
   *   DIDComm encryption in protected staging/production runtimes
   */
  public confirmOrganizationLicenseOrder(
    ctx: RouteContext,
    input: OrganizationLicenseOrderConfirmInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'confirmOrganizationLicenseOrder')(ctx, input, pollOptions);
  }

  /**
   * Purges an already inactive employee and frees the associated license seat.
   */
  public purgeOrganizationEmployee(
    ctx: RouteContext,
    input: OrganizationEmployeeLifecycleInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationPurgeEmployee, ActorKinds.OrganizationController, 'purgeOrganizationEmployee');
    return requireClientMethod(this.client, 'purgeOrganizationEmployee')(ctx, input, pollOptions);
  }

  /**
   * Preferred public alias for employee purge.
   */
  public purgeEmployee(
    ctx: RouteContext,
    input: OrganizationEmployeeLifecycleInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationPurgeEmployee, ActorKinds.OrganizationController, 'purgeEmployee');
    return requireClientMethod(this.client, 'purgeEmployee')(ctx, input, pollOptions);
  }

  /**
   * Disables the hosted tenant itself through the host registry once no active
   * employees or individual/member descendants remain.
   */
  public disableTenant(
    hostCtx: HostRouteContext,
    input: HostedTenantLifecycleInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationDisableTenant, ActorKinds.OrganizationController, 'disableTenant');
    return requireClientMethod(this.client, 'disableTenant')(hostCtx, input, pollOptions);
  }

  /** Re-enables the same suspended tenant and immutable legal identifier. */
  public enableTenant(
    hostCtx: HostRouteContext,
    input: HostedTenantLifecycleInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationDisableTenant, ActorKinds.OrganizationController, 'enableTenant');
    return requireClientMethod(this.client, 'enableTenant')(hostCtx, input, pollOptions);
  }

  /**
   * Purges the hosted tenant through the host registry after tenant disable and
   * descendant purges have both completed.
   */
  public purgeTenant(
    hostCtx: HostRouteContext,
    input: HostedTenantLifecycleInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationPurgeTenant, ActorKinds.OrganizationController, 'purgeTenant');
    return requireClientMethod(this.client, 'purgeTenant')(hostCtx, input, pollOptions);
  }

  /** Returns host-confirmed tenant state and descendant counters. */
  public getTenantLifecycleStatus(
    hostCtx: HostRouteContext,
    input: HostedTenantLifecycleInput,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationDisableTenant, ActorKinds.OrganizationController, 'getTenantLifecycleStatus');
    return requireClientMethod(this.client, 'getTenantLifecycleStatus')(hostCtx, input, pollOptions);
  }

  /** Explicitly disables individuals before tenant disable. Employees use their dedicated lifecycle. */
  public disableTenantDescendants(
    hostCtx: HostRouteContext,
    input: HostedTenantLifecycleInput & { descendantKind: 'individuals' },
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationDisableTenant, ActorKinds.OrganizationController, 'disableTenantDescendants');
    return requireClientMethod(this.client, 'disableTenantDescendants')(hostCtx, input, pollOptions);
  }

  /** Explicitly purges individuals before tenant purge. Employees use their dedicated lifecycle. */
  public purgeTenantDescendants(
    hostCtx: HostRouteContext,
    input: HostedTenantLifecycleInput & { descendantKind: 'individuals' },
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationPurgeTenant, ActorKinds.OrganizationController, 'purgeTenantDescendants');
    return requireClientMethod(this.client, 'purgeTenantDescendants')(hostCtx, input, pollOptions);
  }

  /**
   * Activates the employee device from a previously issued activation request.
   */
  public activateEmployeeDeviceWithActivationRequest(input: EmployeeDeviceActivationRequestInput): Promise<EmployeeDeviceActivationResult> {
    return requireClientMethod(this.client, 'activateEmployeeDeviceWithActivationRequest')(input);
  }

  /** Revokes one selected installation while preserving the employee and seat. */
  public revokeEmployeeDevice(
    ctx: RouteContext,
    input: EmployeeDeviceRevocationInput,
  ): Promise<SubmitAndPollResult> {
    return requireClientMethod(this.client, 'revokeEmployeeDevice')(ctx, input);
  }

  /**
   * Requests a SMART token for the current organization-scoped actor.
   *
   * The actor identity should normally be passed as `actorDid`, while route
   * details should come from the client default context unless legacy
   * compatibility requires overriding them on the call.
   */
  public requestSmartToken(input: SmartTokenRequestInput): Promise<SmartTokenExchangeResult> {
    assertFacadeCapability(this.capabilities, ActorCapabilities.OrganizationRequestSmartToken, ActorKinds.OrganizationController, 'requestSmartToken');
    return requireClientMethod(this.client, 'requestSmartToken')(input);
  }

  /** Publishes or updates public entries in the opened controller's tenant catalogue. */
  public async publishCatalogue(
    input: CataloguePublishInput,
    pollOptions?: PollOptions,
  ): Promise<CataloguePublicationResult> {
    const resourceType = catalogueResourceTypes[input.kind];
    const entries = input.kind === CatalogueKind.Dataset && input.sources !== undefined
      ? input.sources.flatMap(projectOceanDatasetEntries)
      : input.entries ?? [];
    if (input.kind !== CatalogueKind.Dataset && entries.some(entry => entry.type !== resourceType)) {
      throw new TypeError(`Every entry must have type ${resourceType}.`);
    }
    if (input.kind === CatalogueKind.Dataset && entries.length > 100) {
      throw new RangeError('Publish at most 100 dataset and data service entries per request.');
    }
    const document = buildCataloguePrimaryDocument(entries);
    const ids = entries.filter(entry => entry.type === resourceType).map(entry => entry.id);
    if (ids.length === 0) throw new TypeError(`At least one ${resourceType} entry is required.`);
    return this.changeCatalogue(input, '_upsert', document, ids, pollOptions);
  }

  /** Withdraws one entry from discovery using its original identifier. */
  public async withdrawCatalogue(
    input: CatalogueWithdrawInput,
    pollOptions?: PollOptions,
  ): Promise<CataloguePublicationResult> {
    if (!input.id || input.id !== input.id.trim()) {
      throw new TypeError('A catalogue entry ID without surrounding whitespace is required.');
    }
    const reference: CatalogueReference = { type: catalogueResourceTypes[input.kind], id: input.id };
    return this.changeCatalogue(input, '_unpublish', { data: [reference] }, [input.id], pollOptions);
  }

  private async changeCatalogue(
    input: Readonly<{ kind: CatalogueKind; operationId: string }>,
    action: '_upsert' | '_unpublish',
    body: object,
    ids: readonly string[],
    pollOptions?: PollOptions,
  ): Promise<CataloguePublicationResult> {
    const ctx = this.catalogueRouteContext;
    if (!ctx) {
      throw new Error('Open the registered organization controller profile before changing its catalogue.');
    }
    const thid = input.operationId.trim();
    if (!thid) throw new TypeError('A catalogue operation ID is required.');
    const format = input.kind === CatalogueKind.Dataset ? 'org.w3.dcat' : GatewayRouteFormats.SchemaOrg;
    const path = buildV1Path(ctx, 'organization', format, 'Catalog', action);
    const { poll } = await this.submitAndPoll(path, `${path}-response`, {
      thid,
      type: 'application/didcomm-plain+json',
      body,
    }, pollOptions);
    const receipt = poll.body as { type?: string; thid?: string; body?: { total?: number } } | null | undefined;
    if (poll.status !== 200 || receipt?.type !== `${format}.catalog-publication`
      || receipt.thid !== thid || receipt.body?.total !== ids.length) {
      throw new Error(`The gateway did not confirm catalogue operation ${thid} (HTTP ${poll.status}).`);
    }
    return { ids, catalogPath: buildGwCatalogArtifactPath({ ...ctx, version: 'v1' }) };
  }

  /**
   * Low-level escape hatch for direct submit/poll flows.
   */
  public submitAndPoll(
    submitPath: string,
    pollPath: string,
    payload: SubmitPayload,
    pollOptions?: PollOptions,
  ): Promise<SubmitAndPollResult> {
    return submitAndPollWithClient(this.client, submitPath, pollPath, payload, pollOptions);
  }
}
