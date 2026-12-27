export async function requestJson(path, method = "GET", data) {
  const response = await fetch(path, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(data),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || `Request failed with status ${response.status}`);
  }
  return result;
}

export async function loadWorkspace() {
  const browserStorage = readBrowserStorageSnapshot();
  if (browserStorage.hasData) {
    const migrated = await requestJson("/api/presets/migrate-browser-storage", "POST", {
      presets: browserStorage.presets,
      draft: browserStorage.draft,
    });
    clearBrowserStorageSnapshot();
    return migrated;
  }

  const [{ presets }, draft] = await Promise.all([
    requestJson("/api/presets"),
    requestJson("/api/draft"),
  ]);
  return { presets, draft };
}

function readBrowserStorageSnapshot() {
  const snapshot = {
    presets: undefined,
    draft: undefined,
    hasData: false,
  };

  try {
    const rawPresets = window.localStorage.getItem("seo_presets");
    if (rawPresets) {
      const parsedPresets = JSON.parse(rawPresets);
      if (Array.isArray(parsedPresets)) {
        snapshot.presets = parsedPresets;
        snapshot.hasData = true;
      }
    }

    const storedTitle = window.localStorage.getItem("draft_title");
    const storedDescription = window.localStorage.getItem("draft_description");
    if (storedTitle !== null || storedDescription !== null) {
      snapshot.draft = {
        title: storedTitle || "",
        description: storedDescription || "",
      };
      snapshot.hasData = true;
    }
  } catch (error) {
    console.error("Failed to read browser storage for migration", error);
  }

  return snapshot;
}

function clearBrowserStorageSnapshot() {
  try {
    window.localStorage.removeItem("seo_presets");
    window.localStorage.removeItem("draft_title");
    window.localStorage.removeItem("draft_description");
  } catch (error) {
    console.error("Failed to clear migrated browser storage", error);
  }
}
