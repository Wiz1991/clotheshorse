// What one measurement says about the made picture.
export interface Finding {
  name: string;
  /** 0 is fine, 1 is as wrong as it gets */
  fault: number;
  /** how much of the score a full fault takes away, 0 to 1 */
  weight: number;
  /** what is wrong, for people */
  note: string;
  /** what to say when nothing is */
  fine?: string;
}
