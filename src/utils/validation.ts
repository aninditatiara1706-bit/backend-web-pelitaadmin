import { z } from 'zod';

export const idSchema = z.string().cuid();

export const roleSchema = z.enum(['ADMIN', 'KADER']);

export const kategoriSchema = z.enum([
  'BALITA',
  'IBU_HAMIL',
  'LANSIA',
]);

export const jenisKelaminSchema = z.enum([
  'LAKI_LAKI',
  'PEREMPUAN',
]);

export const statusJadwalSchema = z.enum([
  'MENDATANG',
  'BERJALAN',
  'SELESAI',
]);

export const statusAntreanSchema = z.enum([
  'MENUNGGU',
  'DIPERIKSA',
  'SELESAI',
  'BATAL',
]);

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const periodSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

export const searchSchema = z.string().trim().max(100).optional();

export const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  telepon: z.string().trim().max(20).optional(),
  email: z.string().email().max(254),
  password: z.string().min(6).max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string()
    .min(8, 'Kata sandi minimal 8 karakter')
    .max(128)
    .regex(/[a-zA-Z]/, 'Kata sandi harus mengandung huruf')
    .regex(/[0-9]/, 'Kata sandi harus mengandung angka'),
});

export const pesertaCreateSchema = z.object({
  nik: z.string().regex(/^\d{16}$/, 'NIK wajib terdiri dari 16 digit'),
  nama: z.string().trim().min(2).max(120),
  tanggalLahir: z.coerce.date(),
  jenisKelamin: jenisKelaminSchema,
  kategori: kategoriSchema,
  alamat: z.string().trim().min(3).max(500),
  noTelepon: z.string().trim().max(20).nullable().optional(),

  namaOrangTua: z.string().trim().max(120).nullable().optional(),
  kehamilanKe: z.coerce.number().int().min(1).max(20).nullable().optional(),
  kontakKeluarga: z.string().trim().max(20).nullable().optional(),
});

export const pesertaUpdateSchema = pesertaCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu data harus diubah',
  });

export const jadwalCreateSchema = z.object({
  tanggal: z.coerce.date(),
  lokasi: z.string().trim().min(2).max(200),
  deskripsi: z.string().trim().max(1000).nullable().optional(),
  status: statusJadwalSchema.optional(),
});

export const antreanCreateSchema = z.object({
  pesertaId: idSchema,
  jadwalId: idSchema,
});

export const antreanStatusSchema = z.object({
  status: statusAntreanSchema,
});

const emptyToNull = (value: unknown) => {
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }

  return value;
};

export const examinationSchema = z.object({
  pesertaId: idSchema,
  jadwalId: idSchema,
  tanggalPemeriksaan: z.coerce.date().optional(),

  // DATA UMUM
  tinggiBadan: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().max(300).nullable().optional(),
  ),

  beratBadan: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().max(500).nullable().optional(),
  ),

  lingkarKepala: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().max(100).nullable().optional(),
  ),

  tekananSistolik: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().max(300).nullable().optional(),
  ),

  tekananDiastolik: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().max(200).nullable().optional(),
  ),

  gulaDarah: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().max(1000).nullable().optional(),
  ),

  usiaKehamilan: z.preprocess(
    emptyToNull,
    z.coerce.number().int().min(1).max(42).nullable().optional(),
  ),

  dosisKe: z.preprocess(
    emptyToNull,
    z.coerce.number().int().min(1).nullable().optional(),
  ),

  lingkarLenganAtas: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().max(100).nullable().optional(),
  ),

  denyutNadi: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().max(300).nullable().optional(),
  ),

  asamUrat: z.preprocess(
    emptyToNull,
    z.coerce.number().positive().max(100).nullable().optional(),
  ),

  catatan: z.string().trim().max(3000).nullable().optional(),

  // BALITA
  statusPertumbuhan: z.string().trim().max(255).nullable().optional(),
  jenisVaksin: z.string().trim().max(120).nullable().optional(),

  // IBU HAMIL
  imunisasiTT: z.string().trim().max(120).nullable().optional(),
  jumlahTTD: z.string().trim().max(120).nullable().optional(),
  pemberianPMT: z.boolean().nullable().optional(),

  // LANSIA
  keluhanUtama: z.string().trim().max(3000).nullable().optional(),
  riwayatPenyakit: z.string().trim().max(3000).nullable().optional(),

  statusPemeriksaan: z.enum([
    'SELESAI',
    'BELUM_DIPERIKSA',
  ]).default('SELESAI'),
});
