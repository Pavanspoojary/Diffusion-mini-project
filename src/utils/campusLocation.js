/**
 * Campus Geofence Verification for SMVITM Bantakal
 * Coordinates resolved from https://maps.app.goo.gl/Mn39yG3KSJ3LEN9aA
 */

export const SMVITM_CAMPUS_COORDS = {
  latitude: 13.2545952,
  longitude: 74.7850731
};

export const SMVITM_CAMPUS_RADIUS_METERS = 450;
export const SMVITM_MAPS_URL = 'https://maps.app.goo.gl/sTzjJ28Be23a1Scd8';
export const SMVITM_CAMPUS_LABEL = 'SMVITM Campus, Bantakal';

const EARTH_RADIUS_METERS = 6371000;

export function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

export function formatDistanceLabel(meters) {
  if (!Number.isFinite(meters)) return '';
  if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`;
  return `${Math.round(meters)} m`;
}

export function evaluateCampusGeofence(coords, radiusMeters = SMVITM_CAMPUS_RADIUS_METERS) {
  const lat = Number(coords?.latitude);
  const lng = Number(coords?.longitude);
  const accuracy = Number(coords?.accuracy);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return {
      insideCampus: false,
      distanceMeters: Infinity,
      formattedDistance: 'unknown',
      reason: 'Could not read valid GPS coordinates from this device.'
    };
  }

  const distanceMeters = calculateDistanceMeters(
    lat,
    lng,
    SMVITM_CAMPUS_COORDS.latitude,
    SMVITM_CAMPUS_COORDS.longitude
  );

  // Reject wildly inaccurate coarse IP/cell fixes (> 1500m accuracy) so off-campus devices cannot spoof via coarse geolocation.
  if (Number.isFinite(accuracy) && accuracy > 1500) {
    return {
      insideCampus: false,
      distanceMeters,
      formattedDistance: formatDistanceLabel(distanceMeters),
      reason: `Location accuracy is too low (${Math.round(accuracy)} m). Enable precise GPS on your device inside SMVITM campus.`
    };
  }

  const accuracyBuffer = Number.isFinite(accuracy) && accuracy > 0 ? Math.min(accuracy, 100) : 0;
  const insideCampus = distanceMeters <= radiusMeters + accuracyBuffer;

  return {
    insideCampus,
    distanceMeters,
    formattedDistance: formatDistanceLabel(distanceMeters),
    reason: insideCampus
      ? null
      : `You are ${formatDistanceLabel(distanceMeters)} away from SMVITM campus. Check-in and check-out are only allowed within campus.`
  };
}

export function verifyCampusGeofence() {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({
        insideCampus: false,
        distanceMeters: Infinity,
        formattedDistance: 'unavailable',
        reason: 'Location services are not supported by this browser. Use a GPS-enabled device on SMVITM campus.'
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const result = evaluateCampusGeofence(position.coords);
        resolve({
          ...result,
          coords: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          }
        });
      },
      (err) => {
        let reason = 'Unable to verify campus location.';
        if (err?.code === 1) {
          reason = 'Location permission denied. Allow location access in browser settings to verify you are on SMVITM campus.';
        } else if (err?.code === 2) {
          reason = 'GPS position unavailable. Turn on device Location/GPS and try again inside SMVITM campus.';
        } else if (err?.code === 3) {
          reason = 'Location request timed out. Move to an open area or enable high-accuracy GPS on campus.';
        }
        resolve({
          insideCampus: false,
          distanceMeters: Infinity,
          formattedDistance: 'unavailable',
          reason
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  });
}
