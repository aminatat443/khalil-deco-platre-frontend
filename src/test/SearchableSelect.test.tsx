import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SearchableSelect } from "@/components/SearchableSelect";

describe("SearchableSelect", () => {
  it("filters options as the user types and preserves the native selection event", () => {
    const onChange = vi.fn();
    render(
      <label>
        Client
        <SearchableSelect value="" onChange={onChange}>
          <option value="">Choisir un client</option>
          <option value="1">Awa Ndiaye · FAC-001</option>
          <option value="2">Moussa Diop · FAC-002</option>
        </SearchableSelect>
      </label>,
    );

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Awa" } });

    expect(screen.getByRole("option", { name: "Awa Ndiaye · FAC-001" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Moussa Diop · FAC-002" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "1" } });
    expect(onChange).toHaveBeenCalledOnce();
  });
});
