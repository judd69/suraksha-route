# Examples — fictional data only

- `manifest.csv` — import format for the dispatch desk:
  `name,stop,guardian,phone,stop_lat,stop_lon`
  (phone and coordinates optional; coordinates pin the stop geofence).
- `telemetry.csv` — AIS-140/vendor telemetry export shape the analyser
  accepts: `timestamp,lat,lon,speed`.
- `sync-packet.json` — offline sync packet shape devices exchange when
  connectivity is poor.

Every name, number and coordinate here is fictional. Never commit a real
school manifest to this repository.
