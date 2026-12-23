/**
 * The data files that rarely change, validated on import. For the build, the poll updater and the
 * tests only: importing this in a component would ship zod and the 2024 results to the browser.
 */
import baselineJson from '../data/baseline-2024.json';
import partiesJson from '../data/parties.json';
import { BaselineSchema, PartiesSchema } from './schema';

export const parties = PartiesSchema.parse(partiesJson);
export const constituencies = Object.values(BaselineSchema.parse(baselineJson).constituencies);
