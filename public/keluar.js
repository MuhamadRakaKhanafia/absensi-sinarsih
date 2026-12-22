const btnKeluar = document.getElementById('btn-keluar');
if (btnKeluar) {
  btnKeluar.addEventListener('click', () => {
    window.close();
    if (history.length > 1) history.back();
    else location.replace('about:blank');
  });
}
