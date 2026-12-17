
import { Router } from 'express';
import {
  KategoriPeserta,
  Prisma,
  StatusPemeriksaan,
} from '@prisma/client';

import { prisma } from '../config/db.js';
import { requireAdminOrSuperAdmin } from '../middleware/auth.js';
import { paginationMeta, success } from '../utils/response.js';

import {
  kategoriSchema,
  paginationSchema,
  periodSchema,
  searchSchema,
} from '../utils/validation.js';

const router = Router();

router.use(requireAdminOrSuperAdmin);

// ======================================================
// RENTANG BULAN
// ======================================================

function monthRange(period: string) {
  const [year, month] = periodSchema
    .parse(period)
    .split('-')
    .map(Number);

  return {
    start: new Date(Date.UTC(year!, month! - 1, 1)),
    end: new Date(Date.UTC(year!, month!, 1)),
    previousStart: new Date(Date.UTC(year!, month! - 2, 1)),
  };
}

// ======================================================
// STATISTIK PESERTA BERDASARKAN BULAN
// ======================================================

router.get('/stats', async (req, res, next) => {
  try {
    const period = periodSchema.parse(
      req.query.periode ??
        new Date().toISOString().slice(0, 7),
    );

    const { start, end, previousStart } =
      monthRange(period);

    const [
      groups,
      currentPeriodCount,
      previous,
    ] = await Promise.all([
      // Jumlah peserta per kategori pada bulan terpilih
      prisma.peserta.groupBy({
        by: ['kategori'],
        where: {
          createdAt: {
            gte: start,
            lt: end,
          },
        },
        _count: {
          _all: true,
        },
      }),

      // Total peserta baru pada bulan terpilih
      prisma.peserta.count({
        where: {
          createdAt: {
            gte: start,
            lt: end,
          },
        },
      }),

      // Total peserta baru pada bulan sebelumnya
      prisma.peserta.count({
        where: {
          createdAt: {
            gte: previousStart,
            lt: start,
          },
        },
      }),
    ]);

    const categories = Object.fromEntries(
      Object.values(KategoriPeserta).map(
        (category) => [category, 0],
      ),
    ) as Record<KategoriPeserta, number>;

    for (const group of groups) {
      categories[group.kategori] = group._count._all;
    }

    const totalPeserta = currentPeriodCount;

    const changePercent =
      previous === 0
        ? currentPeriodCount === 0
          ? 0
          : null
        : Number(
            (
              ((currentPeriodCount - previous) /
                previous) *
              100
            ).toFixed(1),
          );

    return success(
      res,
      {
        periode: period,
        totalPeserta,
        perKategori: categories,
        pesertaBaruPeriode: currentPeriodCount,
        pesertaBaruBulanSebelumnya: previous,
        perubahanPersen: changePercent,
      },
      'Monthly participant statistics loaded',
    );
  } catch (error) {
    return next(error);
  }
});

// ======================================================
// REKAP PELAYANAN BERDASARKAN BULAN
// ======================================================

router.get('/summary', async (req, res, next) => {
  try {
    const period = periodSchema.parse(
      req.query.periode ??
        new Date().toISOString().slice(0, 7),
    );

    const { start, end } = monthRange(period);

    const [registered, checked] = await Promise.all([
      prisma.antrean.findMany({
        where: {
          tanggal: {
            gte: start,
            lt: end,
          },
          status: {
            not: 'BATAL',
          },
        },
        distinct: ['pesertaId'],
        select: {
          pesertaId: true,
          peserta: {
            select: {
              kategori: true,
            },
          },
        },
      }),

      prisma.pemeriksaan.findMany({
        where: {
          tanggalPemeriksaan: {
            gte: start,
            lt: end,
          },
          statusPemeriksaan:
            StatusPemeriksaan.SELESAI,
        },
        distinct: ['pesertaId'],
        select: {
          pesertaId: true,
          peserta: {
            select: {
              kategori: true,
            },
          },
        },
      }),
    ]);

    const counts = Object.fromEntries(
      Object.values(KategoriPeserta).map(
        (category) => [
          category,
          {
            terdaftar: 0,
            diperiksa: 0,
            belumDiperiksa: 0,
          },
        ],
      ),
    ) as Record<
      KategoriPeserta,
      {
        terdaftar: number;
        diperiksa: number;
        belumDiperiksa: number;
      }
    >;

    for (const row of registered) {
      counts[row.peserta.kategori].terdaftar += 1;
    }

    for (const row of checked) {
      counts[row.peserta.kategori].diperiksa += 1;
    }

    for (const row of Object.values(counts)) {
      row.belumDiperiksa = Math.max(
        0,
        row.terdaftar - row.diperiksa,
      );
    }

    const total = Object.values(counts).reduce(
      (sum, row) => ({
        terdaftar: sum.terdaftar + row.terdaftar,
        diperiksa: sum.diperiksa + row.diperiksa,
        belumDiperiksa:
          sum.belumDiperiksa + row.belumDiperiksa,
      }),
      {
        terdaftar: 0,
        diperiksa: 0,
        belumDiperiksa: 0,
      },
    );

    return success(
      res,
      {
        periode: period,
        perKategori: counts,
        total,
      },
      'Service summary loaded',
    );
  } catch (error) {
    return next(error);
  }
});

