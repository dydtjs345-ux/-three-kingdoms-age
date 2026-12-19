// waitForFunction polls a synchronous predicate. An async predicate's Promise
// is already truthy, so import the live manager first and pass its JS handle.
export async function waitForAssets(
  page,
  { ready = [], failuresAtLeast = 0 } = {},
) {
  const manager = await page.evaluateHandle(async () => {
    const { assets } = await import("./src/resources.js?v=0.6.0");
    return assets;
  });
  try {
    await page.waitForFunction(
      ({ manager, ready, failuresAtLeast }) => {
        const stats = manager.stats();
        return (
          ready.every((id) => manager.ready(id)) &&
          !stats.loading &&
          !stats.queued &&
          Object.keys(stats.failures).length >= failuresAtLeast
        );
      },
      { manager, ready, failuresAtLeast },
    );
    return await page.evaluate((manager) => manager.stats(), manager);
  } finally {
    await manager.dispose();
  }
}
