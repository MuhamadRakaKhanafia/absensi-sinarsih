const $ = (id) => document.getElementById(id);
navigator.geolocation.getCurrentPosition(
  (p) => {
    $('lat').value = p.coords.latitude;
    $('lng').value = p.coords.longitude;
    $('lok').textContent = 'Lokasi terdeteksi';
    $('b').disabled = false;
  },
  () => { $('lok').textContent = 'Izinkan akses lokasi, lalu muat ulang halaman.'; },
  { enableHighAccuracy: true, timeout: 15000 }
);