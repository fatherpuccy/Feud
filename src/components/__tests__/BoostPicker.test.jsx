import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { BoostPicker, freeGrantTimeLeft, togglePick } from "../BoostPicker";

const TEXT = {
  close: "Close",
  boostPickerTitle: "Pick your {count} Boosts",
  boostPickerIntro: "Intro",
  boostPickerStarter: "Starter: 2 free",
  boostPickerFreeLater: "2 free 72 hours after you pick it",
  boostPickerUnlimited: "Unlimited with your pass",
  boostPickerChooseMore: "Pick {count} more",
  boostPickerSave: "Use these {count}",
  boostPickerSaving: "Saving…",
  boostFreeIn: "2 free in {time}",
  boostFreeSoon: "2 free arriving any moment",
};
const t = (key, vars) => (TEXT[key] || key).replace(/\{(\w+)\}/g, (_, v) => String(vars?.[v] ?? ""));

const NOW = Date.now();
const BOOSTS = [
  { boost_key: "nitro", name: "Need 4 Speed Boost", free_default: true, in_loadout: true, balance: 2 },
  { boost_key: "freeze", name: "Freeze Boost", free_default: true, in_loadout: true, balance: 0 },
  { boost_key: "golden", name: "Golden Touch Boost", free_default: false, in_loadout: false, balance: 0 },
  { boost_key: "leap", name: "Rainbow Leap Boost", free_default: false, in_loadout: false, balance: 0, free_grant_at_ms: NOW + 41 * 3600 * 1000 },
  { boost_key: "rails", name: "Rainbow Rails Boost", free_default: false, in_loadout: false, balance: 0 },
];

const renderPicker = (props = {}) =>
  render(<BoostPicker open boosts={BOOSTS} size={2} t={t} onClose={jest.fn()} onSave={jest.fn()} {...props} />);

const card = (name) => screen.getByRole("button", { name: new RegExp(name) });

describe("togglePick", () => {
  it("adds, removes, and swaps out the oldest pick when full", () => {
    expect(togglePick([], "a", 2)).toEqual(["a"]);
    expect(togglePick(["a"], "a", 2)).toEqual([]);
    expect(togglePick(["a", "b"], "c", 2)).toEqual(["b", "c"]);
  });
});

describe("freeGrantTimeLeft", () => {
  it("rounds up to hours, then minutes, and is empty once due", () => {
    expect(freeGrantTimeLeft(NOW + 41.2 * 3600 * 1000, NOW)).toBe("42h");
    expect(freeGrantTimeLeft(NOW + 10 * 60 * 1000, NOW)).toBe("10m");
    expect(freeGrantTimeLeft(NOW - 1000, NOW)).toBe("");
    expect(freeGrantTimeLeft(null, NOW)).toBe("");
  });
});

describe("BoostPicker", () => {
  it("starts from the current picks and only saves a changed pair of two", () => {
    const onSave = jest.fn();
    renderPicker({ onSave });

    expect(card("Need 4 Speed")).toHaveAttribute("aria-pressed", "true");
    expect(card("Freeze")).toHaveAttribute("aria-pressed", "true");
    // Unchanged picks: nothing to save.
    expect(screen.getByRole("button", { name: "Use these 2" })).toBeDisabled();

    fireEvent.click(card("Need 4 Speed"));
    expect(screen.getByRole("button", { name: "Pick 1 more" })).toBeDisabled();

    fireEvent.click(card("Golden Touch"));
    fireEvent.click(screen.getByRole("button", { name: "Use these 2" }));
    expect(onSave).toHaveBeenCalledWith(["freeze", "golden"]);
  });

  it("swaps the oldest pick out when a third boost is tapped", () => {
    const onSave = jest.fn();
    renderPicker({ onSave });
    fireEvent.click(card("Rainbow Rails"));
    expect(card("Need 4 Speed")).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: "Use these 2" }));
    expect(onSave).toHaveBeenCalledWith(["freeze", "rails"]);
  });

  it("says when each boost's free 2 arrive", () => {
    renderPicker();
    expect(card("Need 4 Speed")).toHaveTextContent("Starter: 2 free");
    expect(card("Golden Touch")).toHaveTextContent("2 free 72 hours after you pick it");
    expect(card("Rainbow Leap")).toHaveTextContent(/2 free in 4[12]h/);
  });

  it("tells a pass holder every boost is unlimited", () => {
    renderPicker({ unlimited: true });
    expect(card("Golden Touch")).toHaveTextContent("Unlimited with your pass");
  });

  it("closes on Escape", () => {
    const onClose = jest.fn();
    renderPicker({ onClose });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });
});
