import type { Card, Size, Template } from "../types";

export const transformToCardsList = (cards: Card[], templates: Template[]) => {
  return cards.map((card) => {
    const frontPageTemplate = templates.find(
      (template) => template.id === card.pages[0]?.templateId,
    );

    return {
      title: card.title,
      imageUrl: frontPageTemplate?.imageUrl || "",
      url: `/cards/${card.id}`,
    };
  });
};

export const buildCardDetail = ({
  card,
  templates,
  sizes,
  sizeId = "md",
}: {
  card: Card;
  templates: Template[];
  sizes: Size[];
  sizeId?: string;
}) => {
  // Determine size and multiplier (Default to 'md' and 1 if sizeId is invalid or missing)
  const sizeInfo = sizes.find((s) => s.id === sizeId);
  const multiplier = sizeInfo?.priceMultiplier || 1;
  const sizeIdFinal = sizeInfo ? sizeId : "md";

  // Format available sizes
  const availableSizes = sizes
    .filter((s) => card.sizes.includes(s.id))
    .map((s) => ({ id: s.id, title: s.title }));

  // Map pages to include full template data
  const pages = card.pages.map((page) => {
    const template = templates.find((t) => t.id === page.templateId);
    return {
      title: page.title,
      width: template?.width || 0,
      height: template?.height || 0,
      imageUrl: template?.imageUrl || "",
    };
  });

  // Create the return object
  return {
    title: card.title,
    size: sizeIdFinal,
    availableSizes,
    imageUrl: pages[0]?.imageUrl || "",
    price: `£${((card.basePrice * multiplier) / 100).toFixed(2)}`,
    pages,
  };
};

export const validateCardData = ({
  id,
  title,
  sizes,
  basePrice,
  pages,
  templates,
  existingCards,
}: {
  id: string;
  title: string;
  sizes: string[];
  basePrice: number;
  pages: { title: string; templateId: string }[];
  templates: Template[];
  existingCards: Card[];
}): string[] => {
  const errors: string[] = [];
  const validSizes = ["sm", "md", "lg", "gt"];

  // Basic field validations
  if (!id) errors.push("Missing field: id");
  if (existingCards.some((card) => card.id === id)) {
    errors.push("Card with this ID already exists");
  }
  if (!title) errors.push("Missing field: title");
  if (typeof basePrice !== "number")
    errors.push("Field 'basePrice' is missing or not a number");

  // Checking of the size field is an array and contains valid size IDs
  if (!Array.isArray(sizes)) {
    errors.push("Field 'sizes' must be an array");
  } else {
    const invalidSizes = sizes.filter((s: string) => !validSizes.includes(s));
    if (invalidSizes.length > 0) {
      errors.push(
        `Invalid sizes: ${invalidSizes.join(", ")}. Allowed values are: ${validSizes.join(", ")}`,
      );
    }
  }

  // Validate pages and their templateIds
  if (!Array.isArray(pages)) {
    errors.push("Field 'pages' must be an array");
  } else {
    pages.forEach((page: any, idx: number) => {
      if (!page.title) errors.push(`Page ${idx}: Missing field 'title'`);
      if (!page.templateId)
        errors.push(`Page ${idx}: Missing field 'templateId'`);
      if (
        page.templateId &&
        !templates.some((t: any) => t.id === page.templateId)
      ) {
        errors.push(
          `Page ${idx}: templateId '${page.templateId}' does not exist`,
        );
      }
    });
  }
  return errors;
};