// ======================================================
// TREN JUMLAH PELAYANAN
// ======================================================



router.get('/trends', async (req, res, next) => {
  try {
    const period = periodSchema.parse(
      req.query.periode ?? new Date().toISOString().slice(0, 7)
    );

    const year = Number(period.split('-')[0]);

    const start = new Date(Date.UTC(year, 0, 1));
    const end = new Date(Date.UTC(year + 1, 0, 1));

    const records = await prisma.pemeriksaan.findMany({
      where: {
        tanggalPemeriksaan: {
          gte: start,
          lt: end,
        },
        statusPemeriksaan: StatusPemeriksaan.SELESAI,
      },
      select: {
        tanggalPemeriksaan: true,
      },
    });

    // Siapkan semua bulan Januari sampai Desember,
    // termasuk bulan yang belum memiliki pelayanan.
    const months = new Map<string, number>();

    for (let month = 0; month < 12; month += 1) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}`;
      months.set(key, 0);
    }

    for (const record of records) {
      const key = record.tanggalPemeriksaan
        .toISOString()
        .slice(0, 7);

      if (months.has(key)) {
        months.set(key, months.get(key)! + 1);
      }
    }

    const result = Array.from(
      months,
      ([periode, jumlahPelayanan]) => ({
        periode,
        jumlahPelayanan,
      })
    );

    return success(
      res,
      result,
      'Yearly service trends loaded'
    );
  } catch (error) {
    return next(error);
  }
});



// ======================================================
// RIWAYAT PELAYANAN BERDASARKAN BULAN
// ======================================================

router.get('/riwayat', async (req, res, next) => {
  try {
    const { page, limit } =
      paginationSchema.parse(req.query);

    const period = periodSchema.parse(
      req.query.periode ??
        new Date().toISOString().slice(0, 7),
    );

    const { start, end } = monthRange(period);

    const q = searchSchema.parse(req.query.q) ?? '';

    const kategori = req.query.kategori
      ? (kategoriSchema.parse(
          req.query.kategori,
        ) as KategoriPeserta)
      : undefined;

    const participantWhere: Prisma.PesertaWhereInput = {
      ...(kategori ? { kategori } : {}),
      ...(q
        ? {
            OR: [
              {
                nama: {
                  contains: q,
                },
              },
              {
                nik: {
                  contains: q,
                },
              },
            ],
          }
        : {}),
    };

    const where: Prisma.PemeriksaanWhereInput = {
      // Filter berdasarkan bulan dan tahun terpilih
      tanggalPemeriksaan: {
        gte: start,
        lt: end,
      },

      // Filter nama, NIK, dan kategori tetap tersedia
      ...(q || kategori
        ? {
            peserta: participantWhere,
          }
        : {}),
    };

    const [data, total] = await prisma.$transaction([
      prisma.pemeriksaan.findMany({
        where,
        orderBy: {
          tanggalPemeriksaan: 'desc',
        },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          peserta: true,
          jadwal: true,
        },
      }),

      prisma.pemeriksaan.count({
        where,
      }),
    ]);

    return success(
      res,
      data,
      'Monthly examination history loaded',
      200,
      paginationMeta(page, limit, total),
    );
  } catch (error) {
    return next(error);
  }
});

export default router;
