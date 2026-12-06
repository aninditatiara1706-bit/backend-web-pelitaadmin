-- AlterTable
ALTER TABLE `pemeriksaan` ADD COLUMN `asam_urat` DECIMAL(5, 2) NULL,
    ADD COLUMN `dosis_ke` INTEGER NULL,
    ADD COLUMN `jenis_vaksin` VARCHAR(120) NULL,
    ADD COLUMN `keluhan_utama` TEXT NULL,
    ADD COLUMN `lingkar_lengan_atas` DECIMAL(5, 2) NULL,
    ADD COLUMN `pemberian_pmt` BOOLEAN NULL,
    ADD COLUMN `pemberian_ttd` BOOLEAN NULL,
    ADD COLUMN `riwayat_penyakit` TEXT NULL,
    ADD COLUMN `status_pertumbuhan` VARCHAR(255) NULL;
