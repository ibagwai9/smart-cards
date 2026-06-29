-- DropForeignKey
ALTER TABLE `Member` DROP FOREIGN KEY `Member_inviteId_fkey`;

-- AlterTable
ALTER TABLE `Member` MODIFY `inviteId` VARCHAR(191) NULL,
    MODIFY `email` VARCHAR(191) NULL;

-- AddForeignKey
ALTER TABLE `Member` ADD CONSTRAINT `Member_inviteId_fkey` FOREIGN KEY (`inviteId`) REFERENCES `Invite`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
