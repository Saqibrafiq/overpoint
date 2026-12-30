import { Bricolage_Grotesque, Geist, Geist_Mono } from 'next/font/google';

const display = Bricolage_Grotesque({ variable: '--font-bricolage', subsets: ['latin'] });
const sans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const mono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

/** Makes the three font variables available to the design tokens. */
export const fontVariables = `${display.variable} ${sans.variable} ${mono.variable}`;
