type CompanyDocumentDetails = {
  legalName?: string;
  description?: string;
  sector?: string;
  slogan?: string;
  address?: string;
  city?: string;
  country?: string;
  phone?: string;
  secondaryPhone?: string;
  email?: string;
  website?: string;
  rccm?: string;
  ninea?: string;
  otherId?: string;
  showLegalName?: boolean;
  showDescription?: boolean;
  showSector?: boolean;
  showSlogan?: boolean;
  showAddress?: boolean;
  showPhone?: boolean;
  showSecondaryPhone?: boolean;
  showEmail?: boolean;
  showWebsite?: boolean;
  showRccm?: boolean;
  showNinea?: boolean;
  showOtherId?: boolean;
};

export function companyDocumentDetails(company: CompanyDocumentDetails): string[] {
  return [
    company.showLegalName !== false && company.legalName,
    company.showDescription !== false && company.description,
    company.showSector !== false && company.sector,
    company.showSlogan !== false && company.slogan,
    company.showAddress !== false && company.address,
    company.showAddress !== false && company.city,
    company.showAddress !== false && company.country,
    company.showPhone !== false && company.phone,
    company.showSecondaryPhone !== false && company.secondaryPhone,
    company.showEmail !== false && company.email,
    company.showWebsite !== false && company.website,
    company.showRccm !== false && company.rccm,
    company.showNinea !== false && company.ninea,
    company.showOtherId !== false && company.otherId,
  ].filter((value): value is string => typeof value === "string" && value.trim().length > 0);
}
