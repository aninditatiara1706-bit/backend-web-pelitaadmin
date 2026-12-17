
import { Router } from 'express';
import { prisma } from '../config/db.js';
import { logAudit } from '../logging/audit.js';
import { failure, parseBody, success } from '../utils/response.js';
import { examinationSchema, idSchema } from '../utils/validation.js';

const router = Router();

// ==========================================
// GET RIWAYAT PEMERIKSAAN MILIK USER LOGIN
// ==========================================
router.get('/saya', async (req, res, next) => {
  try {
    const userId = req.user!.id;

    const data = await prisma.pemeriksaan.findMany({
      where: {
        peserta: {
          is: {
            userId,
          },
        },
      },
      orderBy: {
        tanggalPemeriksaan: 'desc',
      },
      include: {
        peserta: {
          select: {
            id: true,
            nama: true,
            kategori: true,
            kehamilanKe: true,
            antrean: {
              select: {
                id: true,
                noAntrean: true,
                pesertaId: true,
                jadwalId: true,
                tanggal: true,
                createdAt: true,
                status: true,
              },
            },
          },
        },
        jadwal: {
          select: {
            id: true,
            tanggal: true,
            lokasi: true,
          },
        },
      },
    });

    const hasil = data.map((item) => {
      const antrean =
        item.peserta.antrean.find(
          (a) =>
            a.pesertaId === item.pesertaId &&
            a.jadwalId === item.jadwalId,
        ) ?? null;

      return {
        ...item,
        peserta: {
          id: item.peserta.id,
          nama: item.peserta.nama,
          kategori: item.peserta.kategori,
          kehamilanKe: item.peserta.kehamilanKe,
        },
        antrean,
      };
    });

    return success(
      res,
      hasil,
      'Riwayat pemeriksaan saya berhasil dimuat',
    );
  } catch (error) {
    return next(error);
  }
});

// ==========================================
// GET SEMUA PEMERIKSAAN (KADER / ADMIN)
// ==========================================
router.get('/', async (req, res, next) => {
  try {
    if (req.user!.role === 'USER') {
      return failure(res, 'Admin or Kader role required', 403);
    }

    const pesertaId = req.query.pesertaId
      ? idSchema.parse(req.query.pesertaId)
      : undefined;

    const jadwalId = req.query.jadwalId
      ? idSchema.parse(req.query.jadwalId)
      : undefined;

    const data = await prisma.pemeriksaan.findMany({
      where: {
        ...(pesertaId ? { pesertaId } : {}),
        ...(jadwalId ? { jadwalId } : {}),
      },
      orderBy: {
        tanggalPemeriksaan: 'desc',
      },
      include: {
        peserta: true,
        jadwal: true,
      },
    });

    return success(res, data, 'Examinations loaded');
  } catch (error) {
    return next(error);
  }
});

// ==========================================
// TAMBAH / UPDATE PEMERIKSAAN
// ==========================================
router.post('/', async (req, res, next) => {
  try {
    if (req.user!.role === 'USER') {
      return failure(res, 'Admin or Kader role required', 403);
    }

    const input = parseBody(examinationSchema, req);

    const data = await prisma.$transaction(async (tx) => {
      const peserta = await tx.peserta.findUnique({
        where: { id: input.pesertaId },
        select: { id: true },
      });

      if (!peserta) {
        throw new Error('PARTICIPANT_NOT_FOUND');
      }

      const queue = await tx.antrean.findUnique({
        where: {
          jadwalId_pesertaId: {
            jadwalId: input.jadwalId,
            pesertaId: input.pesertaId,
          },
        },
      });

      if (!queue || queue.status === 'BATAL') {
        throw new Error('ACTIVE_QUEUE_REQUIRED');
      }

      // Pisahkan field yang namanya berbeda dengan model Prisma.
const {
  gulaDarah,
  usiaKehamilan,
  dosisKe,
  denyutNadi,
  ...restInput
} = input;

// Sesuaikan nama field dengan model Prisma.
const examinationData = {
  ...restInput,

  ...(gulaDarah !== undefined
    ? { gulaDarahNumerik: gulaDarah }
    : {}),

  ...(usiaKehamilan !== undefined
    ? { usiaKehamilanMinggu: usiaKehamilan }
    : {}),

  ...(dosisKe !== undefined
    ? { dosisKeAngka: dosisKe }
    : {}),

  ...(denyutNadi !== undefined
    ? { denyutNadiNumerik: denyutNadi }
    : {}),
};

      const examination = await tx.pemeriksaan.upsert({
        where: {
          pesertaId_jadwalId: {
            pesertaId: input.pesertaId,
            jadwalId: input.jadwalId,
          },
        },
        create: examinationData,
        update: examinationData,
        include: {
          peserta: true,
          jadwal: true,
        },
      });

      await tx.antrean.update({
        where: {
          id: queue.id,
        },
        data: {
          status:
            input.statusPemeriksaan === 'SELESAI'
              ? 'SELESAI'
              : 'DIPERIKSA',
        },
      });

      return examination;
    });

    return success(res, data, 'Examination saved', 201);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'ACTIVE_QUEUE_REQUIRED') {
        return failure(
          res,
          'Active queue registration is required before examination',
          409,
        );
      }

      if (error.message === 'PARTICIPANT_NOT_FOUND') {
        return failure(res, 'Participant not found', 404);
      }
    }

    return next(error);
  }
});

export default router;
