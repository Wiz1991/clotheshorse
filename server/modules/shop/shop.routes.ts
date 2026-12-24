// Clothes that are not owned yet: finds from a search, and prices being watched.
import type { Module } from '../../core/context.ts';
import { findsRoutes } from './finds.routes.ts';
import { shopJobs } from './shop.jobs.ts';
import { watchRoutes } from './watches.routes.ts';

export const deals: Module = dresser => {
  shopJobs(dresser);
  findsRoutes(dresser);
  watchRoutes(dresser);
};
