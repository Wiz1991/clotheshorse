// Countries with their money, so choosing a place settles both.

/** Country and currency, two and three letters. */
const COUNTRY_CURRENCIES = `
  AE:AED AL:ALL AM:AMD AR:ARS AT:EUR AU:AUD AZ:AZN BA:BAM BE:EUR BG:EUR BH:BHD
  BO:BOB BR:BRL CA:CAD CH:CHF CL:CLP CN:CNY CO:COP CR:CRC CY:EUR CZ:CZK DE:EUR
  DK:DKK DO:DOP DZ:DZD EC:USD EE:EUR EG:EGP ES:EUR FI:EUR FR:EUR GB:GBP GE:GEL
  GH:GHS GR:EUR GT:GTQ HK:HKD HR:EUR HU:HUF ID:IDR IE:EUR IL:ILS IN:INR IS:ISK
  IT:EUR JM:JMD JO:JOD JP:JPY KE:KES KR:KRW KW:KWD KZ:KZT LB:LBP LI:CHF LK:LKR
  LT:EUR LU:EUR LV:EUR MA:MAD MC:EUR MD:MDL ME:EUR MK:MKD MT:EUR MU:MUR MX:MXN
  MY:MYR NG:NGN NL:EUR NO:NOK NZ:NZD OM:OMR PA:USD PE:PEN PH:PHP PK:PKR PL:PLN
  PR:USD PT:EUR PY:PYG QA:QAR RO:RON RS:RSD SA:SAR SE:SEK SG:SGD SI:EUR SK:EUR
  SM:EUR SN:XOF TH:THB TN:TND TR:TRY TT:TTD TW:TWD TZ:TZS UA:UAH UG:UGX US:USD
  UY:UYU UZ:UZS VN:VND ZA:ZAR ZM:ZMW
`;
const PAIRS = COUNTRY_CURRENCIES.trim()
  .split(/\s+/)
  .map(pair => pair.split(':') as [country: string, currency: string]);
const CURRENCY_OF = new Map(PAIRS);
const REGION_NAMES = new Intl.DisplayNames('en-GB', { type: 'region' });
const CURRENCY_NAMES = new Intl.DisplayNames('en-GB', { type: 'currency' });

export const currencyOf = (country: string) => CURRENCY_OF.get(country);

/** The code itself when nobody knows it, which `of` throws at. */
function nameOf(names: Intl.DisplayNames, code: string) {
  try {
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}

export const countryName = (code: string) => nameOf(REGION_NAMES, code);
const currencyName = (code: string) => nameOf(CURRENCY_NAMES, code);

/** Each code once, by name. `own` is what the person has, which the list may lack. */
function listByName(codes: string[], findName: (code: string) => string, own?: string) {
  const all = new Set(own ? [...codes, own] : codes);
  return [...all]
    .map((code): [code: string, name: string] => [code, findName(code)])
    .sort(([, one], [, other]) => one.localeCompare(other));
}

export const countries = (own?: string) =>
  listByName(
    PAIRS.map(([country]) => country),
    countryName,
    own,
  );
export const currencies = (own?: string) =>
  listByName(
    PAIRS.map(([, currency]) => currency),
    currencyName,
    own,
  );
