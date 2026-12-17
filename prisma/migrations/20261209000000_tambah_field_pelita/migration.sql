ALTER TABLE `pemeriksaan`
    ADD COLUMN `asam_urat` DECIMAL(5, 2) NULL,
    ADD COLUMN `denyut_nadi_numerik` DECIMAL(5, 2) NULL,
    ADD COLUMN `dosis_ke_angka` INTEGER NULL,
    ADD COLUMN `gula_darah_numerik` DECIMAL(5, 2) NULL,
    ADD COLUMN `jenis_vaksin` VARCHAR(120) NULL,
    ADD COLUMN `jumlah_ttd` VARCHAR(120) NULL,
    ADD COLUMN `lingkar_lengan_atas` DECIMAL(5, 2) NULL,
    ADD COLUMN `pemberian_pmt` BOOLEAN NULL,
    ADD COLUMN `pemberian_ttd_bool` BOOLEAN NULL,
    ADD COLUMN `tekanan_diastolik` DECIMAL(5, 2) NULL,
    ADD COLUMN `tekanan_sistolik` DECIMAL(5, 2) NULL,
    ADD COLUMN `usia_kehamilan_minggu` INTEGER NULL;

ALTER TABLE `peserta`
    ADD COLUMN `kehamilan_ke` INTEGER NULL,
    ADD COLUMN `kontak_keluarga` VARCHAR(20) NULL,
    ADD COLUMN `nama_orang_tua` VARCHAR(120) NULL;

ALTER TABLE `users`
    MODIFY `role` ENUM('ADMIN', 'SUPER_ADMIN', 'KADER', 'USER') NOT NULL DEFAULT 'USER';