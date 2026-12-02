// Banks offered for credit cards: logo and the colours used for the card tile.
import axisLogo from "../assets/bank-logos/axis.webp";
import bandhanLogo from "../assets/bank-logos/bandhan.webp";
import bobLogo from "../assets/bank-logos/bob.webp";
import federalLogo from "../assets/bank-logos/federal.webp";
import hdfcLogo from "../assets/bank-logos/hdfc.webp";
import iciciLogo from "../assets/bank-logos/icici.webp";
import idbiLogo from "../assets/bank-logos/idbi.webp";
import idfcLogo from "../assets/bank-logos/idfc.webp";
import pnbLogo from "../assets/bank-logos/pnb.webp";
import sbiLogo from "../assets/bank-logos/sbi.webp";
import hsbcLogo from "../assets/bank-logos/hsbc.webp";
import auLogo from "../assets/bank-logos/au.webp";
import csbLogo from "../assets/bank-logos/csb.webp";
import indusindLogo from "../assets/bank-logos/indusind.webp";
import fallbackLogo from "../assets/bank-logos/default.webp";

export const BANKS = [
  { name: "HDFC Bank", logo: hdfcLogo, colors: ["#004c8f", "#0a2f5c"] },
  { name: "Axis Bank", logo: axisLogo, colors: ["#97144d", "#5e0c30"] },
  { name: "ICICI Bank", logo: iciciLogo, colors: ["#b02a30", "#f37e20"] },
  { name: "State Bank of India", logo: sbiLogo, colors: ["#1a4b9b", "#22a7e0"] },
  { name: "Bandhan Bank", logo: bandhanLogo, colors: ["#c8102e", "#7a0a1c"] },
  { name: "Bank Of Baroda", logo: bobLogo, colors: ["#f15a22", "#a63a12"] },
  { name: "Federal Bank", logo: federalLogo, colors: ["#0d3a7d", "#e3a10f"] },
  { name: "IDBI Bank", logo: idbiLogo, colors: ["#00836c", "#f58220"] },
  { name: "IDFC First Bank", logo: idfcLogo, colors: ["#9c1d26", "#4a0d12"] },
  { name: "Punjab National Bank", logo: pnbLogo, colors: ["#a6192e", "#f9b233"] },
  { name: "HSBC Bank", logo: hsbcLogo, colors: ["#db0011", "#3d3d3d"] },
  { name: "AU Small Finance Bank", logo: auLogo, colors: ["#6d2077", "#f37021"] },
  { name: "CSB Bank", logo: csbLogo, colors: ["#00539b", "#002d55"] },
  { name: "IndusInd Bank", logo: indusindLogo, colors: ["#8b1d2c", "#3e0d14"] },
  { name: "Other", logo: fallbackLogo, colors: ["#374151", "#111827"] },
];

const OTHER = BANKS[BANKS.length - 1];

export const bankFor = (name) => BANKS.find((b) => b.name === name) || OTHER;
