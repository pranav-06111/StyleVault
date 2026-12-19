import { Input } from '../../components/ui/Input.jsx';
import { Label } from '../../components/ui/Label.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { Textarea } from '../../components/ui/Textarea.jsx';
import { cn } from '../../utils/cn.js';
import {
  CATEGORY_OPTIONS,
  FIT_OPTIONS,
  GENDER_OPTIONS,
  MAX_BRAND_LENGTH,
  MAX_COLOR_LENGTH,
  MAX_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  SEASON_OPTIONS,
  STITCH_COLOUR_SWATCHES,
} from './clothingValidation.js';

export function ClothingDetailsFields({
  values,
  errors = {},
  disabled = false,
  onFieldChange,
}) {
  const normalizedColor = (values.color || '').trim().toLowerCase();
  const matchedSwatch = STITCH_COLOUR_SWATCHES.find((s) => s.value === normalizedColor);
  const selectedColourLabel = (values.color || '').trim()
    ? (values.color || '').trim().toUpperCase()
    : 'SELECT COLOUR';

  return (
    <>
      <Input
        id="clothing-name"
        label="CLOTHING NAME"
        required
        maxLength={MAX_NAME_LENGTH}
        disabled={disabled}
        value={values.name}
        error={errors.name}
        placeholder="E.G. RAW SELVEDGE WORK JACKET"
        onChange={(event) => onFieldChange('name', event.target.value)}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <Select
          id="clothing-category"
          label="CATEGORY"
          required
          disabled={disabled}
          value={values.category}
          error={errors.category}
          onChange={(event) => onFieldChange('category', event.target.value)}
        >
          <option value="">Select category</option>
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        <Select
          id="clothing-silhouette"
          label="SILHOUETTE"
          disabled={disabled}
          value={values.gender}
          error={errors.gender}
          onChange={(event) => onFieldChange('gender', event.target.value)}
        >
          <option value="">Optional</option>
          {GENDER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <Label required className="mb-0">
            COLOUR
          </Label>
          <span
            id="selected-colour-label"
            data-testid="selected-colour-label"
            className="font-mono text-mono-sm uppercase text-secondary-text"
          >
            {selectedColourLabel}
          </span>
        </div>

        <div
          className="flex flex-wrap items-center gap-gutter-md"
          role="radiogroup"
          aria-label="Garment colour"
        >
          {STITCH_COLOUR_SWATCHES.map((swatch) => {
            const isSelected = matchedSwatch?.value === swatch.value;
            return (
              <button
                key={swatch.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                onClick={() => onFieldChange('color', swatch.value)}
                className={cn(
                  'colour-swatch flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs bg-white transition-colors duration-state-change disabled:opacity-50',
                  isSelected
                    ? 'border-2 border-primary-text'
                    : 'border border-border-subtle hover:border-primary-text'
                )}
              >
                <span
                  className="w-4 h-4 border border-border-subtle shrink-0"
                  style={{ backgroundColor: swatch.hex }}
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm uppercase text-primary-text">
                  {swatch.label}
                </span>
              </button>
            );
          })}
        </div>

        <Input
          id="clothing-color-custom"
          aria-label="Custom colour"
          maxLength={MAX_COLOR_LENGTH}
          disabled={disabled}
          value={values.color}
          error={errors.color}
          placeholder="OR ENTER COLOUR (E.G. NAVY, OLIVE, BURGUNDY)"
          onChange={(event) => onFieldChange('color', event.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <Select
          id="clothing-fit"
          label="FIT"
          required
          disabled={disabled}
          value={values.fit}
          error={errors.fit}
          onChange={(event) => onFieldChange('fit', event.target.value)}
        >
          <option value="">Select fit</option>
          {FIT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        <Select
          id="clothing-season"
          label="SEASON"
          disabled={disabled}
          value={values.season}
          error={errors.season}
          onChange={(event) => onFieldChange('season', event.target.value)}
        >
          {SEASON_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      </div>

      <Input
        id="clothing-brand"
        label="BRAND (OPTIONAL)"
        maxLength={MAX_BRAND_LENGTH}
        disabled={disabled}
        value={values.brand}
        error={errors.brand}
        placeholder="E.G. ARCHIVE ATELIER"
        onChange={(event) => onFieldChange('brand', event.target.value)}
      />

      <Textarea
        id="clothing-notes"
        label="PERSONAL NOTES"
        rows={3}
        maxLength={MAX_NOTES_LENGTH}
        disabled={disabled}
        value={values.notes}
        error={errors.notes}
        placeholder="Fabric weight, care instructions, or styling combinations..."
        onChange={(event) => onFieldChange('notes', event.target.value)}
      />
    </>
  );
}
