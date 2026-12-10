import {
  Children,
  Fragment,
  isValidElement,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";

type SearchableSelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  searchPlaceholder?: string;
};

type SearchableNodeProps = {
  value?: string | number;
  label?: string;
  disabled?: boolean;
  children?: ReactNode;
};

type SearchableOption = {
  value: string;
  label: string;
  group: string;
  disabled: boolean;
};

function nodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join(" ");
  if (isValidElement<SearchableNodeProps>(node)) return nodeText(node.props.children);
  return "";
}

function collectOptions(children: ReactNode, group = "", groupDisabled = false): SearchableOption[] {
  const options: SearchableOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<SearchableNodeProps>(child)) return;
    if (child.type === "option") {
      const value = String(child.props.value ?? nodeText(child.props.children));
      options.push({
        value,
        label: child.props.label || nodeText(child.props.children),
        group,
        disabled: groupDisabled || Boolean(child.props.disabled),
      });
    } else if (child.type === "optgroup") {
      options.push(...collectOptions(child.props.children, child.props.label || "", Boolean(child.props.disabled)));
    } else if (child.type === Fragment) {
      options.push(...collectOptions(child.props.children, group, groupDisabled));
    }
  });
  return options;
}

function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("fr-FR");
}

export function SearchableSelect({
  children,
  value,
  defaultValue,
  searchPlaceholder = "Rechercher une option…",
  className,
  disabled,
  required,
  onChange,
  name,
  id,
  form,
  title,
  autoFocus,
  "aria-label": inputLabel,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: SearchableSelectProps) {
  const listboxId = useId();
  const selectRef = useRef<HTMLSelectElement>(null);
  const options = collectOptions(children);
  const [uncontrolledValue, setUncontrolledValue] = useState(String(defaultValue ?? options[0]?.value ?? ""));
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const selectedValue = String(value ?? uncontrolledValue);
  const search = normalizeSearch(query.trim());
  const filteredOptions = options.filter((option) =>
    !search || normalizeSearch(`${option.value} ${option.label} ${option.group}`).includes(search),
  );
  const selectedOption = options.find((option) => option.value === selectedValue);
  const displayedValue = open ? query : selectedValue ? selectedOption?.label || selectedValue : "";

  const chooseOption = (option: SearchableOption) => {
    if (disabled || option.disabled) return;
    if (value === undefined) setUncontrolledValue(option.value);
    const select = selectRef.current;
    if (select) {
      const valueSetter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;
      if (valueSetter) valueSetter.call(select, option.value);
      else select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    setOpen(false);
    setQuery("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      setQuery("");
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => {
        const direction = event.key === "ArrowDown" ? 1 : -1;
        return filteredOptions.length ? (index + direction + filteredOptions.length) % filteredOptions.length : 0;
      });
      return;
    }
    if (event.key === "Enter" && open) {
      event.preventDefault();
      const option = filteredOptions[activeIndex];
      if (option) chooseOption(option);
    }
  };

  return <span className="relative block min-w-0">
    <input
      id={id}
      type="text"
      role="combobox"
      aria-label={inputLabel}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid}
      aria-autocomplete="list"
      aria-expanded={open}
      aria-haspopup="listbox"
      aria-controls={open ? listboxId : undefined}
      aria-activedescendant={open && filteredOptions[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined}
      autoComplete="off"
      autoFocus={autoFocus}
      title={title}
      value={displayedValue}
      placeholder={open ? searchPlaceholder : selectedOption?.label || searchPlaceholder.replace(/^Rechercher/i, "Sélectionner")}
      disabled={disabled}
      required={required && !selectedValue}
      onFocus={() => {
        if (!disabled) {
          setQuery("");
          setOpen(true);
        }
      }}
      onBlur={() => {
        setOpen(false);
        setQuery("");
      }}
      onChange={(event) => {
        setQuery(event.target.value);
        setOpen(true);
        setActiveIndex(0);
      }}
      onKeyDown={onKeyDown}
      className={className}
    />
    {open && <div id={listboxId} role="listbox" className="absolute left-0 right-0 top-full z-[80] max-h-60 overflow-y-auto border border-[#dedbd3] bg-white shadow-lg dark:border-[#333d34] dark:bg-[#1b221c]">
      {filteredOptions.map((option, index) => <Fragment key={`${option.value}-${index}`}>
        {option.group && (index === 0 || filteredOptions[index - 1]?.group !== option.group) && <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#85877f]">{option.group}</div>}
        <button
          id={`${listboxId}-option-${index}`}
          type="button"
          role="option"
          aria-selected={option.value === selectedValue}
          disabled={option.disabled}
          onMouseDown={(event) => event.preventDefault()}
          onMouseEnter={() => setActiveIndex(index)}
          onClick={() => chooseOption(option)}
          className={`block min-h-10 w-full px-3 py-2 text-left text-sm text-[#243129] hover:bg-[#f3f1ec] disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#edf0e9] dark:hover:bg-[#252d26] ${index === activeIndex ? "bg-[#f3f1ec] dark:bg-[#252d26]" : ""}`}
        >{option.label}</button>
      </Fragment>)}
      {!filteredOptions.length && <div className="px-3 py-3 text-xs text-[#73786f]">Aucune option trouvée.</div>}
    </div>}
    <select
      name={name}
      form={form}
      ref={selectRef}
      {...(value !== undefined ? { value } : { defaultValue: uncontrolledValue })}
      disabled={disabled}
      onChange={onChange}
      tabIndex={-1}
      aria-hidden="true"
      className="pointer-events-none absolute h-px w-px opacity-0"
    >{children}</select>
  </span>;
}
