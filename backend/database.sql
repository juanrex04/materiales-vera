-- ============================================================
-- MATERIALES VERA - ESQUEMA DE BASE DE DATOS
-- Motor: MySQL 8+
-- Uso:  mysql -u <usuario> -p < database.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS materiales_vera
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE materiales_vera;

-- ------------------------------------------------------------
-- TABLA: roles
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- TABLA: colaboradores
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS colaboradores (
  `id` int NOT NULL AUTO_INCREMENT,
  `documento` varchar(20) DEFAULT NULL,
  `nombre` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `rol_id` int NOT NULL,
  `licencia_conducir` varchar(50) DEFAULT NULL,
  `debe_cambiar_password` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `documento` (`documento`),
  KEY `rol_id` (`rol_id`),
  CONSTRAINT `colaboradores_ibfk_1` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- TABLA: vehiculos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vehiculos (
  `id` int NOT NULL AUTO_INCREMENT,
  `placa` varchar(20) NOT NULL,
  `marca` varchar(50) NOT NULL,
  `capacidad_carga_kg` int NOT NULL,
  `estado` enum('Disponible','En Ruta','Mantenimiento') DEFAULT 'Disponible',
  `fecha_soat` date NOT NULL,
  `fecha_tecnomecanica` date NOT NULL,
  `fecha_ultimo_cambio_aceite` date DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `placa` (`placa`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- TABLA: asignacion_vehiculos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS asignacion_vehiculos (
  `id` int NOT NULL AUTO_INCREMENT,
  `vehiculo_id` int NOT NULL,
  `colaborador_id` int NOT NULL,
  `fecha_asignacion` date NOT NULL,
  `estado` enum('Activa','Inactiva') DEFAULT 'Activa',
  PRIMARY KEY (`id`),
  KEY `vehiculo_id` (`vehiculo_id`),
  KEY `colaborador_id` (`colaborador_id`),
  CONSTRAINT `asignacion_vehiculos_ibfk_1` FOREIGN KEY (`vehiculo_id`) REFERENCES `vehiculos` (`id`) ON DELETE CASCADE,
  CONSTRAINT `asignacion_vehiculos_ibfk_2` FOREIGN KEY (`colaborador_id`) REFERENCES `colaboradores` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- TABLA: checklists_diarios
-- Los valores fecha y hora se llenan solos con la fecha/hora del servidor.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS checklists_diarios (
  `id` int NOT NULL AUTO_INCREMENT,
  `vehiculo_id` int NOT NULL,
  `colaborador_id` int NOT NULL,
  `fecha` date DEFAULT (curdate()),
  `hora` time DEFAULT (curtime()),
  `luces_frontales` tinyint(1) DEFAULT '0',
  `luces_traseras` tinyint(1) DEFAULT '0',
  `direccionales_delanteras` tinyint(1) DEFAULT '0',
  `direccionales_traseras` tinyint(1) DEFAULT '0',
  `espejos_laterales` tinyint(1) DEFAULT '0',
  `alarma_retroceso` tinyint(1) DEFAULT '0',
  `pito` tinyint(1) DEFAULT '0',
  `freno_servicio` tinyint(1) DEFAULT '0',
  `freno_emergencia` tinyint(1) DEFAULT '0',
  `direccion_suspension` tinyint(1) DEFAULT '0',
  `cinturon_seguridad` tinyint(1) DEFAULT '0',
  `vidrio_frontal` tinyint(1) DEFAULT '0',
  `limpia_brisas` tinyint(1) DEFAULT '0',
  `silleteria` tinyint(1) DEFAULT '0',
  `indicadores_tablero` tinyint(1) DEFAULT '0',
  `baterias_cables` tinyint(1) DEFAULT '0',
  `presion_aire` tinyint(1) DEFAULT '0',
  `llantas_estado` tinyint(1) DEFAULT '0',
  `fugas_hidraulicas` tinyint(1) DEFAULT '0',
  `pasadores_suspension` tinyint(1) DEFAULT '0',
  `fugas_aire` tinyint(1) DEFAULT '0',
  `grapas_chasis` tinyint(1) DEFAULT '0',
  `cadena_cardan` tinyint(1) DEFAULT '0',
  `acoples_rapidos` tinyint(1) DEFAULT '0',
  `mangueras` tinyint(1) DEFAULT '0',
  `estado_volco` tinyint(1) DEFAULT '0',
  `soporte_volco` tinyint(1) DEFAULT '0',
  `tanque_combustible` tinyint(1) DEFAULT '0',
  `motor` tinyint(1) DEFAULT '0',
  `sistema_cargado` tinyint(1) DEFAULT '0',
  `ganchos_compuerta` tinyint(1) DEFAULT '0',
  `soportes_buge` tinyint(1) DEFAULT '0',
  `documentos` tinyint(1) DEFAULT '0',
  `gato` tinyint(1) DEFAULT '0',
  `cruceta` tinyint(1) DEFAULT '0',
  `taco` tinyint(1) DEFAULT '0',
  `caja_herramientas` tinyint(1) DEFAULT '0',
  `llanta_repuesto` tinyint(1) DEFAULT '0',
  `linterna` tinyint(1) DEFAULT '0',
  `senales_carretera` tinyint(1) DEFAULT '0',
  `botiquin` tinyint(1) DEFAULT '0',
  `extintor` tinyint(1) DEFAULT '0',
  `observaciones` text,
  `apto_para_trabajar` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_checklist_vehiculo_fecha` (`vehiculo_id`, `fecha`),
  UNIQUE KEY `uq_checklist_colaborador_fecha` (`colaborador_id`, `fecha`),
  KEY `idx_checklist_fecha` (`fecha`, `hora`),
  CONSTRAINT `checklists_diarios_ibfk_1` FOREIGN KEY (`vehiculo_id`) REFERENCES `vehiculos` (`id`),
  CONSTRAINT `checklists_diarios_ibfk_2` FOREIGN KEY (`colaborador_id`) REFERENCES `colaboradores` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- TABLA: inventario
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventario (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre_producto` varchar(150) NOT NULL,
  `sku` varchar(50) NOT NULL,
  `cantidad` int NOT NULL DEFAULT '0',
  `ubicacion` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sku` (`sku`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ============================================================
-- DATOS INICIALES (SEED)
-- ============================================================

-- Roles del sistema
INSERT INTO roles (id, nombre) VALUES (1, 'Admin'), (2, 'Conductor')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

-- Usuario administrador inicial
-- Documento: 11111
-- Clave:  12345  (debe cambiarla en el primer inicio de sesion)
INSERT INTO colaboradores (documento, nombre, password, rol_id, licencia_conducir, debe_cambiar_password)
VALUES ('11111', 'Administrador', '$2b$10$39p50K5ENpGM6812WkotHOpGDnNR6FtYZrkadZQ1EenAo1XVUmafa', 1, NULL, TRUE)
ON DUPLICATE KEY UPDATE documento = documento;

-- ------------------------------------------------------------
-- TABLA: notificaciones_config
-- Almacena los destinatarios que reciben alertas WhatsApp
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notificaciones_config (
  `id` int NOT NULL AUTO_INCREMENT,
  `colaborador_id` int NOT NULL,
  `telefono` varchar(20) NOT NULL,
  `recibir_alertas` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_colaborador` (`colaborador_id`),
  CONSTRAINT `notificaciones_config_ibfk_1` FOREIGN KEY (`colaborador_id`) REFERENCES `colaboradores` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- TABLA: notificaciones_enviadas
-- Tracking de notificaciones enviadas para evitar duplicados
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notificaciones_enviadas (
  `id` int NOT NULL AUTO_INCREMENT,
  `vehiculo_id` int NOT NULL,
  `tipo_documento` enum('SOAT','TECNOMECANICA','ACEITE') NOT NULL,
  `fecha_notificacion` date NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_notificacion` (`vehiculo_id`, `tipo_documento`, `fecha_notificacion`),
  CONSTRAINT `notificaciones_enviadas_ibfk_1` FOREIGN KEY (`vehiculo_id`) REFERENCES `vehiculos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ============================================================
-- TABLA: configuracion_whatsapp
-- Almacena ajustes del sistema de alertas WhatsApp
-- ============================================================
CREATE TABLE IF NOT EXISTS configuracion_whatsapp (
  `id` int NOT NULL DEFAULT 1,
  `hora_reporte` varchar(5) NOT NULL DEFAULT '09:00',
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT IGNORE INTO configuracion_whatsapp (id, hora_reporte, activo) VALUES (1, '09:00', 1);
