// Everything that comes from outside: shop links and codes, order emails, receipts, size charts.
import type { Module } from '../../core/context.ts';
import { importJobs } from './imports.jobs.ts';
import { lookupRoutes } from './lookup.routes.ts';
import { mailRoutes } from './mail.routes.ts';
import { receiptRoutes } from './receipts.routes.ts';
import { sizeChartRoutes } from './size-chart.routes.ts';

export const imports: Module = dresser => {
  importJobs(dresser);
  lookupRoutes(dresser);
  receiptRoutes(dresser);
  mailRoutes(dresser);
  sizeChartRoutes(dresser);
};
