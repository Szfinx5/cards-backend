import {
  transformToCardsList,
  buildCardDetail,
  validateCardData,
} from "../services/utils";
import mockData from "./mockData.json";

const templates = mockData.templates;
const cards = mockData.cards;
const sizes = mockData.sizes;

describe("transformToCardsList unit tests", () => {
  it("should transform cards and templates to cards list", () => {
    const result = transformToCardsList(cards, templates);
    expect(result).toEqual([
      {
        imageUrl: "/front-cover-portrait-1.jpg",
        title: "card 1 title",
        url: "/cards/card001",
      },
      {
        imageUrl: "/front-cover-portrait-2.jpg",
        title: "card 2 title",
        url: "/cards/card002",
      },
      {
        imageUrl: "/front-cover-landscape.jpg",
        title: "card 3 title",
        url: "/cards/card003",
      },
    ]);
  });

  it("should return cards with empty imageUrl if templates array is empty", () => {
    const result = transformToCardsList(cards, []);
    expect(result).toEqual(
      cards.map((card) => ({
        title: card.title,
        imageUrl: "",
        url: `/cards/${card.id}`,
      })),
    );
  });

  it("should return empty imageUrl if card has no pages", () => {
    const cards = [
      {
        id: "card004",
        title: "no pages",
        sizes: ["A5"],
        basePrice: 10,
        pages: [],
      },
    ];

    const result = transformToCardsList(cards as any, templates);
    expect(result[0].imageUrl).toBe("");
  });
});

describe("buildCardDetail unit tests", () => {
  it("should build card detail with correct size and price", () => {
    const card = cards[0];

    const result = buildCardDetail({
      card,
      templates,
      sizes,
      sizeId: "gt",
    });

    expect(result).toEqual({
      title: "card 1 title",
      size: "gt",
      availableSizes: [
        { id: "sm", title: "Small" },
        { id: "md", title: "Medium" },
        { id: "gt", title: "Giant" },
      ],
      imageUrl: "/front-cover-portrait-1.jpg",
      price: "£4.00",
      pages: [
        {
          title: "Front Cover",
          width: 300,
          height: 600,
          imageUrl: "/front-cover-portrait-1.jpg",
        },
        {
          height: 600,
          imageUrl: "",
          title: "Inside Left",
          width: 300,
        },
        {
          height: 600,
          imageUrl: "",
          title: "Inside Right",
          width: 300,
        },
        {
          height: 600,
          imageUrl: "/back-cover-portrait.jpg",
          title: "Back Cover",
          width: 300,
        },
      ],
    });
  });

  it("should default to 'md' size if sizeId is not provided or invalid", () => {
    const card = cards[0];

    const resultNoSizeId = buildCardDetail({
      card,
      templates,
      sizes,
    });

    expect(resultNoSizeId.size).toBe("md");
    expect(resultNoSizeId.price).toBe("£2.00");

    const resultInvalidSizeId = buildCardDetail({
      card,
      templates,
      sizes,
      sizeId: "invalid",
    });

    expect(resultInvalidSizeId.size).toBe("md");
    expect(resultInvalidSizeId.price).toBe("£2.00");
  });

  it("should return empty availableSizes if card is not available in any size", () => {
    const card = {
      id: "card5",
      title: "Card 5",
      sizes: [],
      basePrice: 100,
      pages: [{ title: "Front", templateId: "template1" }],
    };

    const result = buildCardDetail({
      card,
      templates,
      sizes,
      sizeId: "md",
    });

    expect(result.availableSizes).toEqual([]);
  });

  it("should return empty string for imageUrl if the card has no pages", () => {
    const cardWithNoPages = {
      id: "card-empty",
      title: "Empty Card",
      sizes: ["md"],
      basePrice: 100,
      pages: [],
    };

    const result = buildCardDetail({
      card: cardWithNoPages,
      templates: mockData.templates,
      sizes: mockData.sizes,
      sizeId: "md",
    });

    expect(result.imageUrl).toBe("");
    expect(result.pages).toEqual([]);
  });

  it("should use priceMultiplier=1 if not present in size", () => {
    const sizesNoMultiplier = [{ id: "md", title: "Medium" }];
    const card = {
      id: "card7",
      title: "Card 7",
      sizes: ["md"],
      basePrice: 100,
      pages: [{ title: "Front", templateId: "template1" }],
    };

    const templates = mockData.templates;

    const result = buildCardDetail({
      card,
      templates,
      sizes: sizesNoMultiplier as any,
      sizeId: "md",
    });

    expect(result.price).toBe("£1.00");
  });
});

describe("validateCardData", () => {
  it("should return no errors for valid data", () => {
    const errors = validateCardData({
      id: "card999",
      title: "Card 999",
      sizes: ["md"],
      basePrice: 100,
      pages: [{ title: "Front", templateId: templates[0]?.id }],
      templates,
      existingCards: cards,
    });
    expect(errors).toHaveLength(0);
  });

  it("should detect missing fields", () => {
    const errors = validateCardData({
      id: "",
      title: "",
      sizes: undefined as any,
      basePrice: undefined as any,
      pages: undefined as any,
      templates,
      existingCards: cards,
    });
    expect(errors).toEqual(
      expect.arrayContaining([
        "Missing field: id",
        "Missing field: title",
        "Field 'basePrice' is missing or not a number",
        "Field 'sizes' must be an array",
        "Field 'pages' must be an array",
      ]),
    );
  });

  it("should detect duplicate card id", () => {
    const errors = validateCardData({
      id: cards[0].id,
      title: "Duplicate",
      sizes: ["md"],
      basePrice: 100,
      pages: [{ title: "Front", templateId: templates[0]?.id }],
      templates,
      existingCards: cards,
    });
    expect(errors).toContain("Card with this ID already exists");
  });

  it("should detect invalid sizes", () => {
    const errors = validateCardData({
      id: "card998",
      title: "Invalid Size Card",
      sizes: ["md", "xxl"],
      basePrice: 100,
      pages: [{ title: "Front", templateId: templates[0]?.id }],
      templates,
      existingCards: cards,
    });
    expect(errors).toContain(
      "Invalid sizes: xxl. Allowed values are: sm, md, lg, gt",
    );
  });

  it("should detect missing page fields and invalid templateId", () => {
    const errors = validateCardData({
      id: "card997",
      title: "Card 997",
      sizes: ["md"],
      basePrice: 100,
      pages: [
        { title: "", templateId: "" },
        { title: "Front", templateId: "notfound" },
      ],
      templates,
      existingCards: cards,
    });
    expect(errors).toEqual(
      expect.arrayContaining([
        "Page 0: Missing field 'title'",
        "Page 0: Missing field 'templateId'",
        "Page 1: templateId 'notfound' does not exist",
      ]),
    );
  });
});
