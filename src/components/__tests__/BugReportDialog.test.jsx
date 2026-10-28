import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BugReportDialog } from "../BugReportDialog";
import { bugReportSubmit } from "../../api/feudgamingplatformService";

jest.mock("../../api/feudgamingplatformService", () => ({
  bugReportSubmit: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  bugReportSubmit.mockResolvedValue({ success: true, id: 1 });
});

describe("BugReportDialog", () => {
  it("renders nothing while closed", () => {
    render(<BugReportDialog open={false} onClose={jest.fn()} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("only allows sending once the description is long enough, then sends it", async () => {
    render(<BugReportDialog open onClose={jest.fn()} />);
    const send = screen.getByRole("button", { name: "Send report" });
    expect(send).toBeDisabled();

    fireEvent.change(screen.getByLabelText("What happened?"), { target: { value: "Too short" } });
    expect(send).toBeDisabled();

    fireEvent.change(screen.getByLabelText("What happened?"), {
      target: { value: "  Start Attempt does nothing on my phone.  " },
    });
    fireEvent.change(screen.getByLabelText(/Your email/), { target: { value: "me@example.com" } });
    fireEvent.click(send);

    await screen.findByText("Thanks for the report!");
    expect(bugReportSubmit).toHaveBeenCalledWith({
      description: "Start Attempt does nothing on my phone.",
      contactEmail: "me@example.com",
      website: "",
    });
  });

  it("shows the server's error and keeps the report", async () => {
    bugReportSubmit.mockRejectedValue(new Error("Rate limit exceeded. Please try again later."));
    render(<BugReportDialog open onClose={jest.fn()} />);
    fireEvent.change(screen.getByLabelText("What happened?"), { target: { value: "Something broke badly here." } });
    fireEvent.click(screen.getByRole("button", { name: "Send report" }));

    expect(await screen.findByText("Rate limit exceeded. Please try again later.")).toBeInTheDocument();
    expect(screen.getByLabelText("What happened?")).toHaveValue("Something broke badly here.");
  });

  it("keeps a half-written report when the page re-renders with a new onClose", () => {
    const { rerender } = render(<BugReportDialog open onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("What happened?"), { target: { value: "Half written report" } });
    rerender(<BugReportDialog open onClose={() => {}} />);
    expect(screen.getByLabelText("What happened?")).toHaveValue("Half written report");
  });

  it("closes on Escape", () => {
    const onClose = jest.fn();
    render(<BugReportDialog open onClose={onClose} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });
});
