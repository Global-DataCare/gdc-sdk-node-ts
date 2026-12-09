# Publish to an organization's catalogue from a BFF

Use the tenant's registered controller profile and a gateway that supports the
tenant catalogue operations. Gateway Core 1.26.12 provides the product,
service and external dataset operations. The BFF republishes approved public
metadata so data-space participants can discover the organization's assets.

## Publish or update a dataset from Pontus-X

Reuse your BFF's `ServerProfileSessionManager` and the controller profile it
already opens. See [organization controller setup](101-SDK_END_TO_END.md).

```ts
const { sdk } = await profileSessions.openOrganizationController(controllerSession)

const { ids, catalogPath } = await sdk.publishCatalogue({
  kind: 'dataset',
  sources: [{ ddo, landingPage }],
  operationId,
})
```

- `controllerSession` is the account's existing controller profile opening input.
  The manager reuses the registered identity and keys.
- `ddo` is the resolved Ocean asset description from your marketplace, typically
  the DDO returned when the asset was published. `landingPage` is the optional
  public asset page. Provide one source per dataset.
- `operationId` is the BFF's persisted identifier for this change. Reuse it on
  retries of the same change. Use a fresh identifier for a new update or withdrawal.

The SDK projects the public metadata and access service links, signs and
encrypts the message, waits for the gateway receipt, and returns the published
IDs. Submit the same dataset ID with its current metadata and service links to
update it. Each request can hold up to 100 dataset and service entries combined.
Datasets omitted from a request stay published.

## Publish products and services

Use the same controller. Keep product and service batches separate. These are
Schema.org catalogue entries with stable IDs. Include the name, description,
category and commercial terms when applicable.

```ts
await sdk.publishCatalogue({
  kind: 'product',
  entries: [reviewedProduct],
  operationId: productOperationId,
})

await sdk.publishCatalogue({
  kind: 'service',
  entries: [reviewedService],
  operationId: serviceOperationId,
})
```

Supply each reviewed entry in the form
`{ type: 'Product' | 'Service', id, attributes }`. Use Schema.org `offers`
inside `attributes` for commercial terms.

## Verify and withdraw

Open `new URL(catalogPath, gatewayBaseUrl)` to check the tenant's public
catalogue. Look for the dataset ID in `dcat:dataset` and the related access
services in `dcat:service`. For products and services, follow the catalogue's
link to the published listings.

```ts
await sdk.withdrawCatalogue({
  kind: 'dataset',
  id: datasetId,
  operationId: withdrawalOperationId,
})
```

Use `kind: 'product'` or `kind: 'service'` with the original listing ID for
those records. Withdrawal removes the entry from discovery and preserves its
stored publication history. Verify that the entry no longer appears in the
tenant catalogue.
