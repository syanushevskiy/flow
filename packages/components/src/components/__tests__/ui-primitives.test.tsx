import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button, buttonVariants } from "../button";
import { Input } from "../input";
import { Label } from "../label";
import { Separator } from "../separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../dropdown-menu";

describe("Button", () => {
  it("renders text and forwards className", () => {
    render(<Button className="my-btn">Click me</Button>);
    const btn = screen.getByRole("button", { name: "Click me" });
    expect(btn.className).toContain("my-btn");
  });

  it("renders as a Slot when asChild is true", () => {
    render(
      <Button asChild>
        <a href="/x">link</a>
      </Button>,
    );
    expect(screen.getByRole("link", { name: "link" })).toBeInTheDocument();
  });

  it.each(["default", "destructive", "outline", "secondary", "ghost", "link"] as const)(
    "renders %s variant",
    (variant) => {
      render(<Button variant={variant}>x</Button>);
      expect(screen.getByRole("button")).toBeInTheDocument();
    },
  );

  it.each(["default", "sm", "lg", "icon"] as const)("renders %s size", (size) => {
    render(<Button size={size}>x</Button>);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  it("buttonVariants returns a class string", () => {
    expect(typeof buttonVariants()).toBe("string");
  });
});

describe("Input", () => {
  it("renders an input element", () => {
    render(<Input placeholder="name" />);
    expect(screen.getByPlaceholderText("name")).toBeInTheDocument();
  });

  it("forwards className", () => {
    const { container } = render(<Input className="my-input" />);
    expect(container.querySelector("input")?.className).toContain("my-input");
  });
});

describe("Label", () => {
  it("renders text", () => {
    render(<Label>Name</Label>);
    expect(screen.getByText("Name")).toBeInTheDocument();
  });

  it("merges className", () => {
    const { container } = render(<Label className="my-lbl">N</Label>);
    expect(container.querySelector("label")?.className).toContain("my-lbl");
  });
});

describe("Separator", () => {
  it("renders horizontal by default", () => {
    const { container } = render(<Separator />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("h-[1px]");
  });

  it("renders vertical orientation", () => {
    const { container } = render(<Separator orientation="vertical" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("w-[1px]");
  });
});

describe("Tooltip", () => {
  it("renders trigger wrapped in provider", () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>Hover me</TooltipTrigger>
          <TooltipContent>tip</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    expect(screen.getByText("Hover me")).toBeInTheDocument();
  });
});

describe("DropdownMenu", () => {
  it("renders a trigger", () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuItem>one</DropdownMenuItem>
            <DropdownMenuItem inset>two</DropdownMenuItem>
            <DropdownMenuSeparator />
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(screen.getByText("open")).toBeInTheDocument();
  });

  it("mounts item + separator content when opened (renders portal content)", async () => {
    const { findByText } = render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuItem>one</DropdownMenuItem>
            <DropdownMenuItem inset>two</DropdownMenuItem>
            <DropdownMenuSeparator />
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(await findByText("one")).toBeInTheDocument();
    expect(await findByText("two")).toBeInTheDocument();
  });
});
