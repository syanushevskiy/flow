import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "../command";

describe("Command", () => {
  it("renders input, items and selects on click", async () => {
    const onSelect = vi.fn();
    render(
      <Command>
        <CommandInput placeholder="search" />
        <CommandList>
          <CommandGroup heading="Items">
            <CommandItem onSelect={onSelect}>Apple</CommandItem>
            <CommandItem>Banana</CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandEmpty>none</CommandEmpty>
        </CommandList>
      </Command>,
    );
    expect(screen.getByPlaceholderText("search")).toBeInTheDocument();
    expect(screen.getByText("Apple")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Apple"));
    expect(onSelect).toHaveBeenCalled();
  });

  it("CommandInput accepts typed value", async () => {
    const user = userEvent.setup();
    render(
      <Command>
        <CommandInput placeholder="search" />
      </Command>,
    );
    const input = screen.getByPlaceholderText("search");
    await user.type(input, "abc");
    expect((input as HTMLInputElement).value).toBe("abc");
  });

  it("CommandShortcut renders", () => {
    render(<CommandShortcut>⌘K</CommandShortcut>);
    expect(screen.getByText("⌘K")).toBeInTheDocument();
  });

  it("CommandDialog opens and renders children", () => {
    render(
      <CommandDialog open>
        <CommandInput placeholder="d-search" />
      </CommandDialog>,
    );
    expect(screen.getByPlaceholderText("d-search")).toBeInTheDocument();
  });

  it("Command merges consumer className", () => {
    const { container } = render(<Command className="my-cmd" />);
    expect(container.querySelector(".my-cmd")).toBeInTheDocument();
  });
});
