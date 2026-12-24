// The words of order emails in the languages of the shops: what a message is about, and what a line in it stands for.
import type { OrderKind } from './order-types.ts';

const RETURN_WORDS =
  /\b(?:we(?:'ve| have) (?:received|got|processed) your return|your return (?:has been|is|was|request)|returns? (?:received|confirm|processed|complete|request|registered)|refund(?:ed)?\b|(?:rücksendung|retoure|rückgabe) (?:ist |wurde )?(?:erhalten|eingegangen|bestätig|bearbeitet)|deine? (?:rücksendung|retoure)|erstattung|remboursement|retour (?:reçu|confirmé|enregistré)|devolución|reembolso|reso (?:ricevuto|confermato)|rimborso)/i;
const CANCEL_WORDS =
  /\b(?:order|item|bestellung|commande|pedido|ordine)\b[^.\n]{0,40}\b(?:cancell?ed|cancellation|storniert|stornierung|annulée?|annulation|cancelado|annullato)\b|\b(?:cancell?ed|cancellation|storniert|stornierung|annulation)\b[^.\n]{0,30}\b(?:order|item|bestellung|commande)\b/i;
const ORDER_WORDS =
  /order (?:confirm|receiv|number|no\b|placed|summary|details|is |has )|(?:thank(?:s| you) for|confirm(?:ing|ation of)?) (?:your|shopping|the) ?(?:order|purchase|shopping)?|your (?:.{0,20} )?(?:order|purchase|receipt|e-?receipt|invoice)\b|\be-?receipt\b|bestell(?:ung|bestätigung|eingang)|auftragsbestätigung|rechnung|kaufbeleg|(?:confirmation|récapitulatif) de (?:votre )?commande|votre (?:commande|achat)|commande (?:confirm|expédi|n)|(?:confirmación|resumen) de(?:l| tu)? pedido|tu (?:pedido|compra)|conferma (?:d(?:'|ell'))?ordine|il tuo ordine|bevestiging van je bestelling|je bestelling|orderbekräftelse|din (?:order|beställning)|(?:has|have) (?:been )?(?:shipped|dispatched)|on its way|\[?order ?#/i;
const SALE_WORDS =
  /\b(?:\d{1,2}\s?% off|sale\b|new in\b|just landed|last chance|wish ?list|back in stock|order (?:now|by|today)|shop (?:now|the)|left (?:in|something)|your (?:basket|bag|cart)|how was your|review your|rate your|survey|bewerte|jetzt bestellen|newsletter)/i;

export const isAdvert = (subject: string) => SALE_WORDS.test(subject);

/** What a subject line promises. 'other' is not worth opening. */
export function kindOf(subject: string): OrderKind {
  const bare = subject.replace(/^(?:(?:fwd?|wg|tr|re|aw)\s*:\s*)+/i, '');
  if (RETURN_WORDS.test(bare)) {
    return 'return';
  }
  if (CANCEL_WORDS.test(bare)) {
    return 'cancel';
  }
  if (isAdvert(bare) && !/confirm|bestätig|\d{6}/i.test(bare)) {
    return 'other';
  }
  return ORDER_WORDS.test(bare) ? 'order' : 'other';
}

/** Lines about the whole order: sums, delivery, payment. */
export const TOTAL =
  /^(?:sub ?-?total|total|grand total|order total|amount|vat|tax|incl|shipping|delivery|postage|discount|promo|voucher|saving|payment|paid|refund|balance|change\b|card\b|visa\b|mastercard|cash\b|paypal|klarna|zwischensumme|gesamt|summe|versand|mwst|rabatt|zahlung|bezahlt|sous-total|livraison|tva|remise|paiement|envío|iva|descuento|totale|spedizione|sconto|subtotaal|verzend)/i;
/** What stands above adverts for other things. */
export const ALSO =
  /you (?:may|might) (?:also )?(?:like|love)|(?:others|customers|people) also (?:bought|viewed|like)|recommended for you|complete the look|wear (?:it )?with|goes well with|recently viewed|das könnte dir|passt dazu|vous (?:aimerez|pourriez) aussi|complétez (?:le|votre) look|también te (?:puede|podría)|potrebbe(?:ro)? (?:piacerti|interessarti)|more (?:to love|like this)|new season|trending/i;
/** "Colour: navy": the label and what follows it. */
export const LABEL =
  /^\s*(colou?rs?|farbe|couleur|colore|kleur|färg|sizes?|größe|grösse|gr\.|taille|talla|taglia|maat|storlek|qty|quantity|menge|anzahl|quantité|qté|cantidad|quantità|aantal|antal|price|unit price|preis|einzelpreis|prix(?: unitaire)?|precio|prezzo|prijs|pris|(?:product|item|article|style|model)\s*(?:code|no\.?|nr\.?|number|id|ref\.?)|style(?=\s+[A-Z]{2}\d)|art\.?(?:ikel)?\s*-?\s*(?:nr|no|nummer)\.?|réf(?:érence)?\.?|ref\.?|referencia|sku|brand|marke|marque)\s*[:.#]?\s*(.*)$/i;
const LABEL_KINDS = [
  ['colour', /^(?:colou?r|farbe|couleur|colore|kleur|färg)/i],
  ['size', /^(?:size|gr|taille|talla|taglia|maat|storlek)/i],
  ['quantity', /^(?:qty|quant|menge|anzahl|qté|cantidad|aantal|antal)/i],
  ['price', /price|preis|prix|precio|prezzo|prijs|pris/i],
  ['brand', /^(?:brand|marke|marque)/i],
] as const;
/** What a word that LABEL found stands for. */
export const labelKind = (label: string) =>
  LABEL_KINDS.find(([, words]) => words.test(label))?.[0] ?? 'code';
/** The number of an article, as shops write it. */
export const CODE =
  /^(?:[A-Z]{0,3}\d{4}\/\d{3}(?:\/\d{2,3}){0,2}|\d{7,13}|[A-Z]{2}\d{4}-\d{3}|[A-Z]{1,4}\d{4,8}[A-Z]?|[A-Z]?\d{2}\/\d{4}[A-Z]?)$/;
