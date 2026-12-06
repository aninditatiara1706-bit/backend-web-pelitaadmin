import { KategoriPeserta } from '@prisma/client';
import { Request, Response, Router } from 'express';
import { prisma } from '../config/db.js';
import {
  failure,
  paginationMeta,
  parseBody,
  success,
} from '../utils/response.js';
import {
  idSchema,
  kategoriSchema,
  paginationSchema,
  pesertaCreateSchema,
  pesertaUpdateSchema,
  searchSchema,
} from '../utils/validation.js';

const router = Router();

// =====================================================
// GET PESERTA MILIK USER LOGIN
// =====================================================
router.get('/saya', async (req, res, next) => {
  try {
    if (!req.user) {
      return failure(res, 'Unauthorized', 401);
    }

    const userId = req.user.id;

    const data = await prisma.peserta.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return success(res, data, 'Peserta saya berhasil dimuat');
  } catch (error) {
    next(error);
  }
});

// =====================================================
// DAFTAR PESERTA MILIK USER LOGIN
// =====================================================
router.post('/saya', async (req, res, next) => {
  try {
    if (!req.user) {
      return failure(res, 'Unauthorized', 401);
    }

    const input = parseBody(pesertaCreateSchema, req);

    const peserta = await prisma.peserta.create({
      data: {
        ...input,
        userId: req.user.id,
      },
    });

    return success(
      res,
      peserta,
      'Peserta berhasil didaftarkan',
      201,
    );
  } catch (error) {
    next(error);
  }
});

// =====================================================
// GET SEMUA PESERTA
// =====================================================
router.get('/', async (req, res, next) => {
  try {
    const { page, limit } = paginationSchema.parse(req.query);
    const q = searchSchema.parse(req.query.q) ?? '';

    const kategori = req.query.kategori
      ? kategoriSchema.parse(req.query.kategori)
      : undefined;

    const where = {
      ...(kategori ? { kategori: kategori as KategoriPeserta } : {}),
      ...(q
        ? {
            OR: [
              { nama: { contains: q } },
              { nik: { contains: q } },
            ],
          }
        : {}),
    };

    const [data, total] = await prisma.$transaction([
      prisma.peserta.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.peserta.count({ where }),
    ]);

    return success(
      res,
      data,
      'Participants loaded',
      200,
      paginationMeta(page, limit, total),
    );
  } catch (error) {
    next(error);
  }
});

// =====================================================
// TAMBAH PESERTA OLEH ADMIN/KADER
// =====================================================
router.post('/', async (req, res, next) => {
  try {
    const input = parseBody(pesertaCreateSchema, req);

    const data = await prisma.peserta.create({
      data: input,
    });

    return success(res, data, 'Participant created', 201);
  } catch (error) {
    next(error);
  }
});

// =====================================================
// CEK KEPEMILIKAN PESERTA
// =====================================================
async function cekAksesPeserta(
  req: Request,
  res: Response,
  id: string,
) {
  if (!req.user) {
    failure(res, 'Unauthorized', 401);
    return null;
  }

  const peserta = await prisma.peserta.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
    },
  });

  if (!peserta) {
    failure(res, 'Peserta tidak ditemukan', 404);
    return null;
  }

  // ADMIN dan KADER boleh mengelola semua peserta.
  // USER hanya boleh mengelola peserta miliknya sendiri.
  if (
    req.user.role === 'USER' &&
    peserta.userId !== req.user.id
  ) {
    failure(res, 'Kamu tidak memiliki akses ke peserta ini', 403);
    return null;
  }

  return peserta;
}

// =====================================================
// GET DETAIL PESERTA
// =====================================================
router.get('/:id', async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params.id);

    const peserta = await cekAksesPeserta(req, res, id);

    if (!peserta) return;

    const data = await prisma.peserta.findUnique({
      where: { id },
      include: {
        pemeriksaan: {
          orderBy: { tanggalPemeriksaan: 'desc' },
          include: { jadwal: true },
        },
        antrean: {
          orderBy: { tanggal: 'desc' },
          include: { jadwal: true },
        },
      },
    });

    return success(res, data, 'Participant loaded');
  } catch (error) {
    next(error);
  }
});

// =====================================================
// EDIT PESERTA
// =====================================================
router.put('/:id', async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params.id);

    const peserta = await cekAksesPeserta(req, res, id);

    if (!peserta) return;

    const input = parseBody(pesertaUpdateSchema, req);

    const data = await prisma.peserta.update({
      where: { id },
      data: input,
    });

    return success(res, data, 'Peserta berhasil diperbarui');
  } catch (error) {
    next(error);
  }
});

// =====================================================
// HAPUS PESERTA
// =====================================================
router.delete('/:id', async (req, res, next) => {
  try {
    const id = idSchema.parse(req.params.id);

    const peserta = await cekAksesPeserta(req, res, id);

    if (!peserta) return;

    await prisma.peserta.delete({
      where: { id },
    });

    return success(
      res,
      { id },
      'Peserta berhasil dihapus',
    );
  } catch (error) {
    next(error);
  }
});

export default router;