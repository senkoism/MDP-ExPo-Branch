import type { PostType, ProdiTag } from '../types/post';

export const PRODI_LIST: readonly ProdiTag[] = ['SI', 'TE', 'DKV', 'IF', 'MJ', 'AK'];

export const POST_TYPE_OPTIONS: readonly { value: PostType; label: string }[] = [
  { value: 'app', label: 'Aplikasi' },
  { value: 'photo', label: 'Foto' },
  { value: 'video', label: 'Video' },
  { value: 'paper', label: 'Karya Tulis' },
];

export const STRINGS = {
  home: {
    allProdi: 'Semua',
    loadMore: 'Muat lagi',
    emptyTitle: 'Belum ada karya',
    emptyDescription: 'Belum ada karya yang cocok dengan filter prodi ini.',
    resetFilter: 'Reset Filter',
    errorTitle: 'Gagal memuat karya',
    errorDescription: 'Terjadi gangguan saat mengambil daftar karya. Silakan coba lagi.',
    retry: 'Coba lagi',
    sectionProdiLabel: 'Filter Prodi',
  },
  composer: {
    placeholderDefault: 'Bagikan karyamu hari ini...',
    placeholderNamed: (name: string) => `Bagikan karyamu hari ini, ${name}...`,
    lockedNote: 'Unggah karya hanya untuk mahasiswa MDP',
    typeLabels: {
      app: 'Unggah Aplikasi',
      photo: 'Unggah Foto',
      video: 'Unggah Video',
      paper: 'Unggah Karya Tulis',
    },
  },
  modal: {
    title: 'Unggah karya',
    closeLabel: 'Tutup dialog',
    typeLabel: 'Jenis karya',
    fileLabel: 'Unggah berkas / pratinjau',
    fileHint: 'Pilih gambar, video, atau dokumen PDF sesuai jenis karya.',
    titleLabel: 'Judul karya',
    titlePlaceholder: 'Contoh: MDP Campus Navigator',
    titleRequired: 'Judul karya wajib diisi.',
    descLabel: 'Deskripsi',
    descPlaceholder: 'Jelaskan ide utama, fitur, atau proses pembuatan karya...',
    descRequired: 'Deskripsi wajib diisi.',
    aiSuggest: 'Saran AI',
    aiLoading: 'Meminta saran...',
    aiFallbackError: 'Layanan AI sedang tidak tersedia. Anda tetap dapat menulis manual.',
    tagsLabel: 'Tag (pisahkan dengan koma)',
    tagsPlaceholder: 'if, react, iot',
    prodiHint: 'Pilih tag prodi atau tambahkan tag bebas:',
    repoLabel: 'URL Repositori GitHub (opsional, publik saja)',
    repoPlaceholder: 'https://github.com/username/repo',
    repoInvalid: 'URL repositori harus berupa tautan GitHub publik yang valid.',
    collabLabel: 'Kolaborator internal (opsional)',
    cancel: 'Batal',
    submit: 'Unggah',
    submitting: 'Mengunggah...',
    uploadSuccess: 'Karya berhasil diunggah',
    uploadError: 'Gagal mengunggah karya. Silakan coba lagi.',
  },
  loginPrompt: {
    title: 'Masuk untuk berinteraksi',
    description:
      'Masuk atau daftar akun terlebih dahulu untuk menyukai, berkomentar, membagikan, menyimpan, atau mengunggah karya.',
    login: 'Masuk',
    register: 'Daftar',
    cancel: 'Nanti saja',
  },
  postCard: {
    likeLabel: (title: string) => `Suka ${title}`,
    commentLabel: (title: string) => `Komentar ${title}`,
    shareLabel: (title: string) => `Bagikan ${title}`,
    saveLabel: (title: string) => `Simpan ${title}`,
    linkCopied: 'Tautan disalin',
    copyFailed: 'Salin tautan gagal. Salin manual dari bilah alamat.',
    savedToast: 'Karya disimpan',
    unsavedToast: 'Dihapus dari tersimpan',
  },
} as const;

