import messages from '@/common/messages/en.json';

const { main, collected } = messages.method.sourceGroups;
const { expansion, routes, delays, airports, runways, gates } = messages.method.sources;

const BTS_TABLE = 'https://www.transtats.bts.gov/DL_SelectFields.aspx';
const SEGMENT_TABLE = `${BTS_TABLE}?gnoyr_VQ=FMG&QO_fu146_anzr=Nv4%20Pn44vr45`;
const FAA_LAYERS = 'https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services';

export const SOURCE_GROUPS = [
  {
    ...main,
    sources: [
      { ...expansion, period: 'expansion', href: SEGMENT_TABLE, links: {} },
      { ...routes, period: 'routes', href: SEGMENT_TABLE, links: {} },
      { ...delays, period: 'delays', href: 'https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FGJ&QO_fu146_anzr=b0-gvzr', links: {} },
    ],
  },
  {
    ...collected,
    sources: [
      { ...runways, href: `${FAA_LAYERS}/Runways/FeatureServer/0`, links: { faaAirports: { text: runways.links.faaAirports, href: `${FAA_LAYERS}/US_Airport/FeatureServer/0` } } },
      { ...gates, href: 'https://www.openstreetmap.org/copyright', links: { worcester: { text: gates.links.worcester, href: 'https://en.wikipedia.org/wiki/Worcester_Regional_Airport' } } },
      { ...airports, href: `${BTS_TABLE}?gnoyr_VQ=FLL&QO_fu146_anzr=N8vn6v10%20f722146%20gnoyrf`, links: { census: { text: airports.links.census, href: 'https://www2.census.gov/geo/pdfs/maps-data/maps/reference/us_regdiv.pdf' } } },
    ],
  },
] as const;
