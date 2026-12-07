import type { LucideIcon } from "lucide-react";
import { segmentedVariants, segmentVariants } from "../../lib/styles/view-options";

export interface SegmentedOption<T extends string> {
  value: T;
  /** Visible text of the option. */
  label: string;
  /**
   * Accessible name, when it has to say more than the visible text (e.g.
   * `"Vertical layout"` for `"Vertical"`). Must contain `label`.
   */
  name?: string;
  Icon?: LucideIcon;
}

export interface SegmentedChoiceProps<T extends string> {
  /** Accessible name of the group — the setting's name. */
  label: string;
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}

/**
 * A setting with a few mutually exclusive values, all visible at once: a
 * row of toggle buttons in a shared track, the chosen one raised.
 * Each option is a button with `aria-pressed` inside a named `group`, so
 * it is reached with Tab and announced as "Vertical layout, toggle
 * button, pressed". Picking the chosen option again changes nothing.
 */
export function SegmentedChoice<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: SegmentedChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className={segmentedVariants()}>
      {options.map(({ value: option, label: text, name, Icon }) => {
        const selected = option === value;
        return (
          <button
            key={option}
            type="button"
            aria-label={name}
            aria-pressed={selected}
            data-state={selected ? "on" : "off"}
            disabled={disabled}
            onClick={() => {
              if (!selected) onChange(option);
            }}
            className={segmentVariants({ selected })}
          >
            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />}
            {text}
          </button>
        );
      })}
    </div>
  );
}
