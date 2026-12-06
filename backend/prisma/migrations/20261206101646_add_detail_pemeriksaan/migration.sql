-- AlterTable
ALTER TABLE `pemeriksaan` ADD COLUMN `denyut_nadi` DECIMAL(5, 2) NULL,
    ADD COLUMN `imunisasi_tt` VARCHAR(120) NULL,
    ADD COLUMN `jumlah_ttd` VARCHAR(120) NULL;
