const $ = (id) => document.getElementById(id);
const f = $('f');
const kLat = +f.dataset.lat;
const kLng = +f.dataset.lng;
const radius = +f.dataset.radius;

$('userId').addEventListener('change', (e) => {
  const opt = e.target.selectedOptions[0];
  $('profesi').textContent = (opt && opt.dataset.profesi) ? opt.dataset.profesi : '-';
});

const jarakM = (lat1, lng1, lat2, lng2) => {
  const rad = (x) => (x * Math.PI) / 180;
  const h = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(h));
};

const tolak = (pesan) => {
  $('userId').disabled = true;
  $('b').disabled = true;
  $('msg').textContent = pesan;
  $('msg').style.display = 'block';
  alert(pesan);
};

navigator.geolocation.getCurrentPosition(
  (p) => {
    const lat = p.coords.latitude;
    const lng = p.coords.longitude;
    $('lat').value = lat;
    $('lng').value = lng;
    const jarak = Math.round(jarakM(lat, lng, kLat, kLng));
    if (jarak > radius) {
      $('lok').textContent = `Di luar jangkauan (${jarak} m) — posisi Anda: ${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      tolak('Anda diluar lokasi PT Sinarsih Mukti');
      return;
    }
    $('lok').textContent = `Lokasi sesuai (${jarak} m dari PT Sinarsih Mukti)`;
    $('b').disabled = false;
  },
  () => { tolak('Izinkan akses lokasi untuk absen di PT Sinarsih Mukti.'); },
  { enableHighAccuracy: true, timeout: 15000 }
);
