// Countries with their money, so choosing a place settles both.
const MAP = 'AE:AED AL:ALL AM:AMD AR:ARS AT:EUR AU:AUD AZ:AZN BA:BAM BE:EUR BG:EUR BH:BHD BO:BOB BR:BRL CA:CAD CH:CHF CL:CLP CN:CNY CO:COP CR:CRC CY:EUR CZ:CZK DE:EUR DK:DKK DO:DOP DZ:DZD EC:USD EE:EUR EG:EGP ES:EUR FI:EUR FR:EUR GB:GBP GE:GEL GH:GHS GR:EUR GT:GTQ HK:HKD HR:EUR HU:HUF ID:IDR IE:EUR IL:ILS IN:INR IS:ISK IT:EUR JM:JMD JO:JOD JP:JPY KE:KES KR:KRW KW:KWD KZ:KZT LB:LBP LI:CHF LK:LKR LT:EUR LU:EUR LV:EUR MA:MAD MC:EUR MD:MDL ME:EUR MK:MKD MT:EUR MU:MUR MX:MXN MY:MYR NG:NGN NL:EUR NO:NOK NZ:NZD OM:OMR PA:USD PE:PEN PH:PHP PK:PKR PL:PLN PR:USD PT:EUR PY:PYG QA:QAR RO:RON RS:RSD SA:SAR SE:SEK SG:SGD SI:EUR SK:EUR SM:EUR SN:XOF TH:THB TN:TND TR:TRY TT:TTD TW:TWD TZ:TZS UA:UAH UG:UGX US:USD UY:UYU UZ:UZS VN:VND ZA:ZAR ZM:ZMW';
const PAIRS = MAP.split(' ').map(x => x.split(':') as [string, string]), OF = new Map(PAIRS), region = new Intl.DisplayNames('en-GB', { type: 'region' }), coin = new Intl.DisplayNames('en-GB', { type: 'currency' });
export const currencyOf = (country: string) => OF.get(country);
const sorted = (a: string[], name: (c: string) => string, own?: string) => [...new Set(own ? [...a, own] : a)].map(c => [c, name(c)] as [string, string]).sort((a, b) => a[1].localeCompare(b[1]));
const nameOf = (d: Intl.DisplayNames, c: string) => { try { return d.of(c) ?? c; } catch { return c; } };
export const countryName = (c: string) => nameOf(region, c);
export const countries = (own?: string) => sorted(PAIRS.map(p => p[0]), countryName, own);
export const currencies = (own?: string) => sorted(PAIRS.map(p => p[1]), c => nameOf(coin, c), own);
