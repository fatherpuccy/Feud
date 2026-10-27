import React, { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { ReferrerPicker } from "../ReferrerPicker";

jest.mock("../BeanheadAvatar", () => ({ BeanheadAvatar: () => null }));

const PLAYERS = [
  { id: 1, username: "Allmending3r" },
  { id: 2, username: "BigBratt" },
  { id: 3, username: "KPTA" },
  { id: 4, username: "Slaaayer" },
];

function Harness({ onSubmit = jest.fn(), initial = "" }) {
  const [value, setValue] = useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
    >
      <ReferrerPicker players={PLAYERS} value={value} onChange={setValue} copy={{ noMatch: "No player" }} />
    </form>
  );
}

describe("ReferrerPicker", () => {
  it("suggests matching players, names starting with the text first", () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "a" } });
    const names = screen.getAllByRole("option").map((o) => o.textContent);
    expect(names).toEqual(["Allmending3r", "BigBratt", "KPTA", "Slaaayer"]);

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "kp" } });
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["KPTA"]);
  });

  it("fills in the exact username when a suggestion is picked", () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "slaa" } });
    fireEvent.mouseDown(screen.getByRole("option", { name: "Slaaayer" }));
    expect(screen.getByRole("combobox")).toHaveValue("Slaaayer");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("says so when no player matches", () => {
    render(<Harness />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "zzz" } });
    expect(screen.getByText("No player")).toBeInTheDocument();
  });

  it("picks with Enter while the list is open, then lets Enter submit", () => {
    const onSubmit = jest.fn();
    render(<Harness onSubmit={onSubmit} />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "big" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input).toHaveValue("BigBratt");
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.submit(input.closest("form"));
    expect(onSubmit).toHaveBeenCalledWith("BigBratt");
  });
});
