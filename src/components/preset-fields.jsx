import { FormField, NumberInput, Textarea } from "formafui/react";

const ranges = [
  { key: "title", label: "Title" },
  { key: "desc", label: "Description" },
];

export default function PresetFields({ value, onChange }) {
  const update = (key, next) => onChange({ ...value, [key]: next });

  return (
    <div className="grid min-w-0 gap-4">
      <FormField label="System prompt">
        <Textarea
          rows={5}
          value={value.systemPrompt}
          placeholder="Describe how to optimize the title and description"
          onChange={(event) => update("systemPrompt", event.target.value)}
        />
      </FormField>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-4">
        {ranges.map(({ key, label }) => (
          <fieldset key={key} className="min-w-0">
            <legend className="mb-1 text-fui-base font-medium">{label} length</legend>
            <div className="grid grid-cols-2 gap-2">
              {["Min", "Max"].map((limit) => {
                const field = key + limit;
                const name = `${limit === "Min" ? "minimum" : "maximum"} ${label.toLowerCase()} length`;
                return (
                  <FormField
                    key={field}
                    size="sm"
                    label={
                      <>
                        <span className="sr-only">{label} </span>
                        {limit}
                      </>
                    }
                    parts={{ label: { className: "text-fui-muted" } }}
                  >
                    <NumberInput
                      fullWidth
                      layout="split"
                      min={1}
                      inputMode="numeric"
                      incrementLabel={`Increase ${name}`}
                      decrementLabel={`Decrease ${name}`}
                      value={value[field]}
                      onValueChange={(next) => update(field, next ?? "")}
                    />
                  </FormField>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
