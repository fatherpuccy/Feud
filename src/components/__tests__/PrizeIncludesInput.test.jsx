import React, { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { PrizeIncludesInput } from "../PrizeIncludesInput";

function Harness({ initial = [] }) {
  const [entries, setEntries] = useState(initial);
  return (
    <>
      <PrizeIncludesInput entries={entries} onChange={setEntries} placeholder="Add an item" />
      <output data-testid="entries">{JSON.stringify(entries)}</output>
    </>
  );
}

const entries = () => JSON.parse(screen.getByTestId("entries").textContent);
const field = () => screen.getByPlaceholderText("Add an item");

describe("PrizeIncludesInput", () => {
  it("adds an entry on Enter and clears the field", () => {
    render(<Harness />);
    fireEvent.change(field(), { target: { value: "  iPhone 17  " } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(entries()).toEqual(["iPhone 17"]);
    expect(field()).toHaveValue("");
  });

  it("splits a pasted list and skips duplicates, ignoring case", () => {
    render(<Harness initial={["MacBook"]} />);
    fireEvent.paste(field(), {
      clipboardData: { getData: () => "iPhone 17, macbook; CGG shoes\nLouis Vuitton bag" },
    });
    expect(entries()).toEqual(["MacBook", "iPhone 17", "CGG shoes", "Louis Vuitton bag"]);
  });

  it("keeps text typed but not confirmed when the field loses focus", () => {
    render(<Harness />);
    fireEvent.change(field(), { target: { value: "AirPods" } });
    fireEvent.blur(field());
    expect(entries()).toEqual(["AirPods"]);
  });

  it("removes an entry", () => {
    render(<Harness initial={["iPhone 17", "MacBook"]} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove iPhone 17" }));
    expect(entries()).toEqual(["MacBook"]);
  });
});
