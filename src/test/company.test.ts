import { describe, expect, it } from "vitest";
import { companyDocumentDetails } from "@/lib/company";

describe("coordonnées de l’entreprise sur les documents", () => {
  it("affiche uniquement les valeurs activées, sans libellé ni WhatsApp", () => {
    const company = {
      legalName: "Malika Déco",
      address: "Dakar",
      phone: "+221 77 000 00 00",
      whatsapp: "+221 77 000 00 00",
      email: "contact@example.com",
      showLegalName: false,
      showEmail: false,
    };

    expect(companyDocumentDetails(company)).toEqual(["Dakar", "+221 77 000 00 00"]);
  });
});
