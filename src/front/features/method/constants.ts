import messages from '@/common/messages/en.json';

const { traffic, routes, delays, airports, runways, runwayAirports, gates, regions, worcester } = messages.method.sources;

const BTS_TABLE = 'https://www.transtats.bts.gov/DL_SelectFields.aspx';
const FAA_LAYERS = 'https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services';

export const SOURCES = [
  { ...traffic, period: 'traffic', href: 'https://data.bts.gov/d/r495-tyji' },
  { ...routes, period: 'routes', href: `${BTS_TABLE}?gnoyr_VQ=FMG&QO_fu146_anzr=Nv4%20Pn44vr45` },
  { ...delays, period: 'delays', href: 'https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FGJ&QO_fu146_anzr=b0-gvzr' },
  { ...airports, href: `${BTS_TABLE}?gnoyr_VQ=FLL&QO_fu146_anzr=N8vn6v10%20f722146%20gnoyrf` },
  { ...runways, href: `${FAA_LAYERS}/Runways/FeatureServer/0` },
  { ...runwayAirports, href: `${FAA_LAYERS}/US_Airport/FeatureServer/0` },
  { ...gates, href: 'https://www.openstreetmap.org/copyright' },
  { ...regions, href: 'https://www2.census.gov/geo/pdfs/maps-data/maps/reference/us_regdiv.pdf' },
  { ...worcester, href: 'https://en.wikipedia.org/wiki/Worcester_Regional_Airport' },
] as const;
