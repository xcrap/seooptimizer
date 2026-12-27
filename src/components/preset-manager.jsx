import { useRef, useState } from "react";
import {
  AlertDialog,
  Badge,
  Button,
  ButtonGroup,
  Callout,
  Dialog,
  DialogBody,
  DialogFooter,
  EmptyState,
  FormField,
  Input,
  Item,
  ItemList,
} from "formafui/react";
import { Copy, Download, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { getLengthRangeError } from "../lib/preset";
import PresetFields from "./preset-fields";

const blankPreset = {
  name: "",
  systemPrompt: "",
  titleMin: 50,
  titleMax: 60,
  descMin: 140,
  descMax: 160,
};

function exportPresets(presets) {
  const file = new Blob([JSON.stringify(presets, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "seo-presets.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export default function PresetManager({
  open,
  onOpenChange,
  presets,
  currentPresetId,
  applyPreset,
  savePresetList,
  error,
}) {
  const [editing, setEditing] = useState(null);
  const [focusId, setFocusId] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInput = useRef(null);

  function edit(preset) {
    setMessage("");
    if (preset) setFocusId(preset.id);
    setEditing(preset);
  }

  async function save(nextPresets, activeId = currentPresetId) {
    setMessage("");
    setSaving(true);
    try {
      return await savePresetList(nextPresets, activeId);
    } finally {
      setSaving(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    if (!editing.name.trim()) return setMessage("Enter a preset name.");
    const rangeError = getLengthRangeError(editing);
    if (rangeError) return setMessage(rangeError);

    const updated = editing.id ? editing : { ...editing, id: crypto.randomUUID() };
    const next = editing.id
      ? presets.map((preset) => (preset.id === editing.id ? updated : preset))
      : [...presets, updated];
    if (await save(next)) {
      setFocusId(updated.id);
      edit(null);
    }
  }

  function duplicate(preset) {
    const copy = { ...preset, id: crypto.randomUUID(), name: `Copy of ${preset.name}` };
    setFocusId(copy.id);
    return save([...presets, copy]);
  }

  function requestDelete(preset) {
    setConfirmation({
      title: `Delete “${preset.name}”?`,
      description: "This will permanently remove the preset and its settings.",
      confirmLabel: "Delete preset",
      presets: presets.filter((item) => item.id !== preset.id),
      activeId: currentPresetId,
    });
  }

  async function requestImport(event) {
    const [file] = event.target.files;
    event.target.value = "";
    if (!file) return;
    setMessage("");
    try {
      const imported = JSON.parse(await file.text());
      if (
        !Array.isArray(imported) ||
        imported.some((p) => !p || typeof p !== "object" || Array.isArray(p))
      ) {
        return setMessage("Choose a JSON file containing a list of presets.");
      }
      setConfirmation({
        title: `Import ${imported.length} ${imported.length === 1 ? "preset" : "presets"}?`,
        description: "This will replace all your current presets with those in the file.",
        confirmLabel: "Replace presets",
        presets: imported,
        activeId: imported[0]?.id,
      });
    } catch {
      setMessage("Could not read the file. Check that it contains valid JSON.");
    }
  }

  const notice = (message || error) && (
    <Callout role="alert" tone="danger" size="sm" className="w-full">
      {message || error}
    </Callout>
  );

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (saving) return;
          if (!next) edit(null);
          onOpenChange(next);
        }}
        title={editing ? (editing.id ? "Edit preset" : "New preset") : "Manage presets"}
        description={editing ? undefined : "Select a preset to apply its prompt and length limits."}
        size="lg"
        className="[--fui-dialog-padding:1rem] sm:[--fui-dialog-padding:1.5rem]"
        dismissible={!editing && !saving}
      >
        {editing ? (
          <form onSubmit={submit} onInput={() => setMessage("")} noValidate>
            <DialogBody>
              <fieldset disabled={saving} className="grid min-w-0 gap-4">
                <FormField label="Preset name" required>
                  <Input
                    autoFocus
                    value={editing.name}
                    onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                    placeholder="Product page"
                  />
                </FormField>
                <PresetFields value={editing} onChange={setEditing} />
              </fieldset>
            </DialogBody>
            <DialogFooter>
              {notice}
              <Button variant="secondary" disabled={saving} onClick={() => edit(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Save changes
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <>
            <DialogBody>
              {presets.length ? (
                <ItemList appearance="outline">
                  {presets.map((preset) => (
                    <li key={preset.id}>
                      <Item
                        selected={currentPresetId === preset.id}
                        disabled={saving}
                        onClick={() => applyPreset(preset.id)}
                        parts={{
                          link: {
                            autoFocus: preset.id === focusId,
                            className: "flex flex-wrap items-center gap-x-2 gap-y-1 text-start",
                          },
                        }}
                        description={<span className="line-clamp-2">{preset.systemPrompt}</span>}
                        actions={
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              iconOnly
                              title="Edit preset"
                              aria-label={`Edit ${preset.name}`}
                              disabled={saving}
                              onClick={() => edit(preset)}
                            >
                              <Pencil size={15} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              iconOnly
                              title="Duplicate preset"
                              aria-label={`Duplicate ${preset.name}`}
                              disabled={saving}
                              onClick={() => duplicate(preset)}
                            >
                              <Copy size={15} />
                            </Button>
                            <Button
                              variant="ghost"
                              tone="danger"
                              size="sm"
                              iconOnly
                              title="Delete preset"
                              aria-label={`Delete ${preset.name}`}
                              disabled={saving}
                              onClick={() => requestDelete(preset)}
                            >
                              <Trash2 size={15} />
                            </Button>
                          </>
                        }
                      >
                        <span>{preset.name}</span>
                        {currentPresetId === preset.id && (
                          <Badge size="sm" tone="accent" aria-hidden="true">
                            Active
                          </Badge>
                        )}
                      </Item>
                    </li>
                  ))}
                </ItemList>
              ) : (
                <EmptyState
                  size="sm"
                  title="No presets"
                  description="Add a preset or import a JSON file."
                />
              )}
            </DialogBody>
            <DialogFooter>
              {notice}
              <input
                ref={fileInput}
                id="preset-import"
                hidden
                type="file"
                accept="application/json,.json"
                onChange={requestImport}
              />
              <ButtonGroup
                label="Preset files"
                fullWidth
                className="min-[30rem]:me-auto min-[30rem]:w-fit"
              >
                <Button
                  variant="secondary"
                  disabled={saving}
                  onClick={() => fileInput.current.click()}
                >
                  <Upload size={16} /> Import
                </Button>
                <Button variant="secondary" onClick={() => exportPresets(presets)}>
                  <Download size={16} /> Export
                </Button>
              </ButtonGroup>
              <Button
                autoFocus={focusId === undefined}
                disabled={saving}
                onClick={() => edit(blankPreset)}
              >
                <Plus size={16} /> Add preset
              </Button>
            </DialogFooter>
          </>
        )}
      </Dialog>
      {confirmation && (
        <AlertDialog
          open
          onOpenChange={(next) => {
            if (!next) setConfirmation(null);
          }}
          tone="danger"
          title={confirmation.title}
          description={confirmation.description}
          confirmLabel={confirmation.confirmLabel}
          errorText={error || "Could not save your presets. Try again."}
          onConfirm={async () => {
            const saved = await save(confirmation.presets, confirmation.activeId);
            if (!saved) throw new Error("Preset update failed");
          }}
        />
      )}
    </>
  );
}
