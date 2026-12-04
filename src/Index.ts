// Mengimpor modul readline agar program bisa menerima input dari user lewat terminal
import * as readline from "readline";

// Membuat interface input-output untuk membaca dan menampilkan data di console
const r1 = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Aturan umum yang dipakai dalam perhitungan nilai
const TotalPertemuan: number = 8; // total pertemuan yang ada
const BatasHadir: number = 80; // presentase minimal kehadiran agar masuk kategori tertentu

// Struktur data satu mahasiswa (property sama seperti yang dipakai di kode sebelumnya)
interface Mahasiswa {
  id: string; // NIM
  nama: string;
  tugas: number;
  uts: number;
  uas: number;
  hadir: number;
  remidi: number;
  aktif: boolean;
  nilaiAkhir: number; // hasil perhitungan otomatis
  huruf: string; // hasil perhitungan otomatis
  lulus: boolean; // hasil perhitungan otomatis
  catatan: string; // hasil perhitungan otomatis
}

// Data yang diinput user (belum ada hasil perhitungan)
interface InputMahasiswa {
  nama: string;
  tugas: number;
  uts: number;
  uas: number;
  hadir: number;
  remidi: number;
  aktif: boolean;
}

// Hasil penentuan status kelulusan
interface Status {
  lulus: boolean;
  catatan: string;
}

// ===================== INPUT TERMINAL =====================
// Input dibaca per baris lewat antrian agar bisa dipakai di dalam async/await.
// Dengan cara ini pertanyaan tetap berurutan seperti versi callback sebelumnya.
const Antrian: string[] = [];
const Penunggu: ((Baris: string) => void)[] = [];
let InputSelesai: boolean = false;

r1.on("line", (Baris: string) => {
  const Menunggu = Penunggu.shift();
  if (Menunggu) {
    Menunggu(Baris);
  } else {
    Antrian.push(Baris);
  }
});

r1.on("close", () => {
  // Jika input habis, semua pertanyaan yang menunggu dijawab "0" agar program berhenti
  InputSelesai = true;
  while (Penunggu.length > 0) {
    const Menunggu = Penunggu.shift();
    if (Menunggu) Menunggu("0");
  }
});

// Menampilkan pertanyaan lalu menunggu satu baris jawaban dari user
function Tanya(Pertanyaan: string): Promise<string> {
  process.stdout.write(Pertanyaan);
  return new Promise<string>((Selesai) => {
    const Jawab = (Baris: string): void => {
      // Jika input berasal dari file/pipe (bukan keyboard), jawaban ikut ditampilkan
      if (!process.stdin.isTTY) console.log(Baris);
      Selesai(Baris);
    };
    const Baris = Antrian.shift();
    if (Baris !== undefined) {
      Jawab(Baris);
    } else if (InputSelesai) {
      Jawab("0");
    } else {
      Penunggu.push(Jawab);
    }
  });
}

// Mengubah teks menjadi angka; teks kosong dianggap tidak valid (NaN)
function keAngka(Teks: string): number {
  return Teks.trim() === "" ? NaN : Number(Teks);
}

// ===================== FUNGSI PERHITUNGAN =====================
// Menghitung persentase kehadiran dari jumlah yang hadir terhadap total pertemuan
function hitungKehadiran(Hadir: number): number {
  let Persen: number = Hadir;
  Persen /= TotalPertemuan;
  Persen *= 100;
  return Persen;
}

