import { fireEvent, render, screen } from "@testing-library/react-native";

import type { Category } from "@/features/categories/types";

import { CategoryFilter } from "../components/category-filter";

const categories: Category[] = [
  { id: "technology", name: "Technology", position: 1 },
  { id: "productivity", name: "Productivity", position: 2 },
  { id: "cooking", name: "Cooking", position: 3 },
  { id: "home-diy", name: "Home & DIY", position: 4 },
  { id: "education", name: "Education", position: 5 },
  { id: "money", name: "Money", position: 6 },
  { id: "health-fitness", name: "Health & Fitness", position: 7 },
  { id: "everyday-life", name: "Everyday Life", position: 8 },
];

describe("CategoryFilter", () => {
  test("renders All plus each of the eight categories", async () => {
    await render(<CategoryFilter categories={categories} value={null} onSelect={jest.fn()} />);

    expect(screen.getByRole("button", { name: "All" })).toBeTruthy();
    for (const category of categories) {
      expect(screen.getByRole("button", { name: category.name })).toBeTruthy();
    }
  });

  test("marks the active category as selected", async () => {
    await render(<CategoryFilter categories={categories} value="cooking" onSelect={jest.fn()} />);

    expect(screen.getByRole("button", { name: "Cooking", selected: true })).toBeTruthy();
    expect(screen.getByRole("button", { name: "All", selected: false })).toBeTruthy();
  });

  test.each(categories)("selecting $name requests only that category", async (category) => {
    const onSelect = jest.fn();
    await render(<CategoryFilter categories={categories} value={null} onSelect={onSelect} />);

    await fireEvent.press(screen.getByRole("button", { name: category.name }));

    expect(onSelect).toHaveBeenCalledWith(category.id);
  });

  test("All restores the unfiltered feed", async () => {
    const onSelect = jest.fn();
    await render(<CategoryFilter categories={categories} value="money" onSelect={onSelect} />);

    await fireEvent.press(screen.getByRole("button", { name: "All" }));

    expect(onSelect).toHaveBeenCalledWith(null);
  });
});
