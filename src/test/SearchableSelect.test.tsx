import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SearchableSelect } from "@/components/SearchableSelect";

describe("SearchableSelect", () => {
  it("filters from the select control and sends the selected value through its change event", () => {
    let selectedValue = "";
    const onChange = vi.fn((event: { target: { value: string } }) => {
      selectedValue = event.target.value;
    });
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

    const select = screen.getByRole("combobox", { name: "Client" });
    fireEvent.focus(select);
    fireEvent.change(select, { target: { value: "Awa" } });

    expect(screen.getByRole("option", { name: "Awa Ndiaye · FAC-001" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Moussa Diop · FAC-002" })).not.toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("option", { name: "Awa Ndiaye · FAC-001" }));
    expect(onChange).toHaveBeenCalledOnce();
    expect(selectedValue).toBe("1");
  });
});