// Rumus nilai akhir berdasarkan bobot: kehadiran, tugas, UTS, dan UAS
function hitungNilaiAkhir(Tugas: number, UTS: number, UAS: number, Hadir: number, Aktif: boolean): number {
  const Kehadiran: number = hitungKehadiran(Hadir);
  let Nilai: number = Kehadiran * 0.5;
  Nilai += Tugas * 0.2;
  Nilai += UTS * 0.15;
  Nilai += UAS * 0.15;

  // Jika mahasiswa aktif dan hadir sangat tinggi, nilai ditambah
  if (Aktif && Kehadiran >= 90) {
    Nilai += 2;
  } else if (!Aktif && Kehadiran < BatasHadir) {
    // Jika tidak aktif dan kehadiran kurang, nilai dikurangi
    Nilai -= 5;
  }
  return Nilai;
}
// Menentukan huruf berdasarkan nilai akhir
function tentukanHuruf(Nilai: number): string {
  let Huruf: string = "E"; // default jika nilai di bawah 50
  if (Nilai >= 80) {
    Huruf = "A";
  } else if (Nilai >= 70) {
    Huruf = "B";
  } else if (Nilai >= 60) {
    Huruf = "C";
  } else if (Nilai >= 50) {
    Huruf = "D";
  }
  return Huruf;
}
// Menentukan apakah mahasiswa lulus atau tidak serta catatan khusus
function tentukanStatus(Huruf: string, Kehadiran: number, UAS: number, Remedi: number): Status {
  let Lulus: boolean = false;
  let Catatan: string = "";

  switch (Huruf) {
    case "A":
      Lulus = true;
      Catatan = "Sangat Baik";
      break;
    case "B":
      Lulus = true;
      Catatan = "Baik";
      break;
    case "C":
      Lulus = true;
      Catatan = "Cukup";
      break;
    case "D":
      // Jika nilai D, perlu pengecekan tambahan untuk remidi
      if (Kehadiran >= BatasHadir) {
        if (UAS >= 40) {
          switch (Remedi) {
            case 0: Catatan = "Berhak remidi pertama."; break;
            case 1: Catatan = "Berhak remidi kedua."; break;
            case 2: Catatan = "Berhak remidi terakhir."; break;
            default: Catatan = "remidi habis, wajib mengulang."; break;
          }
        } else {
          Catatan = "Nilai UAS terlalu rendah, tidak berhak remidi.";
        }
      } else {
        Catatan = "Kehadiran kurang, tidak berhak remedi.";
      }
      break;
    default:
      Catatan = "Wajib mengulang mata kuliah.";
      break;
  }
  return { lulus: Lulus, catatan: Catatan };
}
// Validasi input: jika ada angka yang tidak valid atau melebihi range, kembalikan false
function validasiInput(Tugas: number, UTS: number, UAS: number, Hadir: number, Remedi: number): boolean {
  if (isNaN(Tugas + UTS + UAS + Hadir + Remedi) || Tugas < 0 || Tugas > 100 ||
    UTS < 0 || UTS > 100 || UAS < 0 || UAS > 100 || Hadir < 0 || Hadir > TotalPertemuan || Remedi < 0) {
    return false;
  }
  return true;
}
// Membentuk objek Mahasiswa lengkap beserta hasil perhitungannya
function buatMahasiswa(Id: string, Data: InputMahasiswa): Mahasiswa {
  const Kehadiran: number = hitungKehadiran(Data.hadir);
  const NilaiAkhir: number = hitungNilaiAkhir(Data.tugas, Data.uts, Data.uas, Data.hadir, Data.aktif);
  const Huruf: string = tentukanHuruf(NilaiAkhir);
  const Status: Status = tentukanStatus(Huruf, Kehadiran, Data.uas, Data.remidi);
  return {
    id: Id,
    nama: Data.nama,
    tugas: Data.tugas,
    uts: Data.uts,
    uas: Data.uas,
    hadir: Data.hadir,
    remidi: Data.remidi,
    aktif: Data.aktif,
    nilaiAkhir: NilaiAkhir,
    huruf: Huruf,
    lulus: Status.lulus,
    catatan: Status.catatan,
  };
}
// ===================== DATA AWAL (SEED) =====================
const dataMahasiswa: Mahasiswa[] = [
  buatMahasiswa("263140707111001", { nama: "Andi Pratama", tugas: 85, uts: 80, uas: 90, hadir: 8, remidi: 0, aktif: true }),
  buatMahasiswa("263140707111002", { nama: "Budi Santoso", tugas: 70, uts: 65, uas: 60, hadir: 7, remidi: 0, aktif: false }),
  buatMahasiswa("263140707111003", { nama: "Citra Lestari", tugas: 60, uts: 50, uas: 45, hadir: 6, remidi: 0, aktif: false }),
  buatMahasiswa("263140707111004", { nama: "Dewi Anggraini", tugas: 20, uts: 30, uas: 40, hadir: 7, remidi: 1, aktif: false }),
  buatMahasiswa("263140707111005", { nama: "Eko Saputra", tugas: 10, uts: 10, uas: 10, hadir: 4, remidi: 0, aktif: false }),
];

