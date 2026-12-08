import {getDatabase} from '@netlify/database';
import {createHandler} from '../lib/discipline-records.mjs';
export default createHandler({database:getDatabase});
