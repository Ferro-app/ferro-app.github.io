# Ferro: el plugin de GPS en segon pla fa servir la ubicacio "fused" d'Android,
# que suavitza les corbes i escurça la distancia (~9% en un trail de proves).
# Amb distanceFilter < 0, Ferro demana el GPS cru (LocationManager.GPS_PROVIDER).
import sys,re
p=sys.argv[1];s=open(p).read()
if 'FERRO_RAW_GPS' in s: sys.exit(0)
def rep(o,n):
    global s
    assert s.count(o)==1,o[:60]; s=s.replace(o,n)
rep("        public Notification backgroundNotification;\n    }",
    "        public Notification backgroundNotification;\n        public android.location.LocationManager lm; // FERRO_RAW_GPS\n        public android.location.LocationListener ll;\n    }")
rep("""        for (Watcher watcher : watchers) {
            watcher.client.removeLocationUpdates(watcher.locationCallback);
        }""","""        for (Watcher watcher : watchers) {
            watcher.client.removeLocationUpdates(watcher.locationCallback);
            if (watcher.lm != null) watcher.lm.removeUpdates(watcher.ll);
        }""")
rep("""                    watcher.client.removeLocationUpdates(watcher.locationCallback);
                    watchers.remove(watcher);""","""                    watcher.client.removeLocationUpdates(watcher.locationCallback);
                    if (watcher.lm != null) watcher.lm.removeUpdates(watcher.ll);
                    watchers.remove(watcher);""")
rep("            locationRequest.setSmallestDisplacement(distanceFilter);",
    "            final boolean rawGps = distanceFilter < 0;\n            locationRequest.setSmallestDisplacement(Math.max(0f, distanceFilter));")
rep("""            try {
                watcher.client.requestLocationUpdates(""","""            android.location.LocationManager lm = rawGps ? (android.location.LocationManager) getSystemService(LOCATION_SERVICE) : null;
            if (lm != null) {
                try {
                    if (lm.isProviderEnabled(android.location.LocationManager.GPS_PROVIDER)) {
                        final String wid = id;
                        android.location.LocationListener ll = new android.location.LocationListener() {
                            @Override
                            public void onLocationChanged(Location location) {
                                Intent intent = new Intent(ACTION_BROADCAST);
                                intent.putExtra("location", location);
                                intent.putExtra("id", wid);
                                LocalBroadcastManager.getInstance(getApplicationContext()).sendBroadcast(intent);
                            }
                            @Override public void onStatusChanged(String provider, int status, android.os.Bundle extras) {}
                            @Override public void onProviderEnabled(String provider) {}
                            @Override public void onProviderDisabled(String provider) {}
                        };
                        lm.requestLocationUpdates(android.location.LocationManager.GPS_PROVIDER, 1000, 0f, ll, android.os.Looper.getMainLooper());
                        watcher.lm = lm;
                        watcher.ll = ll;
                    }
                } catch (Exception e) {
                    Logger.error("Raw GPS failed, using fused", e);
                    watcher.lm = null;
                }
            }
            if (watcher.lm == null) try {
                watcher.client.requestLocationUpdates(""")
open(p,'w').write(s)
print('patched')
