const form = document.getElementById('form-karyawan');
const selEdit = document.getElementById('edit-id');
const nama = document.getElementById('f-nama');
const profesi = document.getElementById('f-profesi');
const warna = document.getElementById('f-warna');
const gaji = document.getElementById('f-gaji');
const btnSubmit = document.getElementById('btn-submit');
const btnEdit = document.getElementById('btn-edit');

let modeEdit = false;

const resetForm = () => {
  modeEdit = false;
  form.action = '/admin/karyawan';
  selEdit.hidden = true;
  selEdit.required = false;
  selEdit.value = '';
  nama.value = '';
  profesi.value = '';
  warna.value = '';
  gaji.value = '';
  btnSubmit.textContent = 'Tambah';
  btnEdit.textContent = 'Edit';
};

btnEdit.addEventListener('click', () => {
  if (modeEdit) return resetForm();
  modeEdit = true;
  selEdit.hidden = false;
  selEdit.required = true;
  btnSubmit.textContent = 'Simpan Edit';
  btnEdit.textContent = 'Batal';
});

selEdit.addEventListener('change', () => {
  const opt = selEdit.selectedOptions[0];
  if (!opt || !opt.value) return;
  form.action = `/admin/karyawan/${opt.value}/ubah`;
  nama.value = opt.dataset.nama || '';
  profesi.value = opt.dataset.profesi || '';
  warna.value = opt.dataset.warna || '';
  gaji.value = opt.dataset.gaji || '0';
});
