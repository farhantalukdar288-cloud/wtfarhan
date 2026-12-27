import type { NextApiRequest, NextApiResponse } from 'next';

let latestLocation = {
  lat: 23.8103,
  lng: 90.4125,
  label: 'Dhaka, BD',
  area: 'DHAKA · BANGLADESH',
  altitudeMsl: 12,
  updatedAt: new Date().toISOString(),
  isLive: true,
};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'POST') {
    const { lat, lng, label, area, altitudeMsl } = req.body || {};
    if (typeof lat === 'number' && typeof lng === 'number') {
      latestLocation = {
        lat,
        lng,
        label: typeof label === 'string' && label ? label : latestLocation.label,
        area: typeof area === 'string' && area ? area : latestLocation.area,
        altitudeMsl: typeof altitudeMsl === 'number' ? altitudeMsl : latestLocation.altitudeMsl,
        updatedAt: new Date().toISOString(),
        isLive: true,
      };
      return res.status(200).json(latestLocation);
    }
    return res.status(400).json({ error: 'Invalid coordinates' });
  }

  return res.status(200).json(latestLocation);
}