// ===================== FUNGSI TAMPILAN =====================
// Menampilkan seluruh data satu mahasiswa
function tampilDetail(M: Mahasiswa): void {
  console.log(`NIM            : ${M.id}`);
  console.log(`Nama           : ${M.nama}`);
  console.log(`Tugas/UTS/UAS  : ${M.tugas} / ${M.uts} / ${M.uas}`);
  console.log(`Hadir          : ${M.hadir}/${TotalPertemuan} (${hitungKehadiran(M.hadir).toFixed(1)}%)`);
  console.log(`Remidi diambil : ${M.remidi} | Aktif: ${M.aktif ? "iya" : "tidak"}`);
  console.log(`Nilai Akhir    : ${M.nilaiAkhir.toFixed(2)} | Huruf: ${M.huruf}`);
  console.log(`Status         : ${M.lulus ? "Lulus" : "Tidak Lulus"} | Catatan: ${M.catatan}`);
}

// Menampilkan ringkasan satu mahasiswa dalam satu baris
function tampilBaris(M: Mahasiswa): void {
  console.log(`${M.id} | ${M.nama} | Nilai: ${M.nilaiAkhir.toFixed(2)} | ${M.huruf} | ${M.lulus ? "Lulus" : "Tidak Lulus"}`);
}
// Menampilkan statistik kelas dari seluruh data
function statistikKelas(): void {
  let Total: number = 0;
  let JumlahLulus: number = 0;
  let Tertinggi: Mahasiswa = dataMahasiswa[0]!;

  for (const M of dataMahasiswa) {
    Total += M.nilaiAkhir;
    if (M.lulus) JumlahLulus++;
    if (M.nilaiAkhir > Tertinggi.nilaiAkhir) Tertinggi = M;
  }

  console.log(`Rata-rata nilai akhir : ${(Total / dataMahasiswa.length).toFixed(2)}`);
  console.log(`Lulus / Tidak Lulus   : ${JumlahLulus} / ${dataMahasiswa.length - JumlahLulus}`);
  console.log(`Nilai tertinggi       : ${Tertinggi.nama} (${Tertinggi.nilaiAkhir.toFixed(2)})`);
}

// ===================== FITUR CRUD =====================
// Meminta data mahasiswa dari user; mengembalikan null jika input tidak valid
async function inputData(): Promise<InputMahasiswa | null> {
  const Nama: string = (await Tanya("Nama mahasiswa: ")).trim();
  const Tugas: number = keAngka(await Tanya("Nilai Tugas (0-100): "));
  const UTS: number = keAngka(await Tanya("Nilai UTS (0-100): "));
  const UAS: number = keAngka(await Tanya("Nilai UAS (0-100): "));
  const Hadir: number = keAngka(await Tanya("Pertemuan hadir (0-8): "));
  const Remedi: number = keAngka(await Tanya("Jumlah remidi yang sudah diambil: "));
  // Mengubah jawaban user menjadi boolean agar mudah diproses
  const Aktif: boolean = (await Tanya("Aktif di kelas? (iya/tidak): ")).trim().toLowerCase() === "iya";

  if (Nama === "" || !validasiInput(Tugas, UTS, UAS, Hadir, Remedi)) {
    return null;
  }
  return { nama: Nama, tugas: Tugas, uts: UTS, uas: UAS, hadir: Hadir, remidi: Remedi, aktif: Aktif };
}
// CREATE: menambah data mahasiswa baru
async function tambahData(): Promise<void> {
  const Id: string = (await Tanya("NIM: ")).trim();
  if (Id === "") {
    console.log("Input tidak valid");
    return;
  }
  // Cek NIM duplikat
  if (dataMahasiswa.find((M) => M.id === Id)) {
    console.log("NIM sudah terdaftar");
    return;
  }

  const Data = await inputData();
  if (Data === null) {
    console.log("Input tidak valid");
    return;
  }

  const Baru: Mahasiswa = buatMahasiswa(Id, Data);
  dataMahasiswa.push(Baru);
  console.log("\nData berhasil ditambahkan.");
  tampilDetail(Baru);
}

