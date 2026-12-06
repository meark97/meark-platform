import { Icon } from "../Icon";

interface TokenRowProps {
  name: string;
  label: string;
  dark: string;
  selected: boolean;
  custom?: boolean;
  onSelect: () => void;
  onDelete?: () => void;
}

export function TokenRow({ name, label, dark, selected, custom = false, onSelect, onDelete }: TokenRowProps) {
  return (
    <div className={selected ? "bl-token-row-editor is-selected" : "bl-token-row-editor"}>
      <button
        type="button"
        className="bl-token-row-editor__main"
        aria-pressed={selected}
        onClick={onSelect}
      >
        <span className="bl-token-row-editor__swatch" style={{ background: dark }} />
        <span className="bl-token-row-editor__copy">
          <strong>{label}</strong>
          <code>{name}</code>
        </span>
        <span className="bl-token-row-editor__value">{dark}</span>
        {custom && <span className="bl-role">custom</span>}
      </button>
      {onDelete && (
        <button type="button" className="bl-icon-button bl-token-row-editor__delete" aria-label={`删除 ${label}`} onClick={onDelete}>
          <Icon name="trash" size={16} />
        </button>
      )}
    </div>
  );
}
