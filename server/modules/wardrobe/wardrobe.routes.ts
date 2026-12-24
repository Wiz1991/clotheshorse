// The daily loop: garments, wearing, coming home, laundry, plans, trips, settings. Each subject has a file of its own.
import type { Module } from '../../core/context.ts';
import { addGarmentRoutes } from './garments.routes.ts';
import { addLaundryRoutes } from './laundry.routes.ts';
import { addLiveEvents } from './live-events.routes.ts';
import { addPictureRoutes } from './picture-files.routes.ts';
import { addPlanRoutes } from './plans.routes.ts';
import { addSampleRoutes } from './sample.routes.ts';
import { addSettingsRoutes } from './settings.routes.ts';
import { addStateRoutes } from './state.routes.ts';
import { addTripRoutes } from './trips.routes.ts';
import { addWearingRoutes } from './wearing.routes.ts';

export const core: Module = dresser => {
  addStateRoutes(dresser);
  addLiveEvents(dresser);
  addPictureRoutes(dresser);
  addGarmentRoutes(dresser);
  addWearingRoutes(dresser);
  addLaundryRoutes(dresser);
  addPlanRoutes(dresser);
  addTripRoutes(dresser);
  addSettingsRoutes(dresser);
  addSampleRoutes(dresser);
};
