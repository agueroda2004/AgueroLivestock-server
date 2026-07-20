-- ============================================================
-- Aguero-Livestock · DDL para TiDB Cloud
-- Generado a partir de prisma/schema.prisma
-- Ejecutar en: TiDB Cloud → SQL Editor → Run (todo de una vez)
-- ============================================================

CREATE DATABASE IF NOT EXISTS `AgueroLivestock`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `AgueroLivestock`;

-- ============================================================
-- User
-- ============================================================
CREATE TABLE IF NOT EXISTS `User` (
  `id`        VARCHAR(36)  NOT NULL,
  `name`      VARCHAR(255) NOT NULL,
  `email`     VARCHAR(255) NOT NULL,
  `password`  VARCHAR(255) NOT NULL,
  `role`      ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
  `createdAt` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3)  NOT NULL,
  UNIQUE KEY `User_email_key` (`email`),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Land
-- ============================================================
CREATE TABLE IF NOT EXISTS `Land` (
  `id`        VARCHAR(36)  NOT NULL,
  `name`      VARCHAR(255) NOT NULL,
  `isRented`  TINYINT(1)   NOT NULL DEFAULT 0,
  `active`    TINYINT(1)   NOT NULL DEFAULT 1,
  `ubication` VARCHAR(255) NOT NULL,
  `createdAt` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3)  NOT NULL,
  UNIQUE KEY `Land_name_key` (`name`),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Race
-- ============================================================
CREATE TABLE IF NOT EXISTS `Race` (
  `id`        VARCHAR(36)  NOT NULL,
  `name`      VARCHAR(255) NOT NULL,
  `active`    TINYINT(1)   NOT NULL DEFAULT 1,
  `createdAt` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3)  NOT NULL,
  UNIQUE KEY `Race_name_key` (`name`),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Cattle
-- ============================================================
CREATE TABLE IF NOT EXISTS `Cattle` (
  `id`        VARCHAR(36)    NOT NULL,
  `name`      VARCHAR(255)   NOT NULL,
  `gender`    ENUM('FEMALE', 'MALE') NOT NULL,
  `landId`    VARCHAR(36)    NOT NULL,
  `raceId`    VARCHAR(36)    NOT NULL,
  `active`    TINYINT(1)     NOT NULL DEFAULT 1,
  `createdAt` DATETIME(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3)    NOT NULL,
  UNIQUE KEY `Cattle_name_key` (`name`),
  KEY `Cattle_landId_idx` (`landId`),
  KEY `Cattle_raceId_idx` (`raceId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `Cattle_landId_fkey`
    FOREIGN KEY (`landId`) REFERENCES `Land` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `Cattle_raceId_fkey`
    FOREIGN KEY (`raceId`) REFERENCES `Race` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Transaction
-- ============================================================
CREATE TABLE IF NOT EXISTS `Transaction` (
  `id`          VARCHAR(36)  NOT NULL,
  `type`        ENUM('INCOME', 'EXPENSE') NOT NULL,
  `category`    ENUM('SALE', 'PURCHASE', 'SALARY', 'SUPPLY') NOT NULL,
  `amount`      DOUBLE       NOT NULL,
  `date`        DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `description` VARCHAR(500) NOT NULL,
  `createdAt`   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt`   DATETIME(3)  NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- CattleMovement
-- ============================================================
CREATE TABLE IF NOT EXISTS `CattleMovement` (
  `id`         VARCHAR(36) NOT NULL,
  `cattleId`   VARCHAR(36) NOT NULL,
  `type`       ENUM('PURCHASED', 'MOVED', 'SOLD', 'DIED', 'TRANSFERRED') NOT NULL,
  `fromLandId` VARCHAR(36) NULL,
  `toLandId`   VARCHAR(36) NULL,
  `occurredAt` DATETIME(3) NOT NULL,
  `notes`      VARCHAR(500) NULL,
  `createdAt`  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt`  DATETIME(3) NOT NULL,
  KEY `CattleMovement_cattleId_idx` (`cattleId`),
  KEY `CattleMovement_occurredAt_idx` (`occurredAt`),
  KEY `CattleMovement_type_idx` (`type`),
  KEY `CattleMovement_fromLandId_idx` (`fromLandId`),
  KEY `CattleMovement_toLandId_idx` (`toLandId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `CattleMovement_cattleId_fkey`
    FOREIGN KEY (`cattleId`) REFERENCES `Cattle` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `CattleMovement_fromLandId_fkey`
    FOREIGN KEY (`fromLandId`) REFERENCES `Land` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `CattleMovement_toLandId_fkey`
    FOREIGN KEY (`toLandId`) REFERENCES `Land` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Verificación rápida (opcional)
-- ============================================================
SHOW TABLES;