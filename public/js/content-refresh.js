(() => {
  const versionElement = document.querySelector('meta[name="content-version"]');
  const currentVersion = versionElement && versionElement.content;
  if (!currentVersion) return;

  let requestPending = false;
  let reloadStarted = false;

  const checkForContentChanges = async () => {
    if (requestPending || reloadStarted || document.visibilityState !== 'visible') return;
    requestPending = true;

    try {
      const response = await fetch('/api/content-version', {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) return;

      const data = await response.json();
      if (data.version && data.version !== currentVersion) {
        reloadStarted = true;
        window.location.reload();
      }
    } catch (err) {
      // A temporary check failure should not interrupt the visitor.
    } finally {
      requestPending = false;
    }
  };

  setInterval(checkForContentChanges, 30 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForContentChanges();
  });
})();