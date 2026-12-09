// Flow contract: reuse shared test fixtures and canonical types; do not introduce duplicated literals.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { EXAMPLE_TENANT_ROUTE_CONTEXT } from 'gdc-common-utils-ts';
import { OrganizationControllerSdk } from '../dist/index.js';
import { buildV1Path } from '../dist/runtime-paths.js';

const { v4, product, service } = JSON.parse(readFileSync(new URL('./fixtures/ocean-catalogue.json', import.meta.url), 'utf8'));

function setup(receiptChanges = {}) {
  const calls = [];
  const sdk = new OrganizationControllerSdk({
    async submitAndPoll(path, responsePath, payload) {
      calls.push({ path, responsePath, payload });
      const format = path.includes('/org.w3.dcat/') ? 'org.w3.dcat' : 'org.schema';
      return { submit: { status: 202 }, poll: { status: 200, body: {
        type: format + '.catalog-publication', thid: payload.thid, body: { total: 1 }, ...receiptChanges,
      } } };
    },
  }, undefined, EXAMPLE_TENANT_ROUTE_CONTEXT);
  return { sdk, calls };
}

test('publishes public Ocean metadata and withdraws it by dataset ID in the same tenant', async () => {
  const { sdk, calls } = setup();
  const operationId = randomUUID();
  const result = await sdk.publishCatalogue({ kind: 'dataset', operationId, sources: [{ ddo: v4 }] });
  assert.deepEqual(result.ids, [v4.id]);
  assert.match(result.catalogPath, /\/dsp\/catalog\/dcat\.json$/u);
  const expectedPath = buildV1Path(EXAMPLE_TENANT_ROUTE_CONTEXT, 'organization', 'org.w3.dcat', 'Catalog', '_upsert');
  assert.equal(calls[0].path, expectedPath);
  assert.equal(calls[0].responsePath, expectedPath + '-response');
  assert.equal(calls[0].payload.thid, operationId);
  assert.deepEqual(calls[0].payload.body.data.map(({ type }) => type), ['Dataset', 'DataService', 'DataService']);
  assert.ok(!JSON.stringify(calls[0].payload.body).includes(v4.services[0].files));
  await sdk.withdrawCatalogue({ kind: 'dataset', operationId: randomUUID(), id: result.ids[0] });
  assert.deepEqual(calls[1].payload.body.data, [{ type: 'Dataset', id: v4.id }]);
  assert.equal(calls[1].path, expectedPath.replace('_upsert', '_unpublish'));
});

test('uses one public method for products and services and preserves their types when withdrawing', async () => {
  const { sdk, calls } = setup();
  for (const [kind, entry] of [['product', product], ['service', service]]) {
    assert.deepEqual((await sdk.publishCatalogue({ kind, operationId: randomUUID(), entries: [entry] })).ids, [entry.id]);
    await sdk.withdrawCatalogue({ kind, operationId: randomUUID(), id: entry.id });
  }
  assert.ok(calls.every(({ path }) => path.includes('/org.schema/Catalog/')));
  assert.deepEqual(calls.map(({ payload }) => payload.body.data), [[product], [{ type: product.type, id: product.id }], [service], [{ type: service.type, id: service.id }]]);
});

test('rejects a mismatched receipt and does not send mixed commercial records', async () => {
  const { sdk, calls } = setup({ thid: randomUUID() });
  await assert.rejects(sdk.publishCatalogue({ kind: 'product', operationId: randomUUID(), entries: [product, service] }), /Product/u);
  assert.equal(calls.length, 0);
  await assert.rejects(sdk.publishCatalogue({ kind: 'product', operationId: randomUUID(), entries: [product] }), /did not confirm/u);
});
