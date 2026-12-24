// What the checks of request bodies in this folder are built from.
import { z } from 'zod';
import { asStyle, OCCASIONS, TYPES } from '../../../shared/logic.ts';
import type { Occasion } from '../../../shared/types.ts';

export type ById = { Params: { id: string } };
/** For a route that a tablet on the wall may use as well. */
export const ALSO_TABLETS = { config: { tablet: true } };

/** Also understands the names that occasions had in earlier versions. */
export const occasion = z.preprocess(
  value => (typeof value === 'string' ? asStyle(value) : value),
  z.enum(OCCASIONS as [Occasion, ...Occasion[]]),
);
export const text = (longest: number) => z.string().trim().max(longest);
export const number = z.number().finite();
export const centimetres = number.min(1).max(300);
export const hexColour = z.string().regex(/^#[0-9a-f]{6}$/i);
export const currencyCode = z.string().regex(/^[A-Z]{3}$/);
export const pattern = z.enum(['plain', 'stripe', 'check', 'print', 'colourblock']);
export const GARMENT_TYPES = Object.keys(TYPES) as [keyof typeof TYPES];
export const itemIds = (most: number) => z.array(z.string()).max(most);

type WithoutEmpty<T> = { [Key in keyof T]: Exclude<T[Key], null | undefined> };
/** Leaves out the fields that are null or undefined. */
export const withoutEmpty = <T extends object>(fields: T) =>
  Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== null && value !== undefined),
  ) as WithoutEmpty<T>;