// READ: menampilkan seluruh data
function tampilSemuaData(): void {
  if (dataMahasiswa.length === 0) {
    console.log("Belum ada data");
    return;
  }
  console.log("\n=== DAFTAR MAHASISWA ===");
  for (let i = 0; i < dataMahasiswa.length; i++) {
    const mahasiswa = dataMahasiswa[i]!;
    console.log(`${i + 1}. ${mahasiswa.id} | ${mahasiswa.nama} | Nilai: ${mahasiswa.nilaiAkhir.toFixed(2)} | ${mahasiswa.huruf} | ${mahasiswa.lulus ? "Lulus" : "Tidak Lulus"}`);
    // Garis pemisah setiap 5 data
    if ((i + 1) % 5 === 0 && i + 1 < dataMahasiswa.length) {
      console.log("-----");
    }
  }
  console.log("\n=== STATISTIK KELAS ===");
  statistikKelas();
}

// READ: menampilkan detail satu mahasiswa berdasarkan NIM
async function detailData(): Promise<void> {
  const Id: string = (await Tanya("Masukkan NIM: ")).trim();
  const Ketemu = dataMahasiswa.find((M) => M.id === Id);
  if (Ketemu) {
    console.log("");
    tampilDetail(Ketemu);
  } else {
    console.log("Data tidak ditemukan");
  }
}

// UPDATE: mengubah data mahasiswa berdasarkan NIM
async function ubahData(): Promise<void> {
  const Id: string = (await Tanya("Masukkan NIM yang akan diubah: ")).trim();
  const Posisi: number = dataMahasiswa.findIndex((M) => M.id === Id);
  if (Posisi === -1) {
    console.log("Data tidak ditemukan");
    return;
  }

  console.log("\nData lama:");
  tampilDetail(dataMahasiswa[Posisi]!);
  console.log("\nMasukkan data baru:");

  const Data = await inputData();
  if (Data === null) {
    console.log("Input tidak valid, data lama tidak diubah");
    return;
  }

  dataMahasiswa[Posisi] = buatMahasiswa(Id, Data);
  console.log("\nData berhasil diubah.");
  tampilDetail(dataMahasiswa[Posisi]);
}

// DELETE: menghapus data mahasiswa berdasarkan NIM dengan konfirmasi
async function hapusData(): Promise<void> {
  const Id: string = (await Tanya("Masukkan NIM yang akan dihapus: ")).trim();
  const Posisi: number = dataMahasiswa.findIndex((M) => M.id === Id);
  if (Posisi === -1) {
    console.log("Data tidak ditemukan");
    return;
  }
  
  console.log("\nData yang akan dihapus:");
  tampilDetail(dataMahasiswa[Posisi]!);

  const Konfirmasi: string = (await Tanya("Yakin hapus? (Y/N): ")).trim().toUpperCase();
  if (Konfirmasi === "Y") {
    dataMahasiswa.splice(Posisi, 1);
    console.log("Data berhasil dihapus.");
  } else {
    console.log("Penghapusan dibatalkan.");
  }
}

