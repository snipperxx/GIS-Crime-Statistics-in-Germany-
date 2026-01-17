// src/crimeTree.ts
import { CrimeTreeNode } from './types';

export const crimeTree: CrimeTreeNode = {
  code: '------',
  label: 'Total Offences (Overall)',
  children: [
    {
      code: '892000',
      label: 'Violent Crime',
      children: [
        { code: '111000', label: 'Rape, Sexual Coercion & Assault (Serious)' },
        { code: '222000', label: 'Dangerous & Serious Bodily Harm' },
        { code: '224000', label: 'Simple Bodily Harm (Intentional)' },
        { code: '892500', label: 'Murder & Manslaughter' },
        {
          code: '210000',
          label: 'Robbery & Extortion',
          children: [
            { code: '211000', label: 'Robbery of Financial Institutions' },
            { code: '212000', label: 'Robbery of Shops/Cash Offices' },
            { code: '216000', label: 'Handbag Robbery' },
            { code: '217000', label: 'Street Robbery' },
            { code: '219000', label: 'Robbery in Residences' },
          ]
        },
      ]
    },
    {
      code: '****00',
      label: 'Property Crime',
      children: [
        {
          code: '3***00',
          label: 'Simple Theft',
          children: [
            { code: '326*00', label: 'Simple Shoplifting' },
            { code: '*26*00', label: 'Shoplifting (Total)' },
          ]
        },
        {
          code: '4***00',
          label: 'Serious Theft & Burglary',
          children: [
            { code: '435*00', label: 'Burglary of a Dwelling' },
            { code: '436*00', label: 'Daytime Burglary of a Dwelling' },
          ]
        },
        {
          code: '***100',
          label: 'Vehicle Theft',
          children: [
            { code: '***100', label: 'Theft of Motor Vehicles' },
            { code: '***200', label: 'Theft of Mopeds/Motorbikes' },
            { code: '***300', label: 'Theft of Bicycles' },
            { code: '*50*00', label: 'Theft from Motor Vehicles' },
          ]
        },
        { code: '*90*00', label: 'Pickpocketing (Total)' },
        { code: '674000', label: 'Property Damage (Total)' },
        { code: '899500', label: 'Graffiti Damage' },
      ]
    },
    {
      code: '510000',
      label: 'Fraud & Economic Crime',
      children: [
        { code: '515000', label: 'Fraudulent Obtaining of Services' },
        { code: '515001', label: 'Fare Evasion' },
        { code: '530000', label: 'Misappropriation' },
        { code: '540000', label: 'Document Forgery' },
        { code: '630000', label: 'Money Laundering/Receiving Stolen Goods' },
      ]
    },
    {
      code: '730000',
      label: 'Drug & Organized Crime',
      children: [
        { code: '730000', label: 'Narcotic Offences (Total)' },
      ]
    },
    {
      code: '897000',
      label: 'Cybercrime & Digital Offences',
      children: [
        { code: '980100', label: 'Cybercrime (Strict Definition)' },
      ]
    },
    {
      code: '899000',
      label: 'Street Crime & Public Order',
      children: [
        {
          code: '621100',
          label: 'Resistance/Assault on Officers',
          children: [
            { code: '621020', label: 'Resistance against Officers' },
            { code: '621110', label: 'Resistance against Officers' },
            { code: '621120', label: 'Assault on Officers' },
          ]
        },
      ]
    },
    {
      code: '640000',
      label: 'Arson & Fire Hazards',
    },
    {
      code: '725000',
      label: 'Immigration & Asylum Offences',
      children: [
        { code: '972500', label: 'Illegal Entry/Residence' },
      ]
    },
    {
      code: '890000',
      label: 'Total Offences (excl. Immigration)',
    },
  ]
};