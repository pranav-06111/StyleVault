import { Input } from '../../components/ui/Input.jsx';
import { MAX_TAGS, normalizeTagsInput } from './clothingValidation.js';

export function ClothingTagsInput({
  value = '',
  error = '',
  disabled = false,
  onChange,
}) {
  const { tags } = normalizeTagsInput(value);

  function handleRemoveTag(tagToRemove) {
    const remaining = tags.filter((tag) => tag !== tagToRemove);
    onChange(remaining.join(', '));
  }

  return (
    <div className="flex flex-col gap-gutter-xs">
      <div className="flex items-center justify-between">
        <label
          htmlFor="clothing-tags"
          className="font-label text-label-sm uppercase tracking-widest text-primary-text"
        >
          TAGS
        </label>
        <span className="font-mono text-mono-sm uppercase text-secondary-text tabular-nums">
          {tags.length} / {MAX_TAGS}
        </span>
      </div>

      <Input
        id="clothing-tags"
        disabled={disabled}
        value={value}
        error={error}
        placeholder="SEPARATE WITH COMMAS"
        className="font-mono text-label-sm uppercase"
        onChange={(event) => onChange(event.target.value)}
      />

      {tags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs" aria-label="Normalized tags">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-gutter-xs border border-border-subtle bg-white px-gutter-sm py-gutter-xs font-mono text-mono-sm uppercase text-primary-text"
            >
              <span>{tag}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={`Remove tag ${tag}`}
                onClick={() => handleRemoveTag(tag)}
                className="text-secondary-text hover:text-primary-text leading-none disabled:opacity-50"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
