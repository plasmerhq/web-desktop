import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "./App";

describe("web-desktop shell", () => {
  it("has no theme toggle in top bar and switches theme in Account Settings > Appearance", async () => {
    render(<App />);

    // Top bar has quick preferences/search but no theme toggle
    expect(screen.getByRole("button", { name: /open quick preferences/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /toggle theme/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/theme/i)).not.toBeInTheDocument(); // no top-bar theme control

    // Open Account Settings
    fireEvent.click(screen.getByRole("button", { name: "Account Settings" }));
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();

    // Appearance tab is the home for theme selection
    fireEvent.click(screen.getByRole("tab", { name: "Appearance" }));
    const dark = screen.getByRole("button", { name: "Dark theme" });
    fireEvent.click(dark);

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("plasmer-theme")).toBe("dark");

    const hc = screen.getByRole("button", { name: "High Contrast theme" });
    fireEvent.click(hc);
    expect(document.documentElement.dataset.theme).toBe("high-contrast");
  });
});
