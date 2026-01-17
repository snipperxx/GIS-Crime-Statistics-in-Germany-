// src/crimeTree.ts
import { CrimeTreeNode } from './types';

export const crimeTree: CrimeTreeNode = {
  code: '------',
  label: 'Total Offenses',
  children: [
    {
      code: '111000',
      label: 'Rape and Sexual Assault',
    },
    {
      code: '210000',
      label: 'Robbery',
      children: [
        { code: '211000', label: 'Bank Robbery' },
        { code: '212000', label: 'Store Robbery' },
        { code: '216000', label: 'Purse Snatching' },
        { code: '217000', label: 'Street Robbery' },
        { code: '219000', label: 'Home Invasion Robbery' },
      ]
    },
    {
      code: '222000',
      label: 'Aggravated Assault',
    },
    {
      code: '224000',
      label: 'Simple Assault',
    },
    {
      code: '****00',
      label: 'Theft',
      children: [
        {
          code: '3***00',
          label: 'Simple Theft',
          children: [
            { code: '326*00', label: 'Shoplifting' },
          ]
        },
        {
          code: '4***00',
          label: 'Aggravated Theft',
          children: [
            { code: '435*00', label: 'Residential Burglary' },
            { code: '436*00', label: 'Daytime Burglary' },
          ]
        },
        { code: '***100', label: 'Motor Vehicle Theft' },
        { code: '***200', label: 'Motorcycle Theft' },
        { code: '***300', label: 'Bicycle Theft' },
        { code: '*26*00', label: 'Shoplifting Total' },
        { code: '*50*00', label: 'Theft from/of Motor Vehicles' },
        { code: '*90*00', label: 'Pickpocketing' },
      ]
    },
    {
      code: '510000',
      label: 'Fraud',
      children: [
        { code: '515000', label: 'Obtaining Services by Deception' },
        { code: '515001', label: 'Fare Evasion' },
      ]
    },
    {
      code: '530000',
      label: 'Embezzlement',
    },
    {
      code: '540000',
      label: 'Document Forgery',
    },
    {
      code: '621100',
      label: 'Resisting Law Enforcement',
      children: [
        { code: '621110', label: 'Resisting Arrest' },
        { code: '621120', label: 'Assault on Officer' },
      ]
    },
    {
      code: '630000',
      label: 'Receiving Stolen Goods & Money Laundering',
    },
    {
      code: '640000',
      label: 'Arson',
    },
    {
      code: '674000',
      label: 'Property Damage',
    },
    {
      code: '725000',
      label: 'Immigration Law Violations',
    },
    {
      code: '730000',
      label: 'Drug Offenses',
    },
    {
      code: '890000',
      label: 'Total Offenses (excl. Immigration)',
    },
    {
      code: '892000',
      label: 'Violent Crime',
    },
    {
      code: '892500',
      label: 'Murder and Manslaughter',
    },
    {
      code: '897000',
      label: 'Cybercrime',
      children: [
        { code: '980100', label: 'Cybercrime (Narrow Definition)' },
      ]
    },
    {
      code: '899000',
      label: 'Street Crime',
    },
    {
      code: '899500',
      label: 'Graffiti Vandalism',
    },
  ]
};