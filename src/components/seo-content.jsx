import { useEffect, useRef } from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Heading,
  Skeleton,
  Textarea,
} from "formafui/react";
import { ArrowDown, ArrowUp, Check, Copy, Sparkles, X } from "lucide-react";
import searchArt from "../assets/search.svg";

// These are suggested output lengths. Long source text must still be editable and submittable.
function LengthBadge({ id, count, min, max }) {
  const hasRange = Number.isInteger(min) && min > 0 && max >= min;
  const showStatus = count > 0 && hasRange;
  const valid = count >= min && count <= max;
  const Sign = valid ? Check : count < min ? ArrowDown : ArrowUp;
  const target = hasRange ? `Target length is ${min} to ${max} characters.` : "";
  return (
    <Badge
      id={id}
      title={target}
      tone={showStatus ? (valid ? "success" : "danger") : undefined}
      className="font-fui-numeric"
    >
      {showStatus && <Sign aria-hidden="true" size={13} />}
      {count}
      {hasRange && (
        <span aria-hidden="true" className="opacity-80">
          / {max}
        </span>
      )}
      <span className="sr-only"> characters. {target}</span>
    </Badge>
  );
}

export function ContentField({ id, label, rows, value, min, max, placeholder, onChange }) {
  const countId = `${id}-count`;
  return (
    <Field>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id}>{label}</label>
        <LengthBadge id={countId} count={value.length} min={min} max={max} />
      </div>
      <Textarea
        id={id}
        value={value}
        aria-describedby={countId}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="px-4 py-3.5 leading-relaxed"
      />
    </Field>
  );
}

function Suggestion({ id, label, text, min, max, title = false }) {
  return (
    <Card className="suggestion" fullWidth>
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        <Heading level={3} size="sm" tone="muted" className="me-auto text-fui-base">
          {label}
        </Heading>
        <LengthBadge id={`${id}-count`} count={text.length} min={min} max={max} />
        <Button
          copy={text}
          copyFrom={id}
          aria-label={`Copy ${label.toLowerCase()}`}
          variant="ghost"
          size="sm"
          iconOnly
          title="Copy to clipboard"
        >
          <Copy size={16} />
        </Button>
      </div>
      <p
        id={id}
        className={
          title
            ? "wrap-anywhere text-fui-xl font-medium tracking-tight leading-snug"
            : "wrap-anywhere text-[0.975rem] leading-relaxed"
        }
      >
        {text}
      </p>
    </Card>
  );
}

export function Results({ result, loading, settings, onClear }) {
  const panel = useRef(null);
  useEffect(() => {
    // On a phone the two panels stack. The final cards can be taller than the placeholders.
    if (loading || result) panel.current.scrollIntoView({ block: "start" });
  }, [loading, result]);

  return (
    <section
      ref={panel}
      aria-labelledby="results-heading"
      className="pane-inner results flex min-h-full flex-col gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading id="results-heading" className="pane-heading">
          <Sparkles /> Optimized results
        </Heading>
        {result && (
          <Button variant="ghost" size="sm" aria-label="Clear results" onClick={onClear}>
            <X size={16} /> <span className="clear-label">Clear results</span>
          </Button>
        )}
      </div>
      <div role="status" className="sr-only">
        {loading ? "Optimizing content" : result ? "Optimization complete" : ""}
      </div>
      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3, 4].map((number) => (
            <Card key={number} className="suggestion">
              <Skeleton shape="line" className="mb-5 w-28" />
              <Skeleton lines={number === 1 ? 1 : 2} />
            </Card>
          ))}
        </div>
      ) : result ? (
        <div className="grid gap-4">
          {result.title && (
            <Suggestion
              id="optimized-title"
              title
              label="Title tag"
              text={result.title}
              min={settings.titleMin}
              max={settings.titleMax}
            />
          )}
          {result.descriptions.map((text, index) => (
            <Suggestion
              key={index}
              id={`description-${index}`}
              label={`Description ${index + 1}`}
              text={text}
              min={settings.descMin}
              max={settings.descMax}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          className="my-auto"
          size="lg"
          illustration={<img src={searchArt} width="312" height="202" alt="" />}
          title="Ready to optimize"
          description="Add a page title or meta description to generate an optimized title and three description options."
        />
      )}
    </section>
  );
}
