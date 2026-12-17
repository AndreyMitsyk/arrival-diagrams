// WGS84 bounds returned by the Ontario Imagery Web Map Service export.
// Order: west, south, east, north.
export const airportImagery = {
  CYKF: {
    url: new URL('./imagery/cykf.jpg', import.meta.url).href,
    bounds: [-80.60003305785122, 43.319999999999986, -80.15996694214874, 43.579999999999984],
  },
  CYSA: {
    url: new URL('./imagery/cysa.jpg', import.meta.url).href,
    bounds: [-81.15003348681456, 43.28, -80.66996651318543, 43.56],
  },
  CYGD: {
    url: new URL('./imagery/cygd.jpg', import.meta.url).href,
    bounds: [-81.98002028397568, 43.640000000000015, -81.43997971602437, 43.90000000000001],
  },
  CYHS: {
    url: new URL('./imagery/cyhs.jpg', import.meta.url).href,
    bounds: [-81.30005154639176, 44.01499999999999, -80.82994845360825, 44.29999999999999],
  },
  CYTB: {
    url: new URL('./imagery/cytb.jpg', import.meta.url).href,
    bounds: [-81.016999999999982, 42.786000000000001, -80.476999999999975, 43.066000000000003],
  },
  CYVV: {
    url: new URL('./imagery/cyvv.jpg', import.meta.url).href,
    bounds: [-81.379000000000005, 44.604000000000006, -80.838999999999999, 44.884000000000007],
  },
};
