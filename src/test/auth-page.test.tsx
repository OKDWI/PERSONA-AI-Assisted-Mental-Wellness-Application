import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Auth from "@/pages/Auth";

const login = vi.fn(async () => {});
const register = vi.fn(async () => {});

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ login, register }),
}));

describe("Auth page", () => {
  it("switches between login and register modes", () => {
    render(
      <MemoryRouter>
        <Auth />
      </MemoryRouter>
    );

    expect(screen.getByText("Welcome Back")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Need an account? Register"));
    expect(screen.getByText("Create Account")).toBeInTheDocument();
  });
});
