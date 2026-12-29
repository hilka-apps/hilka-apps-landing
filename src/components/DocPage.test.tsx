import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import DocPage from "./DocPage";

const md = "Intro line.\n\n## Data\nWe store nothing.";

describe("DocPage", () => {
  it("marks a fallback body with its language and shows the note above it", () => {
    const { container } = render(
      <DocPage h1="Політика" updated="" markdown={md} bodyLang="en" note="Цей документ поки доступний лише англійською." />
    );
    const note = screen.getByText("Цей документ поки доступний лише англійською.");
    const body = container.querySelector('[lang="en"]');
    expect(body).toHaveTextContent("We store nothing.");
    expect(body).not.toContainElement(note);
    expect(note.compareDocumentPosition(body!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("adds no note or lang override when the body is in the page language", () => {
    const { container } = render(<DocPage h1="Privacy" updated="" markdown={md} />);
    expect(container.querySelector("[lang]")).toBeNull();
    expect(container.querySelector(".doc-lang-note")).toBeNull();
  });

  const show = (markdown: string) => render(<DocPage h1="Privacy" updated="" markdown={markdown} />).container;

  it("puts consecutive bullets in one list and keeps the text around it as paragraphs", () => {
    const container = show("## Data\nWe do not receive:\n\n- your answers;\n- your email.\n\nThat is all.\n\n- one more");
    const [first, second, ...rest] = screen.getAllByRole("list");
    expect(rest).toHaveLength(0);
    expect(within(first).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["your answers;", "your email."]);
    expect(within(second).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["one more"]);
    expect([...container.querySelectorAll(".doc-section p")].map((p) => p.textContent)).toEqual(["We do not receive:", "That is all."]);
  });

  it("renders ### as a subheading inside its section", () => {
    const container = show("## Account\n### What we store\nYour name.");
    const heading = screen.getByRole("heading", { level: 3, name: "What we store" });
    expect(heading.closest(".doc-section")).toBe(container.querySelector(".doc-section"));
  });

  it("renders **bold** in paragraphs, list items and around a link", () => {
    const container = show("## Data\n**Why:** to help.\n- **With Apple:** a name.\n- **[Policy](https://example.com)**");
    expect([...container.querySelectorAll("strong")].map((el) => el.textContent)).toEqual(["Why:", "With Apple:", "Policy"]);
    expect(container).not.toHaveTextContent("**");
    expect(screen.getByRole("link", { name: "Policy" })).toHaveAttribute("href", "https://example.com");
  });

  it("renders a pipe table with column headers, without the separator row", () => {
    show("## Access\n| Who | What they see |\n|---|:--|\n| Friends | **Your** profile |\n| Apple | [Terms](https://example.com) |");
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("columnheader").map((th) => th.textContent)).toEqual(["Who", "What they see"]);
    expect(within(table).getAllByRole("cell").map((td) => td.textContent)).toEqual(["Friends", "Your profile", "Apple", "Terms"]);
  });

  it("lets keyboard users scroll a wide table, named after its columns", () => {
    show("## Access\n| Who | Why |\n|---|---|\n| Friends | Rating |");
    const scroller = screen.getByRole("group", { name: "Who, Why" });
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toContainElement(screen.getByRole("table"));
  });

  it("keeps a line with a pipe as text when no separator row follows", () => {
    const container = show("## Data\n| not a table");
    expect(screen.queryByRole("table")).toBeNull();
    expect(container.querySelector(".doc-section p")).toHaveTextContent("| not a table");
  });

  it("formats the intro before the first section too", () => {
    const container = show("See [our site](https://example.com).\n\n- **Short** version\n\n## Data\nNothing.");
    expect(container.querySelector(".doc-intro")).toHaveTextContent("See our site.");
    expect(screen.getByRole("link", { name: "our site" })).toBeInTheDocument();
    expect(screen.getByRole("listitem")).toHaveTextContent("Short version");
  });
});
