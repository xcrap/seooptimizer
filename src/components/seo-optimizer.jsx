import { useEffect, useRef, useState } from "react";
import {
  Accordion,
  AlertDialog,
  Badge,
  Brand,
  Button,
  Callout,
  Heading,
  Kbd,
  Resizable,
  SelectMenu,
  Separator,
} from "formafui/react";
import { Cpu, FileText, Save, Settings2, SlidersHorizontal, WandSparkles } from "lucide-react";
import defaultPresets from "../presets.json";
import { getLengthRangeError, sameSettings } from "../lib/preset";
import { loadWorkspace, requestJson } from "../lib/workspace";
import PresetFields from "./preset-fields";
import PresetManager from "./preset-manager";
import { ContentField, Results } from "./seo-content";

const initialSettings = { ...defaultPresets[0], id: "" };
const modifier = /Mac|iPhone|iPad/.test(navigator.platform) ? "command" : "control";

export default function SeoOptimizer() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const draftTouched = useRef(false);
  const [service, setService] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [presets, setPresets] = useState([]);
  const [settings, setSettings] = useState(initialSettings);
  const [manage, setManage] = useState(false);
  const [pendingPreset, setPendingPreset] = useState(null);
  const [presetError, setPresetError] = useState("");
  const active = presets.find((preset) => preset.id === settings.id);
  const dirty = active && !sameSettings(active, settings);
  const rangeError = getLengthRangeError(settings);
  const canOptimize = !rangeError && Boolean(title.trim() || description.trim());

  useEffect(() => {
    let cancelled = false;
    loadWorkspace()
      .then(({ presets, draft }) => {
        if (cancelled) return;
        const stored = Array.isArray(presets) ? presets : defaultPresets;
        setPresets(stored);
        setSettings(
          stored.find((preset) => preset.id === draft?.currentPresetId) ||
            stored.find((preset) => preset.id === defaultPresets[0].id) ||
            stored[0] ||
            initialSettings,
        );
        if (!draftTouched.current) {
          setTitle(draft?.title || "");
          setDescription(draft?.description || "");
        }
        setDraftLoaded(true);
      })
      .catch((error) => {
        if (cancelled) return;
        setPresets(defaultPresets);
        setSettings(defaultPresets[0]);
        setError(error.message || "Could not load the saved workspace.");
      });

    requestJson("/api/status")
      .then((status) => {
        if (!cancelled) setService(status);
      })
      .catch(() => {
        if (!cancelled) setService({ providerLabel: "Local AI", ready: false });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!draftLoaded || !draftTouched.current) return;
    const timeout = window.setTimeout(() => {
      requestJson("/api/draft", "PUT", { title, description }).catch((error) =>
        setError(error.message || "Could not save your draft."),
      );
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [title, description, draftLoaded]);

  async function persistSelection(currentPresetId) {
    try {
      await requestJson("/api/current-preset", "PUT", { currentPresetId });
    } catch (error) {
      setPresetError(error.message || "Could not save the selected preset.");
    }
  }

  function selectPreset(preset) {
    setPresetError("");
    setSettings(preset);
    void persistSelection(preset.id);
  }

  function applyPreset(id) {
    const preset = presets.find((item) => item.id === id);
    if (!preset || active?.id === id) return;
    if (dirty) setPendingPreset(preset);
    else selectPreset(preset);
  }

  async function savePresetList(nextPresets, preferredId = settings.id) {
    setPresetError("");
    try {
      const { presets: saved } = await requestJson("/api/presets", "PUT", { presets: nextPresets });
      const selected =
        saved.find((preset) => preset.id === preferredId) || saved[0] || initialSettings;
      setPresets(saved);
      // Editing a different preset should leave any unsaved advanced settings intact.
      if (!active || !sameSettings(active, selected)) setSettings(selected);
      await persistSelection(selected.id);
      return saved;
    } catch (error) {
      setPresetError(error.message || "Could not save presets.");
      return null;
    }
  }

  async function optimize() {
    if (!canOptimize || loading) return;
    setError("");
    setResult(null);
    setLoading(true);
    const { systemPrompt, titleMin, titleMax, descMin, descMax } = settings;
    try {
      const response = await requestJson("/api/optimize", "POST", {
        title,
        description,
        systemPrompt,
        titleMin,
        titleMax,
        descMin,
        descMax,
      });
      const descriptions = Array.isArray(response.description_variants)
        ? response.description_variants
        : response.description
          ? [response.description]
          : [];
      if (!response.title && !descriptions.length)
        throw new Error("No suggestions returned. Try again.");
      setResult({ title: response.title, descriptions });
      setService((previous) => ({
        providerLabel: response.providerLabel || previous?.providerLabel,
        model: response.model || previous?.model,
        reasoningEffort: response.reasoningEffort || previous?.reasoningEffort,
        ready: true,
      }));
    } catch (error) {
      setError(error.message || "Optimization failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const editor = (
    <section
      aria-labelledby="content-heading"
      className="editor flex min-h-full flex-col bg-fui-surface"
      onKeyDown={(event) => {
        if (
          event.key === "Enter" &&
          (event.metaKey || event.ctrlKey) &&
          !event.nativeEvent.isComposing
        ) {
          event.preventDefault();
          void optimize();
        }
      }}
    >
      <div className="pane-inner flex flex-1 flex-col gap-6">
        <Heading id="content-heading" className="pane-heading">
          <FileText /> Page content
        </Heading>
        <ContentField
          id="input-title"
          label="Page title"
          rows={3}
          placeholder="Enter your current page title"
          value={title}
          min={settings.titleMin}
          max={settings.titleMax}
          onChange={(value) => {
            draftTouched.current = true;
            setTitle(value);
          }}
        />
        <ContentField
          id="input-description"
          label="Meta description"
          rows={6}
          placeholder="Enter your current meta description"
          value={description}
          min={settings.descMin}
          max={settings.descMax}
          onChange={(value) => {
            draftTouched.current = true;
            setDescription(value);
          }}
        />
        <Accordion
          className="border-y border-fui-border"
          parts={{ summary: { className: "min-h-13" }, content: { className: "px-0.5 pt-1" } }}
          items={[
            {
              value: "settings",
              title: "Advanced settings",
              icon: <SlidersHorizontal size={17} />,
              content: (
                <div className="grid gap-4">
                  <PresetFields value={settings} onChange={setSettings} />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={dirty ? "text-fui-warning" : "text-fui-muted"} role="status">
                      {dirty ? "Unsaved changes" : active ? "Preset saved" : "No active preset"}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!dirty || Boolean(rangeError)}
                      onClick={() =>
                        savePresetList(
                          presets.map((preset) =>
                            preset.id === settings.id ? { ...settings, name: preset.name } : preset,
                          ),
                        )
                      }
                    >
                      <Save size={15} /> Save preset
                    </Button>
                  </div>
                </div>
              ),
            },
          ]}
        />
        {rangeError && (
          <Callout role="alert" tone="danger" size="sm">
            {rangeError}
          </Callout>
        )}
        {(presetError || error) && !manage && (
          <Callout
            role="alert"
            tone="danger"
            size="sm"
            dismissible
            onDismiss={() => (presetError ? setPresetError("") : setError(""))}
            key={presetError || error}
          >
            {presetError || error}
          </Callout>
        )}
        <Button
          id="btn-optimize"
          size="lg"
          fullWidth
          disabled={!canOptimize}
          loading={loading}
          onClick={optimize}
          aria-keyshortcuts="Meta+Enter Control+Enter"
        >
          <WandSparkles size={18} /> {loading ? "Optimizing…" : "Optimize content"}
          <Kbd size="sm" keys={[modifier, "enter"]} aria-hidden="true" />
        </Button>
      </div>
      <div className="model-info flex flex-wrap items-center gap-x-2.5 gap-y-1 text-fui-sm text-fui-muted">
        <Cpu size={16} aria-hidden="true" />
        <span className="text-fui-text">{service?.providerLabel || "Checking AI service…"}</span>
        {service?.model && <span className="wrap-anywhere">{service.model}</span>}
        {service?.reasoningEffort && <Badge>{service.reasoningEffort}</Badge>}
        {service?.ready === false && (
          <Badge tone="danger" dot>
            Unavailable
          </Badge>
        )}
      </div>
    </section>
  );

  return (
    <div className="flex flex-col sm:h-dvh">
      <header className="app-header flex flex-wrap items-center gap-3 border-b border-fui-border bg-fui-surface">
        <h1 className="me-auto">
          <Brand
            href="/"
            size="lg"
            mark={<img src="/mark.svg" alt="" width="36" height="36" />}
            onClick={(event) => {
              event.preventDefault();
              setResult(null);
            }}
          >
            SEO Optimizer
          </Brand>
        </h1>
        <div className="order-last flex w-full min-w-0 items-center gap-3 md:order-none md:w-auto">
          <span className="text-fui-muted">Active preset</span>
          <SelectMenu
            aria-label="Active preset"
            className="min-w-0 flex-1 md:w-50"
            options={presets.map((preset) => ({ value: preset.id, label: preset.name }))}
            value={settings.id}
            onValueChange={applyPreset}
            disabled={!presets.length}
            placeholder={draftLoaded ? "No presets" : "Loading…"}
          />
        </div>
        <Separator orientation="vertical" className="mx-1 hidden h-6 md:block" />
        <Button
          variant="secondary"
          aria-label="Manage presets"
          onClick={() => {
            setPresetError("");
            setManage(true);
          }}
        >
          <Settings2 size={16} /> <span className="max-[24rem]:sr-only">Manage presets</span>
        </Button>
      </header>
      <main className="min-h-0 flex-1">
        <Resizable
          id="optimizer"
          panels={[
            {
              value: "input",
              label: "Page content",
              defaultSize: 38,
              min: 30,
              max: 58,
              content: editor,
            },
            {
              value: "results",
              label: "Optimized results",
              content: (
                <Results
                  result={result}
                  loading={loading}
                  settings={settings}
                  onClear={() => setResult(null)}
                />
              ),
            },
          ]}
        />
      </main>
      <PresetManager
        open={manage}
        onOpenChange={setManage}
        presets={presets}
        currentPresetId={settings.id}
        applyPreset={applyPreset}
        savePresetList={savePresetList}
        error={presetError}
      />
      <AlertDialog
        open={Boolean(pendingPreset)}
        onOpenChange={(open) => {
          if (!open) setPendingPreset(null);
        }}
        title="Discard unsaved changes?"
        description={`Switching to “${pendingPreset?.name}” will discard your changes to the current preset.`}
        confirmLabel="Discard changes"
        tone="danger"
        onConfirm={() => selectPreset(pendingPreset)}
      />
    </div>
  );
}
