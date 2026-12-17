
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/db.js';
import {
  requireSuperAdmin,
  type UserRole,
} from '../middleware/auth.js';
import { failure, success } from '../utils/response.js';

const router = Router();

router.use(requireSuperAdmin);

const managedRoles = ['ADMIN', 'SUPER_ADMIN'] as const;

type ManagedRole = (typeof managedRoles)[number];

const createAccountSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
  role: z.enum(['ADMIN', 'SUPER_ADMIN']),
});

const updateAccountSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(254).optional(),
  password: z.string().min(12).max(128).optional(),
  role: z.enum(['ADMIN', 'SUPER_ADMIN']).optional(),
}).refine(
  (data) => Object.values(data).some((value) => value !== undefined),
  { message: 'Minimal satu data harus diubah' },
);

function accountResponse(user: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

// GET /api/admin/accounts
router.get('/accounts', async (_req, res, next) => {
  try {
    const accounts = await prisma.user.findMany({
      where: {
        role: {
          in: [...managedRoles],
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return success(
      res,
      accounts.map((account) => ({
        ...account,
        role: account.role as UserRole,
      })),
      'Daftar akun berhasil dimuat',
    );
  } catch (error) {
    return next(error);
  }
});

// POST /api/admin/accounts
router.post('/accounts', async (req, res, next) => {
  try {
    const parsed = createAccountSchema.safeParse(req.body);

    if (!parsed.success) {
      return failure(
        res,
        parsed.error.issues[0]?.message ?? 'Data akun tidak valid',
        400,
      );
    }

    const input = parsed.data;
    const email = input.email.toLowerCase();

    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      return failure(res, 'Email sudah terdaftar', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email,
        passwordHash,
        role: input.role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return success(
      res,
      {
        ...user,
        role: user.role as UserRole,
      },
      'Akun berhasil dibuat',
      201,
    );
  } catch (error) {
    return next(error);
  }
});

// PATCH /api/admin/accounts/:id
router.patch('/accounts/:id', async (req, res, next) => {
  try {
    const parsed = updateAccountSchema.safeParse(req.body);

    if (!parsed.success) {
      return failure(
        res,
        parsed.error.issues[0]?.message ?? 'Data akun tidak valid',
        400,
      );
    }

    const input = parsed.data;

    const account = await prisma.user.findUnique({
      where: { id: req.params.id },
    });

    if (
      !account ||
      !managedRoles.includes(account.role as ManagedRole)
    ) {
      return failure(res, 'Akun tidak ditemukan', 404);
    }

    if (input.email) {
      const email = input.email.toLowerCase();

      const existing = await prisma.user.findUnique({
        where: { email },
      });

      if (existing && existing.id !== account.id) {
        return failure(res, 'Email sudah digunakan akun lain', 409);
      }
    }

    if (
      account.id === req.user!.id &&
      input.role !== undefined &&
      input.role !== 'SUPER_ADMIN'
    ) {
      return failure(
        res,
        'Role akun yang sedang digunakan tidak dapat diturunkan',
        403,
      );
    }

    const user = await prisma.user.update({
      where: { id: account.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.email !== undefined
          ? { email: input.email.toLowerCase() }
          : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.password
          ? {
              passwordHash: await bcrypt.hash(input.password, 12),
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return success(
      res,
      {
        ...user,
        role: user.role as UserRole,
      },
      'Akun berhasil diperbarui',
    );
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/admin/accounts/:id
router.delete('/accounts/:id', async (req, res, next) => {
  try {
    const account = await prisma.user.findUnique({
      where: { id: req.params.id },
    });

    if (
      !account ||
      !managedRoles.includes(account.role as ManagedRole)
    ) {
      return failure(res, 'Akun tidak ditemukan', 404);
    }

    if (account.id === req.user!.id) {
      return failure(
        res,
        'Kamu tidak dapat menghapus akun yang sedang digunakan',
        403,
      );
    }

    if (account.role === 'SUPER_ADMIN') {
      const superAdminCount = await prisma.user.count({
        where: {
          role: 'SUPER_ADMIN',
        },
      });

      if (superAdminCount <= 1) {
        return failure(
          res,
          'Tidak dapat menghapus satu-satunya akun SUPER_ADMIN',
          409,
        );
      }
    }

    await prisma.user.delete({
      where: { id: account.id },
    });

    return success(res, null, 'Akun berhasil dihapus');
  } catch (error) {
    return next(error);
  }
});

export default router;
