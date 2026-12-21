const live = document.getElementById('live');
const socket = io();
socket.on('connect', () => { live.textContent = 'Live: tersambung'; });
socket.on('disconnect', () => { live.textContent = 'Live: terputus'; });
socket.on('connect_error', () => { live.textContent = 'Live: gagal, login ulang'; });

let t;
socket.on('absen:baru', () => {
  clearTimeout(t);
  t = setTimeout(async () => {
    const html = await (await fetch(location.href)).text();
    const baru = new DOMParser().parseFromString(html, 'text/html').getElementById('rows');
    if (baru) document.getElementById('rows').replaceWith(baru);
  }, 300);
});