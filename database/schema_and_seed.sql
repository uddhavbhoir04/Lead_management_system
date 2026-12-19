-- =============================================================================
-- Lead Management System - MySQL 8 Schema & Sample Data
-- Consistent with CodeIgniter 4 Migrations and Seeders
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `lead_management_system`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `lead_management_system`;

-- -----------------------------------------------------------------------------
-- 1. teams
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `teams` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_teams_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. users
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'manager', 'user') NOT NULL DEFAULT 'user',
  `team_id` INT UNSIGNED NULL DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role` (`role`),
  KEY `idx_users_team_id` (`team_id`),
  KEY `idx_users_is_active` (`is_active`),
  CONSTRAINT `fk_users_team_id`
    FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. sources
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `sources` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sources_name` (`name`),
  KEY `idx_sources_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. statuses
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `statuses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_statuses_name` (`name`),
  KEY `idx_statuses_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 5. leads
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `leads` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `country_code` VARCHAR(10) NOT NULL DEFAULT '+91',
  `phone` VARCHAR(20) NOT NULL,
  `source_id` INT UNSIGNED NOT NULL,
  `status_id` INT UNSIGNED NOT NULL,
  `created_by` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  `deleted_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_leads_country_phone` (`country_code`, `phone`),
  KEY `idx_leads_source_id` (`source_id`),
  KEY `idx_leads_status_id` (`status_id`),
  KEY `idx_leads_created_by` (`created_by`),
  KEY `idx_leads_created_at` (`created_at`),
  KEY `idx_leads_deleted_at` (`deleted_at`),
  CONSTRAINT `fk_leads_source_id`
    FOREIGN KEY (`source_id`) REFERENCES `sources` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_status_id`
    FOREIGN KEY (`status_id`) REFERENCES `statuses` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 6. follow_ups
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `follow_ups` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `lead_id` INT UNSIGNED NOT NULL,
  `old_status_id` INT UNSIGNED NOT NULL,
  `new_status_id` INT UNSIGNED NOT NULL,
  `type` VARCHAR(50) NOT NULL,
  `message` TEXT NOT NULL,
  `next_interaction_date` DATETIME NULL DEFAULT NULL,
  `created_by` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_follow_ups_lead_id` (`lead_id`),
  KEY `idx_follow_ups_new_status_id` (`new_status_id`),
  KEY `idx_follow_ups_created_by` (`created_by`),
  KEY `idx_follow_ups_next_interaction_date` (`next_interaction_date`),
  KEY `idx_follow_ups_created_at` (`created_at`),
  CONSTRAINT `fk_follow_ups_lead_id`
    FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_follow_ups_old_status_id`
    FOREIGN KEY (`old_status_id`) REFERENCES `statuses` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_follow_ups_new_status_id`
    FOREIGN KEY (`new_status_id`) REFERENCES `statuses` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_follow_ups_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- Sample Seed Data
-- =============================================================================

INSERT IGNORE INTO `teams` (`id`, `name`, `created_at`, `updated_at`) VALUES
(1, 'Sales Team North', NOW(), NOW()),
(2, 'Sales Team South', NOW(), NOW());

