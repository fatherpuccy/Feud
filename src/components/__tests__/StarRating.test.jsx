import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { StarRatingDisplay } from "../StarRating";

const fillWidths = (container) =>
  [...container.querySelectorAll("span[style*='width: ']")]
    .map((el) => el.style.width)
    .filter((w) => w.endsWith("%"));

describe("StarRatingDisplay", () => {
  it("fills stars up to the average, with a partly filled star for the fraction", () => {
    const { container } = render(<StarRatingDisplay value={3.5} label="Rated 3.5 out of 5" />);
    expect(screen.getByRole("img", { name: "Rated 3.5 out of 5" })).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(fillWidths(container)).toEqual(["100%", "100%", "100%", "50%"]);
  });

  it("lets a player click a star to rate, previewing the choice on hover", () => {
    const onRate = jest.fn();
    const { container } = render(
      <StarRatingDisplay value={1.5} onRate={onRate} label="Rate this game" starLabel={(n) => `Rate ${n} out of 5`} />
    );

    fireEvent.mouseEnter(screen.getByRole("button", { name: "Rate 4 out of 5" }));
    expect(fillWidths(container)).toEqual(["100%", "100%", "100%", "100%"]);

    fireEvent.click(screen.getByRole("button", { name: "Rate 4 out of 5" }));
    expect(onRate).toHaveBeenCalledWith(4);
  });

  it("ignores clicks while disabled", () => {
    const onRate = jest.fn();
    render(<StarRatingDisplay value={0} onRate={onRate} disabled starLabel={(n) => `Rate ${n}`} />);
    fireEvent.click(screen.getByRole("button", { name: "Rate 5" }));
    expect(onRate).not.toHaveBeenCalled();
  });
});
