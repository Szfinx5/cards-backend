import request from "supertest";
import { app } from "../server";

jest.mock("../services/api", () => {
  const mockData = require("./mockData.json");
  return {
    fetchCardsData: jest.fn().mockResolvedValue(mockData.cards),
    fetchTemplateData: jest.fn().mockResolvedValue(mockData.templates),
    fetchSizeData: jest.fn().mockResolvedValue(mockData.sizes),
  };
});

describe("Cards API Framework", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("GET /cards endpoints", () => {
    it("should return card list from GET /cards", async () => {
      const res = await request(app).get("/cards");
      expect(res.status).toBe(200);

      expect(res.body).toEqual([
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

    it("should handle errors if fails to fetch cards data", async () => {
      // Mock the fetchCardsData and fetchTemplateData to throw errors
      const { fetchCardsData, fetchTemplateData } = require("../services/api");
      fetchCardsData.mockRejectedValueOnce(
        new Error("Failed to fetch cards data"),
      );
      fetchTemplateData.mockRejectedValueOnce(
        new Error("Failed to fetch template data"),
      );

      const res = await request(app).get("/cards");
      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        error: "Failed to fetch cards data; Failed to fetch template data",
      });
    });

    it("should handle unexpected errors in GET /cards (catch block)", async () => {
      // Mocking an error in transformToCardsList function
      jest
        .spyOn(require("../services/utils"), "transformToCardsList")
        .mockImplementation(() => {
          throw new Error("Unexpected error in transformToCardsList");
        });

      const res = await request(app).get("/cards");
      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        error: "Unexpected error occurred while fetching cards",
      });
    });
  });

  describe("GET /cards/:cardId/:sizeId? endpoint", () => {
    it("should return the card details with default 'md' size", async () => {
      const res = await request(app).get("/cards/card001");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        title: "card 1 title",
        size: "md",
        availableSizes: [
          {
            id: "sm",
            title: "Small",
          },
          {
            id: "md",
            title: "Medium",
          },

          {
            id: "gt",
            title: "Giant",
          },
        ],
        imageUrl: "/front-cover-portrait-1.jpg",
        price: "£2.00",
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

    it("should return the card details with specified 'gt' size", async () => {
      const res = await request(app).get("/cards/card001/gt");
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        title: "card 1 title",
        size: "gt",
        availableSizes: [
          {
            id: "sm",
            title: "Small",
          },
          {
            id: "md",
            title: "Medium",
          },
          {
            id: "gt",
            title: "Giant",
          },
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

    it("should return 404 for invalid cardId", async () => {
      const res = await request(app).get("/cards/invalidCardId/gt");
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Card not found" });
    });

    it("should return 404 if card is not available in any size", async () => {
      const res = await request(app).get("/cards/card003/sm");
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: "Card is not available in any size" });
    });

    it("should handle errors if fails to fetch cards data", async () => {
      // Mock the fetchCardsData, fetchTemplateData, and fetchSizeData to throw errors
      const {
        fetchCardsData,
        fetchTemplateData,
        fetchSizeData,
      } = require("../services/api");
      fetchCardsData.mockRejectedValueOnce(
        new Error("Failed to fetch cards data"),
      );
      fetchTemplateData.mockRejectedValueOnce(
        new Error("Failed to fetch template data"),
      );
      fetchSizeData.mockRejectedValueOnce(
        new Error("Failed to fetch size data"),
      );

      const res = await request(app).get("/cards/card001/gt");
      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        error:
          "Failed to fetch cards data; Failed to fetch template data; Failed to fetch size data",
      });
    });

    it("should handle unexpected errors in GET /cards/:cardId/:sizeId? (catch block)", async () => {
      // Mocking an error in buildCardDetail function
      jest
        .spyOn(require("../services/utils"), "buildCardDetail")
        .mockImplementation(() => {
          throw new Error("Unexpected error in buildCardDetail");
        });

      const res = await request(app).get("/cards/card001");
      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        error: "Unexpected error occurred while fetching card data",
      });
    });
  });

  describe("POST /cards endpoint", () => {
    it("should add a new card successfully", async () => {
      const res = await request(app)
        .post("/cards")
        .send({
          id: "card999",
          title: "Test Card",
          sizes: ["md"],
          basePrice: 100,
          pages: [{ title: "Front", templateId: "template001" }],
        });
      expect(res.status).toBe(201);
      expect(res.body.card.id).toBe("card999");
    });

    it("should not add a card with duplicate ID", async () => {
      const res = await request(app)
        .post("/cards")
        .send({
          id: "card001", // already exists in mockData
          title: "Duplicate Card",
          sizes: ["md"],
          basePrice: 100,
          pages: [{ title: "Front", templateId: "template001" }],
        });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already exists/);
    });

    it("should not add a card with missing fields", async () => {
      const res = await request(app).post("/cards").send({
        id: "",
        title: "",
        sizes: undefined,
        basePrice: undefined,
        pages: undefined,
      });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/Missing field: id/);
      expect(res.body.error).toMatch(/Missing field: title/);
      expect(res.body.error).toMatch(/Field 'sizes' must be an array/);
      expect(res.body.error).toMatch(
        /Field 'basePrice' is missing or not a number/,
      );
      expect(res.body.error).toMatch(/Field 'pages' must be an array/);
    });

    it("should not add a card with invalid sizes", async () => {
      const res = await request(app)
        .post("/cards")
        .send({
          id: "card998",
          title: "Invalid Size Card",
          sizes: ["md", "xxl"],
          basePrice: 100,
          pages: [{ title: "Front", templateId: "template001" }],
        });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/Invalid sizes: xxl/);
    });

    it("should not add a card with missing page fields", async () => {
      const res = await request(app)
        .post("/cards")
        .send({
          id: "card997",
          title: "Missing Page Fields",
          sizes: ["md"],
          basePrice: 100,
          pages: [{ title: "", templateId: "" }],
        });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/Page 0: Missing field 'title'/);
      expect(res.body.error).toMatch(/Page 0: Missing field 'templateId'/);
    });

    it("should not add a card with invalid templateId in pages", async () => {
      const res = await request(app)
        .post("/cards")
        .send({
          id: "card996",
          title: "Invalid TemplateId",
          sizes: ["md"],
          basePrice: 100,
          pages: [{ title: "Front", templateId: "notfound" }],
        });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/templateId 'notfound' does not exist/);
    });

    it("should handle fetchCardsData rejection", async () => {
      const api = require("../services/api");
      api.fetchCardsData.mockImplementationOnce(() => Promise.reject("fail"));
      const res = await request(app)
        .post("/cards")
        .send({
          id: "cardX",
          title: "Test Card",
          sizes: ["md"],
          basePrice: 100,
          pages: [{ title: "Front", templateId: "template001" }],
        });
      expect(res.status).toBe(500);
      expect(res.body.error).toMatch(/Failed to fetch cards data/);
    });

    it("should handle fetchTemplateData rejection", async () => {
      const api = require("../services/api");
      api.fetchCardsData.mockImplementationOnce(() => Promise.resolve([]));
      api.fetchTemplateData.mockImplementationOnce(() =>
        Promise.reject("fail"),
      );
      const res = await request(app)
        .post("/cards")
        .send({
          id: "cardY",
          title: "Test Card",
          sizes: ["md"],
          basePrice: 100,
          pages: [{ title: "Front", templateId: "template001" }],
        });
      expect(res.status).toBe(500);
      expect(res.body.error).toMatch(/Failed to fetch template data/);
    });

    it("should handle unexpected errors in addCard", async () => {
      // Simulate error by mocking fetchCardsData to throw
      const { fetchCardsData } = require("../services/api");
      fetchCardsData.mockImplementationOnce(() => {
        throw new Error("Unexpected error");
      });
      const res = await request(app)
        .post("/cards")
        .send({
          id: "card995",
          title: "Error Card",
          sizes: ["md"],
          basePrice: 100,
          pages: [{ title: "Front", templateId: "template001" }],
        });
      expect(res.status).toBe(500);
      expect(res.body.error).toMatch(/Unexpected error occurred/);
    });
  });

  describe("DELETE /cards/:cardId endpoint", () => {
    it("should delete a card successfully", async () => {
      // Add a card to delete
      await request(app)
        .post("/cards")
        .send({
          id: "carddel",
          title: "To Delete",
          sizes: ["md"],
          basePrice: 100,
          pages: [{ title: "Front", templateId: "template001" }],
        });
      const res = await request(app).delete("/cards/carddel");
      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/deleted successfully/);
    });

    it("should return 404 if cardId param is missing", async () => {
      const res = await request(app).delete("/cards/");
      expect(res.status).toBe(404);
    });

    it("should return 404 if card not found", async () => {
      const res = await request(app).delete("/cards/nonexistent");
      expect(res.status).toBe(404);
      expect(res.body.error).toMatch(/not found/);
    });

    it("should handle unexpected errors in deleteCard", async () => {
      // Simulate error by mocking findIndex to throw
      const controller = require("../controllers/cardsController");
      const originalFindIndex = Array.prototype.findIndex;
      Array.prototype.findIndex = () => {
        throw new Error("Unexpected error");
      };
      const res = await request(app).delete("/cards/card001");
      expect(res.status).toBe(500);
      expect(res.body.error).toMatch(/Unexpected error occurred/);
      Array.prototype.findIndex = originalFindIndex;
    });
  });

  describe("GET /health and default route", () => {
    it("should return a health check response", async () => {
      const res = await request(app).get("/health");
      expect(res.status).toBe(200);
    });

    it("should return a welcome message", async () => {
      const res = await request(app).get("/");
      expect(res.status).toBe(200);
      expect(res.text).toContain("Welcome to the Cards API");
    });

    it("should return 404 for unknown route", async () => {
      const res = await request(app).get("/unknown/route");
      expect(res.status).toBe(404);
    });
  });
});
