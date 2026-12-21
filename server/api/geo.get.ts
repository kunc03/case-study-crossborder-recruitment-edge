import { defineEventHandler } from 'h3';

export default defineEventHandler(() => {
  return {
    country_code: 'JP',
    country: 'Japan',
    city: 'Tokyo',
    timezone: 'Asia/Tokyo',
    source: 'kakehashi-local-geo',
  };
});
