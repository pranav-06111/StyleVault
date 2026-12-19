import { Icon } from '../../components/ui/Icon.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { Textarea } from '../../components/ui/Textarea.jsx';
import { cn } from '../../utils/cn.js';
import { formatEnumLabel } from '../../utils/formatEnumLabel.js';
import {
  MAX_OUTFIT_NAME_LENGTH,
  MAX_OUTFIT_NOTES_LENGTH,
  OCCASION_OPTIONS,
  OUTFIT_GENDER_OPTIONS,
  OUTFIT_SEASON_OPTIONS,
} from './outfitValidation.js';

export function OutfitMetadataFields({
  metadata,
  canvasItems = [],
  selectedId = null,
  errors = {},
  disabled = false,
  onFieldChange,
  onSelectPiece,
  onRemovePiece,
}) {
  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between border-b border-border-subtle pb-gutter-sm">
        <h2 className="font-label text-label-md uppercase tracking-widest text-primary-text">
          LOOK DETAILS
        </h2>

        <button
          type="button"
          aria-pressed={Boolean(metadata.isFavourite)}
          disabled={disabled}
          onClick={() => onFieldChange('isFavourite', !metadata.isFavourite)}
          className={cn(
            'inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-widest transition-colors duration-state-change disabled:opacity-50',
            metadata.isFavourite
              ? 'text-primary-text'
              : 'text-secondary-text hover:text-primary-text'
          )}
        >
          <Icon name="favorite" size="md" filled={Boolean(metadata.isFavourite)} />
          <span>{metadata.isFavourite ? 'FAVOURITED' : 'FAVOURITE'}</span>
        </button>
      </div>

      {/* Outfit Title */}
      <Input
        id="outfit-title"
        label="TITLE"
        required
        maxLength={MAX_OUTFIT_NAME_LENGTH}
        disabled={disabled}
        value={metadata.name}
        error={errors.name}
        placeholder="E.G. CITY UNIFORM 04"
        className="font-label text-label-md uppercase tracking-widest"
        onChange={(event) => onFieldChange('name', event.target.value)}
      />

      {/* Season & Occasion */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-gutter-sm">
        <Select
          id="outfit-season"
          label="SEASON"
          disabled={disabled}
          value={metadata.season}
          error={errors.season}
          onChange={(event) => onFieldChange('season', event.target.value)}
        >
          {OUTFIT_SEASON_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        <Select
          id="outfit-occasion"
          label="OCCASION"
          required
          disabled={disabled}
          value={metadata.occasion}
          error={errors.occasion}
          onChange={(event) => onFieldChange('occasion', event.target.value)}
        >
          {OCCASION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      </div>

      {/* Silhouette / Gender */}
      <Select
        id="outfit-gender"
        label="SILHOUETTE"
        disabled={disabled}
        value={metadata.gender}
        error={errors.gender}
        onChange={(event) => onFieldChange('gender', event.target.value)}
      >
        <option value="">Optional</option>
        {OUTFIT_GENDER_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </Select>

      {/* Active Pieces in Look */}
      <div className="flex flex-col gap-gutter-sm">
        <span className="font-label text-label-sm uppercase tracking-widest text-secondary-text">
          PIECES IN LOOK ({canvasItems.length})
        </span>
        <ul
          id="look-pieces-list"
          className="flex flex-col divide-y divide-border-subtle border-y border-border-subtle"
        >
          {canvasItems.length === 0 ? (
            <li className="py-gutter-sm font-body text-body-md text-secondary-text">
              No pieces selected.
            </li>
          ) : (
            canvasItems.map((entry) => {
              const isSelected = selectedId === entry.clothingItemId;
              return (
                <li
                  key={entry.clothingItemId}
                  className={cn(
                    'py-gutter-sm flex items-center justify-between gap-gutter-sm',
                    isSelected && 'bg-primary-bg px-gutter-xs'
                  )}
                >
                  <button
                    type="button"
                    title={entry.name}
                    onClick={() => onSelectPiece?.(entry.clothingItemId)}
                    className="flex flex-col text-left min-w-0 flex-1"
                  >
                    <span className="font-label text-label-sm uppercase text-primary-text truncate">
                      {entry.name}
                    </span>
                    <span className="font-mono text-mono-sm uppercase text-secondary-text">
                      {formatEnumLabel(entry.category) || 'PIECE'} · Z:{entry.zIndex}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Remove ${entry.name}`}
                    onClick={() => onRemovePiece?.(entry.clothingItemId)}
                    className="w-6 h-6 flex items-center justify-center text-secondary-text hover:text-primary-text shrink-0 disabled:opacity-40"
                  >
                    <Icon name="close" size="sm" />
                  </button>
                </li>
              );
            })
          )}
        </ul>
        {errors.items ? (
          <p role="alert" className="font-label text-label-sm text-primary-text uppercase tracking-wider">
            {errors.items}
          </p>
        ) : null}
      </div>

      {/* Styling Notes */}
      <Textarea
        id="outfit-notes"
        label="NOTES"
        rows={3}
        maxLength={MAX_OUTFIT_NOTES_LENGTH}
        disabled={disabled}
        value={metadata.notes}
        error={errors.notes}
        placeholder="Proportion notes, layering cues, or styling context..."
        onChange={(event) => onFieldChange('notes', event.target.value)}
      />
    </div>
  );
}
