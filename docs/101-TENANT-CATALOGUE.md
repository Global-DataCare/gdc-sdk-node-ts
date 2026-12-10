# Publish to an organization's catalogue from a BFF

Use the tenant's registered controller profile and a gateway that supports the
tenant catalogue operations. Gateway Core 1.26.12 provides the product,
service and external dataset operations. The BFF republishes approved public
metadata so data-space participants can discover the organization's assets.

## Publish or update a dataset from Pontus-X

Reuse your BFF's `ServerProfileSessionManager` and the controller profile it
already opens. See [organization controller setup](101-SDK_END_TO_END.md)
and [request and token identities](101-SDK_END_TO_END.md#request-and-token-identities).

```ts
import { CatalogueKind } from 'gdc-sdk-node-ts'

const { sdk } = await profileSessions.openOrganizationController(controllerSession)

const { ids, catalogPath } = await sdk.publishCatalogue({
  kind: CatalogueKind.Dataset,
  sources: [{ ddo }],
  operationId,
})
```

- `controllerSession` is the account's existing controller profile opening input.
  The manager reuses the registered identity and keys.
- `ddo` is the resolved Ocean asset description from your marketplace, typically
  the DDO returned when the asset was published. Provide one source per
  dataset. If the marketplace has a public page for the dataset, you can also
  pass its URL as `landingPage` alongside `ddo`. The catalogue then links
  to that page.
- `operationId` is the BFF's persisted identifier for this change. Reuse it on
  retries of the same change. Use a fresh identifier for a new update or withdrawal.

The SDK projects the public metadata and access service links, signs and
encrypts the message, waits for the gateway receipt, and returns the published
IDs. To update a dataset, use the same ID and send its complete current
metadata and service list. Use a new operation ID. The update replaces that
dataset's published service list. Add the new services to the list and omit
the services you wish to withdraw. Each request can hold up to 100 dataset and service entries combined.
Datasets omitted from a request stay published.

If your BFF has already converted the DDO, pass the `Dataset` and all its
current `DataService` entries in the same request:

```ts
await sdk.publishCatalogue({
  kind: CatalogueKind.Dataset,
  entries: [dataset, ...currentDataServices],
  operationId: updateOperationId,
})
```

The links in `DataService.relationships.servesDataset` must point to a
`Dataset` included in the request. Pass either `sources` or `entries`.

## Publish products and services

Use the same controller. Keep product and service batches separate. These are
Schema.org catalogue entries with stable IDs. Include the name, description,
category and commercial terms when applicable.

```ts
await sdk.publishCatalogue({
  kind: CatalogueKind.Product,
  entries: [reviewedProduct],
  operationId: productOperationId,
})

await sdk.publishCatalogue({
  kind: CatalogueKind.Service,
  entries: [reviewedService],
  operationId: serviceOperationId,
})
```

Supply each reviewed entry in the form
`{ type: 'Product' | 'Service', id, attributes }`. Use Schema.org `offers`
inside `attributes` for commercial terms. Publish the revised record with its
original ID and a new operation ID to update a product or service.

## Verify and withdraw

Open `new URL(catalogPath, gatewayBaseUrl)` to check the tenant's public
catalogue. Look for the dataset ID in `dcat:dataset` and the related access
services in `dcat:service`. For products and services, follow the catalogue's
link to the published listings.

```ts
await sdk.withdrawCatalogue({
  kind: CatalogueKind.Dataset,
  id: datasetId,
  operationId: withdrawalOperationId,
})
```

A dataset withdrawal removes the dataset and all its associated
`DataService` entries from discovery in the same operation. To withdraw a
single access service while keeping the dataset public, update the dataset
with the remaining service list.

Products and services are withdrawn by the original listing ID:

```ts
await sdk.withdrawCatalogue({
  kind: CatalogueKind.Product,
  id: productId,
  operationId: productWithdrawalOperationId,
})

await sdk.withdrawCatalogue({
  kind: CatalogueKind.Service,
  id: serviceId,
  operationId: serviceWithdrawalOperationId,
})
```

Withdrawal preserves the stored publication history. Verify that the
withdrawn entries no longer appear in the tenant catalogue.
