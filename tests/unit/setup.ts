// Most tests look into the store of the owner directly. The two about who may see what (people, security) switch this off again.
import { OWNER, pretend } from '../../server/lib/user.ts';
import { OWNER_EMAIL } from '../fakes/session.ts';
process.env.OWNER_EMAIL = OWNER_EMAIL; for (const k of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'CLOTHESHORSE_SECRET', 'CLOTHESHORSE_URL']) delete process.env[k];
process.env.RATES_URL = 'http://127.0.0.1:9/no-bank'; // the tests about prices bring their own
pretend(OWNER);
