// Every table, once. The parts are in schema/. Change one there, then run `npm run db:generate`: that writes the migration into server/migrations, and Dresser runs it at the next start.
// One database for everybody. Whatever belongs to a person has their user id in its key, and core/user.ts says who that is.
// The columns of a thing have the names of its fields in shared/types.ts; what is itself a list or an object is kept as JSON.
export * from './schema/kinds.ts';
export * from './schema/people.ts';
export * from './schema/pictures.ts';
export * from './schema/running.ts';
export * from './schema/shopping.ts';
export * from './schema/users.ts';
export * from './schema/wardrobe.ts';
