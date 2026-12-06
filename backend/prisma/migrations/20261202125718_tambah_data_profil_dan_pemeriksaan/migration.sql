/*
  Warnings:

  - You are about to drop the column `nama_wali` on the `peserta` table. All the data in the column will be lost.
  - You are about to drop the column `no_telepon_wali` on the `peserta` table. All the data in the column will be lost.
  - You are about to drop the column `usia_kehamilan` on the `peserta` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `antrean` DROP FOREIGN KEY `antrean_jadwal_id_fkey`;

-- DropForeignKey
ALTER TABLE `antrean` DROP FOREIGN KEY `antrean_peserta_id_fkey`;

-- DropForeignKey
ALTER TABLE `notifikasi` DROP FOREIGN KEY `notifikasi_user_id_fkey`;

-- DropForeignKey
ALTER TABLE `pemeriksaan` DROP FOREIGN KEY `pemeriksaan_jadwal_id_fkey`;

-- DropForeignKey
ALTER TABLE `pemeriksaan` DROP FOREIGN KEY `pemeriksaan_peserta_id_fkey`;

-- DropIndex
DROP INDEX `antrean_peserta_id_fkey` ON `antrean`;

-- DropIndex
DROP INDEX `notifikasi_user_id_sudah_dibaca_idx` ON `notifikasi`;

-- DropIndex
DROP INDEX `pemeriksaan_jadwal_id_fkey` ON `pemeriksaan`;

-- AlterTable
ALTER TABLE `pemeriksaan` ADD COLUMN `gula_darah` DECIMAL(5, 2) NULL,
    ADD COLUMN `tekanan_diastolik` DECIMAL(5, 2) NULL,
    ADD COLUMN `tekanan_sistolik` DECIMAL(5, 2) NULL,
    ADD COLUMN `usia_kehamilan` INTEGER NULL;

-- AlterTable
ALTER TABLE `peserta` DROP COLUMN `nama_wali`,
    DROP COLUMN `no_telepon_wali`,
    DROP COLUMN `usia_kehamilan`,
    ADD COLUMN `kehamilan_ke` INTEGER NULL,
    ADD COLUMN `kontak_keluarga` VARCHAR(20) NULL,
    ADD COLUMN `nama_orang_tua` VARCHAR(120) NULL;

-- CreateIndex
CREATE INDEX `notifikasi_user_id_idx` ON `notifikasi`(`user_id`);

-- AddForeignKey
ALTER TABLE `antrean` ADD CONSTRAINT `antrean_peserta_id_fkey` FOREIGN KEY (`peserta_id`) REFERENCES `peserta`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `antrean` ADD CONSTRAINT `antrean_jadwal_id_fkey` FOREIGN KEY (`jadwal_id`) REFERENCES `jadwal_posyandu`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pemeriksaan` ADD CONSTRAINT `pemeriksaan_peserta_id_fkey` FOREIGN KEY (`peserta_id`) REFERENCES `peserta`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pemeriksaan` ADD CONSTRAINT `pemeriksaan_jadwal_id_fkey` FOREIGN KEY (`jadwal_id`) REFERENCES `jadwal_posyandu`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
