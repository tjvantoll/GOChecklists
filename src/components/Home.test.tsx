import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import type { AnchorHTMLAttributes } from "react";
import { homeFaq } from "../services/home-faq";
import { getHomeHead } from "../services/seo";
import Home from "./Home";
import styles from "./Home.module.css";

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  Link: ({
    to,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) => (
    <a href={to} {...props} />
  ),
}));

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

test("The prerendered homepage includes all checklist links and public totals", () => {
  localStorage.setItem("dex", JSON.stringify([1, 4]));
  const html = renderToString(<Home />);
  const page = new DOMParser().parseFromString(html, "text/html");
  const links = Array.from(page.querySelectorAll("a[data-checklist]"));
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    "/dex", "/shiny", "/lucky", "/unown", "/shadow",
  ]);
  for (const link of links) {
    const progress = link.querySelector("progress");
    expect(Number(progress?.getAttribute("max"))).toBeGreaterThan(0);
    expect(progress?.getAttribute("value")).toBe("0");
    expect(progress?.hasAttribute("hidden")).toBe(true);
    expect(link.querySelector(`.${styles.cardCount}`)?.hasAttribute("hidden")).toBe(true);
  }
});

test("FAQ answers are prerendered and match the structured metadata", () => {
  const page = new DOMParser().parseFromString(renderToString(<Home />), "text/html");
  const questions = Array.from(page.querySelectorAll("#faq details"));
  const structuredData = JSON.parse(getHomeHead().scripts[0].children);
  const homePage = structuredData["@graph"].find(
    (entry: { "@type": string }) => entry["@type"] === "WebPage",
  );

  expect(questions).toHaveLength(homeFaq.length);
  expect(questions.map((details) => ({
    "@type": "Question",
    "@id": `https://gochecklists.app/#${details.id}`,
    name: details.querySelector("summary")?.textContent,
    acceptedAnswer: { "@type": "Answer", text: details.querySelector("p")?.textContent },
  }))).toEqual(homePage.hasPart.hasPart);
  expect(questions.every((details) => !details.hasAttribute("open"))).toBe(true);
});

test("FAQ questions can be expanded and collapsed independently", () => {
  render(<Home />);
  const summary = screen.getByText(homeFaq[0].question);
  const details = summary.closest("details");
  const otherDetails = screen.getByText(homeFaq[1].question).closest("details");
  expect(details).not.toHaveAttribute("open");
  fireEvent.click(summary);
  expect(details).toHaveAttribute("open");
  expect(otherDetails).not.toHaveAttribute("open");
  fireEvent.click(summary);
  expect(details).not.toHaveAttribute("open");
});

test("Displays saved collection progress for each checklist", () => {
  localStorage.setItem("dex", JSON.stringify([1, 4]));
  localStorage.setItem("shinies", JSON.stringify([837]));
  localStorage.setItem("luckies", JSON.stringify([25]));
  localStorage.setItem("unown", JSON.stringify(["A", "Z", "?"]));
  localStorage.setItem("shadows", JSON.stringify([1, 4]));

  render(<Home />);

  expect(screen.getByRole("progressbar", { name: "Pokédex progress" })).toHaveAttribute("value", "2");
  expect(screen.getByRole("progressbar", { name: "ShinyDex progress" })).toHaveAttribute("value", "1");
  expect(screen.getByRole("progressbar", { name: "LuckyDex progress" })).toHaveAttribute("value", "1");
  expect(screen.getByRole("progressbar", { name: "UnownDex progress" })).toHaveAttribute("value", "3");
  expect(screen.getByRole("progressbar", { name: "ShadowDex progress" })).toHaveAttribute("value", "2");
});

test("The interactive demo keeps changes out of the user's collection", () => {
  localStorage.setItem("dex", JSON.stringify([1]));
  render(<Home />);

  const squirtle = screen.getByRole("button", { name: "Squirtle" });
  const demoProgress = screen.getByRole("progressbar", { name: "Demo collection progress" });
  expect(squirtle).toHaveAttribute("aria-pressed", "false");
  expect(demoProgress).toHaveAttribute("value", "4");

  fireEvent.click(squirtle);
  expect(squirtle).toHaveAttribute("aria-pressed", "true");
  expect(demoProgress).toHaveAttribute("value", "5");

  fireEvent.click(squirtle);
  expect(squirtle).toHaveAttribute("aria-pressed", "false");
  expect(demoProgress).toHaveAttribute("value", "4");
  expect(screen.getByRole("progressbar", { name: "Pokédex progress" })).toHaveAttribute("value", "1");
  expect(localStorage.getItem("dex")).toBe("[1]");
});
