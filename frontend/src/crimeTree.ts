// src/crimeTree.ts
import { CrimeTreeNode } from "./types";

export const crimeTree: CrimeTreeNode = {
  value: "------",
  label: "Total Offences (Overall)",
  children: [
    {
      value: "892000",
      label: "Violent Crime",
      children: [
        { value: "111000", label: "Rape, Sexual Coercion & Assault (Serious)" },
        { value: "222000", label: "Dangerous & Serious Bodily Harm" },
        { value: "224000", label: "Simple Bodily Harm (Intentional)" },
        { value: "892500", label: "Murder & Manslaughter" },
        {
          value: "210000",
          label: "Robbery & Extortion",
          children: [
            { value: "211000", label: "Robbery of Financial Institutions" },
            { value: "212000", label: "Robbery of Shops/Cash Offices" },
            { value: "216000", label: "Handbag Robbery" },
            { value: "217000", label: "Street Robbery" },
            { value: "219000", label: "Robbery in Residences" },
          ],
        },
      ],
    },
    {
      value: "****00",
      label: "Property Crime",
      children: [
        {
          value: "3***00",
          label: "Simple Theft",
          children: [
            { value: "326*00", label: "Simple Shoplifting" },
            { value: "*26*00", label: "Shoplifting (Total)" },
          ],
        },
        {
          value: "4***00",
          label: "Serious Theft & Burglary",
          children: [
            { value: "435*00", label: "Burglary of a Dwelling" },
            { value: "436*00", label: "Daytime Burglary of a Dwelling" },
          ],
        },
        {
          value: "***100",
          label: "Vehicle Theft",
          children: [
            { value: "***100", label: "Theft of Motor Vehicles" },
            { value: "***200", label: "Theft of Mopeds/Motorbikes" },
            { value: "***300", label: "Theft of Bicycles" },
            { value: "*50*00", label: "Theft from Motor Vehicles" },
          ],
        },
        { value: "*90*00", label: "Pickpocketing (Total)" },
        { value: "674000", label: "Property Damage (Total)" },
        { value: "899500", label: "Graffiti Damage" },
      ],
    },
    {
      value: "510000",
      label: "Fraud & Economic Crime",
      children: [
        { value: "515000", label: "Fraudulent Obtaining of Services" },
        { value: "515001", label: "Fare Evasion" },
        { value: "530000", label: "Misappropriation" },
        { value: "540000", label: "Document Forgery" },
        { value: "630000", label: "Money Laundering/Receiving Stolen Goods" },
      ],
    },
    {
      value: "730000",
      label: "Drug & Organized Crime",
      children: [{ value: "730000", label: "Narcotic Offences (Total)" }],
    },
    {
      value: "897000",
      label: "Cybercrime & Digital Offences",
      children: [{ value: "980100", label: "Cybercrime (Strict Definition)" }],
    },
    {
      value: "899000",
      label: "Street Crime & Public Order",
      children: [
        {
          value: "621100",
          label: "Resistance/Assault on Officers",
          children: [
            { value: "621020", label: "Resistance against Officers" },
            { value: "621110", label: "Resistance against Officers" },
            { value: "621120", label: "Assault on Officers" },
          ],
        },
      ],
    },
    {
      value: "640000",
      label: "Arson & Fire Hazards",
    },
    {
      value: "725000",
      label: "Immigration & Asylum Offences",
      children: [{ value: "972500", label: "Illegal Entry/Residence" }],
    },
    {
      value: "890000",
      label: "Total Offences (excl. Immigration)",
    },
  ],
};