// Daftar pilihan filter tambahan yang diterima fitur Search (huruf kecil semua)
const DaftarFilter: string[] = ["semua", "a", "b", "c", "d", "e", "lulus", "tidak lulus"];

// Memeriksa apakah pilihan filter yang diketik pengguna termasuk daftar yang valid
function filterValid(Filter: string): boolean {
  return DaftarFilter.includes(Filter);

}
// Memeriksa apakah satu mahasiswa cocok dengan filter tambahan
function cocokFilter(M: Mahasiswa, Filter: string): boolean {
  // Filter "semua": seluruh data lolos tanpa syarat tambahan
  if (Filter === "semua") {
    return true;
  }
  // Filter status kelulusan
  if (Filter === "lulus") {
    return M.lulus;
  }
  if (Filter === "tidak lulus") {
    return !M.lulus;
  }
  // Selain itu dianggap filter huruf mutu (A sampai E)
  return M.huruf.toLowerCase() === Filter;
}

// SEARCH: mencari data berdasarkan kata kunci nama dan filter tambahan
async function cariData(): Promise<void> {
  const Kata: string = (await Tanya("Kata kunci nama: ")).trim().toLowerCase();
  const Filter: string = (await Tanya("Filter (semua/A/B/C/D/E/lulus/tidak lulus): ")).trim().toLowerCase();
  if (!filterValid(Filter)) {
    console.log("Filter tidak valid. Pilih: semua/A/B/C/D/E/lulus/tidak lulus");
    return;
  }
  const Hasil: Mahasiswa[] = dataMahasiswa.filter(
    (M) => M.nama.toLowerCase().includes(Kata) && cocokFilter(M, Filter)
  );

  if (Hasil.length === 0) {
    console.log("Tidak ada data yang cocok");
    return;
  }
  console.log(`\nDitemukan ${Hasil.length} data:`);
  Hasil.forEach((M) => tampilBaris(M));
}


// ===================== MENU UTAMA =====================
function tampilMenu(): void {
  console.log("\n===== SISTEM MANAJEMEN NILAI MAHASISWA =====");
  console.log("1. Tambah Data");
  console.log("2. Tampilkan Semua");
  console.log("3. Detail by ID");
  console.log("4. Ubah Data");
  console.log("5. Hapus Data");
  console.log("6. Cari Data");
  console.log("0. Keluar");
}

async function mainMenu(): Promise<void> {
  let Pilihan: number;

  // Menu diulang terus sampai user memilih 0 (keluar)
  do {
    tampilMenu();
    Pilihan = keAngka(await Tanya("Pilih menu: "));

        // Memilih aksi sesuai angka menu yang dimasukkan pengguna
    switch (Pilihan) {
      // Fitur Create akan dibuat di Progress 3
      case 1:
        console.log("Fitur Tambah Data tersedia di progress selanjutnya.");
        break;
      // Fitur Read (tampil semua) akan dibuat di Progress 4
      case 2:
        console.log("Fitur Tampilkan Semua tersedia di progress selanjutnya.");
        break;
      // Fitur Read (detail by ID) akan dibuat di Progress 4
      case 3:
        console.log("Fitur Detail by ID tersedia di progress selanjutnya.");
        break;
      // Fitur Update akan dibuat di Progress 5
      case 4:
        console.log("Fitur Ubah Data tersedia di progress selanjutnya.");
        break;
      // Fitur Delete akan dibuat di Progress 5
      case 5:
        console.log("Fitur Hapus Data tersedia di progress selanjutnya.");
        break;
      // Fitur Search akan dibuat di Progress 6
      case 6:
        console.log("Fitur Cari Data tersedia di progress selanjutnya.");
        break;
      // Pilihan 0 menghentikan perulangan menu
      case 0:
        console.log("Terima kasih, program selesai.");
        break;
      // Angka lain atau input bukan angka dianggap tidak valid
      default:
        console.log("Menu tidak valid");
        break;
    }
  } while (Pilihan !== 0);

  r1.close();
}

mainMenu();