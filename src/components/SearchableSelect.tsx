import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  useEffect,
  useState,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";

type SearchableSelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  searchPlaceholder?: string;
};

type SearchableNodeProps = {
  value?: string | number;
  children?: ReactNode;
};

function nodeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join(" ");
  if (isValidElement<SearchableNodeProps>(node)) return nodeText(node.props.children);
  return "";
}

function filterOptions(children: ReactNode, query: string, selectedValue: string): ReactNode {
  const search = query.trim().toLocaleLowerCase("fr-FR");
  return Children.map(children, (child) => {
    if (!isValidElement<SearchableNodeProps>(child)) return child;
    if (child.type === "option") {
      const optionValue = String(child.props.value ?? nodeText(child.props.children));
      const optionText = `${optionValue} ${nodeText(child.props.children)}`.toLocaleLowerCase("fr-FR");
      return !search || optionValue === selectedValue || optionText.includes(search) ? child : null;
    }
    if (child.type === "optgroup" || child.type === Fragment) {
      const filtered = filterOptions(child.props.children, query, selectedValue);
      if (child.type === "optgroup" && Children.count(filtered) === 0) return null;
      return cloneElement(child, undefined, filtered);
    }
    return child;
  });
}

export function SearchableSelect({
  children,
  value,
  defaultValue,
  searchPlaceholder = "Rechercher une option…",
  ...selectProps
}: SearchableSelectProps) {
  const [query, setQuery] = useState("");
  const selectedValue = String(value ?? defaultValue ?? "");
  const selectionProps = value !== undefined ? { value } : { defaultValue };
  const selectLabel = selectProps["aria-label"] || searchPlaceholder.replace(/^Rechercher/i, "Sélectionner");

  useEffect(() => {
    setQuery("");
  }, [selectedValue]);

  return <span className="block min-w-0">
    <input
      type="search"
      aria-label={searchPlaceholder}
      placeholder={searchPlaceholder}
      value={query}
      disabled={selectProps.disabled}
      onChange={(event) => setQuery(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.preventDefault();
        if (event.key === "Escape") setQuery("");
      }}
      className="mb-1.5 min-h-8 w-full min-w-0 border border-[#dedbd3] bg-white px-2 py-1 text-xs text-[#243129] outline-none focus:border-[#a97850] focus:ring-2 focus:ring-[#a97850]/15 disabled:opacity-50 dark:border-[#333d34] dark:bg-[#1b221c] dark:text-[#edf0e9]"
    />
    <select {...selectProps} {...selectionProps} aria-label={selectLabel}>
      {filterOptions(children, query, selectedValue)}
    </select>
  </span>;
}