-- Bcrypt hash below corresponds to plaintext password: "password"
-- (When using PHP UserSeeder via `php spark db:seed`, password_hash('Password@123', PASSWORD_DEFAULT) is used.)
INSERT IGNORE INTO `users` (`id`, `name`, `email`, `password`, `role`, `team_id`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'System Admin', 'admin@lms.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', NULL, 1, NOW(), NOW()),
(2, 'Rohan Sharma', 'rohan.manager@lms.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'manager', 1, 1, NOW(), NOW()),
(3, 'Priya Nair', 'priya.manager@lms.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'manager', 2, 1, NOW(), NOW()),
(4, 'Amit Verma', 'amit@lms.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'user', 1, 1, NOW(), NOW()),
(5, 'Neha Gupta', 'neha@lms.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'user', 1, 1, NOW(), NOW()),
(6, 'Karthik Reddy', 'karthik@lms.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'user', 2, 1, NOW(), NOW()),
(7, 'Sneha Patil', 'sneha@lms.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'user', 2, 1, NOW(), NOW());

INSERT IGNORE INTO `sources` (`id`, `name`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Website', 1, NOW(), NOW()),
(2, 'Facebook', 1, NOW(), NOW()),
(3, 'Other', 1, NOW(), NOW());

INSERT IGNORE INTO `statuses` (`id`, `name`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'New', 1, NOW(), NOW()),
(2, 'Contacted', 1, NOW(), NOW()),
(3, 'Interested', 1, NOW(), NOW()),
(4, 'Follow-up', 1, NOW(), NOW()),
(5, 'Converted', 1, NOW(), NOW()),
(6, 'Not Interested', 1, NOW(), NOW());

INSERT IGNORE INTO `leads` (`id`, `name`, `country_code`, `phone`, `source_id`, `status_id`, `created_by`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 'Aarav Mehta', '+91', '9811001001', 1, 2, 4, NOW(), NOW(), NULL),
(2, 'Diya Kulkarni', '+91', '9811001002', 2, 3, 4, NOW(), NOW(), NULL),
(3, 'Vivaan Joshi', '+91', '9811001003', 1, 4, 5, NOW(), NOW(), NULL),
(4, 'Ananya Desai', '+91', '9811001004', 3, 5, 5, NOW(), NOW(), NULL),
(5, 'Kabir Malhotra', '+91', '9811001005', 2, 1, 2, NOW(), NOW(), NULL),
(6, 'Ishita Sengupta', '+91', '9811001006', 1, 6, 4, NOW(), NOW(), NULL),
(7, 'Reyansh Kapoor', '+91', '9811001007', 1, 3, 6, NOW(), NOW(), NULL),
(8, 'Meera Iyer', '+91', '9811001008', 2, 4, 6, NOW(), NOW(), NULL),
(9, 'Arjun Menon', '+91', '9811001009', 3, 2, 7, NOW(), NOW(), NULL),
(10, 'Saanvi Rao', '+91', '9811001010', 1, 5, 7, NOW(), NOW(), NULL),
(11, 'Devansh Chatterjee', '+91', '9811001011', 2, 1, 3, NOW(), NOW(), NULL),
(12, 'Kavya Nair', '+91', '9811001012', 1, 2, 4, NOW(), NOW(), NULL),
(13, 'Siddharth Jain', '+91', '9811001013', 3, 3, 5, NOW(), NOW(), NULL),
(14, 'Riya Bansal', '+91', '9811001014', 2, 4, 4, NOW(), NOW(), NULL),
(15, 'Aditya Tiwari', '+91', '9811001015', 1, 1, 5, NOW(), NOW(), NULL),
(16, 'Pooja Saxena', '+91', '9811001016', 2, 5, 6, NOW(), NOW(), NULL),
(17, 'Nikhil Bhatia', '+91', '9811001017', 1, 6, 7, NOW(), NOW(), NULL),
(18, 'Tanvi Gokhale', '+91', '9811001018', 3, 2, 6, NOW(), NOW(), NULL),
(19, 'Harshvardhan Singh', '+91', '9811001019', 1, 3, 7, NOW(), NOW(), NULL),
(20, 'Nandini Krishnan', '+91', '9811001020', 2, 4, 4, NOW(), NOW(), NULL),
(21, 'Pranav Deshmukh', '+91', '9811001021', 1, 1, 5, NOW(), NOW(), NULL),
(22, 'Shruti Agarwal', '+91', '9811001022', 3, 2, 6, NOW(), NOW(), NULL),
(23, 'Manish Choudhary', '+91', '9811001023', 2, 3, 7, NOW(), NOW(), NULL),
(24, 'Aishwarya Pillai', '+91', '9811001024', 1, 5, 4, NOW(), NOW(), NULL),
(25, 'Gaurav Mishra', '+91', '9811001025', 2, 1, 5, NOW(), NOW(), NULL),
(26, 'Daniel Carter', '+1', '4155550101', 1, 3, 6, NOW(), NOW(), NULL),
(27, 'Sophia Martinez', '+1', '4155550102', 2, 4, 7, NOW(), NOW(), NULL),
(28, 'Liam OConnor', '+1', '4155550103', 3, 2, 4, NOW(), NOW(), NULL),
(29, 'Emma Thompson', '+1', '4155550104', 1, 5, 5, NOW(), NOW(), NULL),
(30, 'Noah Williams', '+1', '4155550105', 2, 6, 6, NOW(), NOW(), NULL);

INSERT IGNORE INTO `follow_ups` (`id`, `lead_id`, `old_status_id`, `new_status_id`, `type`, `message`, `next_interaction_date`, `created_by`, `created_at`) VALUES
(1, 1, 1, 2, 'call', 'Spoke with Aarav. Introduced product features and shared pricing brochure.', DATE_ADD(NOW(), INTERVAL 2 DAY), 4, NOW()),
(2, 2, 1, 2, 'whatsapp', 'Sent introductory WhatsApp message and demo video link.', DATE_ADD(NOW(), INTERVAL 1 DAY), 4, NOW()),
(3, 2, 2, 3, 'call', 'Diya liked the demo and requested a custom quote for 15 seats.', DATE_ADD(NOW(), INTERVAL 3 DAY), 4, NOW()),
(4, 3, 1, 4, 'email', 'Emailed proposal PDF. Client asked to follow up next week after board review.', DATE_ADD(NOW(), INTERVAL 5 DAY), 5, NOW()),
(5, 4, 3, 5, 'meeting', 'Completed onboarding call and received signed annual subscription.', NULL, 5, NOW()),
(6, 6, 2, 6, 'call', 'Lead confirmed they chose an in-house solution for this quarter.', NULL, 4, NOW()),
(7, 7, 1, 3, 'call', 'Reyansh is interested in the Pro plan and wants a live walkthrough.', DATE_ADD(NOW(), INTERVAL 2 DAY), 6, NOW()),
(8, 8, 3, 4, 'whatsapp', 'Shared revised pricing sheet on WhatsApp; awaiting finance approval.', DATE_ADD(NOW(), INTERVAL 4 DAY), 6, NOW()),
(9, 10, 4, 5, 'meeting', 'Finalized contract terms and activated account.', NULL, 7, NOW()),
(10, 14, 2, 4, 'email', 'Sent comparison deck; scheduled follow-up call.', DATE_ADD(NOW(), INTERVAL 3 DAY), 4, NOW()),
(11, 26, 1, 3, 'meeting', 'Zoom discovery call with Daniel. Strong fit for enterprise tier.', DATE_ADD(NOW(), INTERVAL 2 DAY), 6, NOW()),
(12, 29, 4, 5, 'email', 'Payment received via invoice; handed over to customer success.', NULL, 5, NOW());
