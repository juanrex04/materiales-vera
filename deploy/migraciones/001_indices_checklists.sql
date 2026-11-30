-- ============================================================
-- MIGRACIÓN 001 - Índices y unicidad de checklists_diarios
-- Ejecutar UNA vez sobre la base existente (TiDB / MySQL).
-- Las instalaciones nuevas ya los traen en schema_remoto.sql / database.sql.
-- ============================================================

-- 1) Verificar duplicados ANTES de crear los índices únicos.
--    Si alguna de estas consultas devuelve filas, hay que depurarlas
--    (dejar un solo checklist por vehículo/día y por conductor/día);
--    de lo contrario el ALTER TABLE fallará.
SELECT vehiculo_id, fecha, COUNT(*) AS total
FROM checklists_diarios
GROUP BY vehiculo_id, fecha
HAVING COUNT(*) > 1;

SELECT colaborador_id, fecha, COUNT(*) AS total
FROM checklists_diarios
GROUP BY colaborador_id, fecha
HAVING COUNT(*) > 1;

-- 2) Unicidad: un checklist por vehículo y por conductor al día.
--    Evita duplicados si dos conductores envían al mismo tiempo.
ALTER TABLE checklists_diarios
  ADD UNIQUE KEY `uq_checklist_vehiculo_fecha` (`vehiculo_id`, `fecha`),
  ADD UNIQUE KEY `uq_checklist_colaborador_fecha` (`colaborador_id`, `fecha`),
  ADD KEY `idx_checklist_fecha` (`fecha`, `hora`);

-- 3) Los índices simples quedan cubiertos por los compuestos (columna izquierda).
--    Opcional: eliminarlos para ahorrar espacio y escrituras.
-- ALTER TABLE checklists_diarios DROP INDEX `vehiculo_id`, DROP INDEX `colaborador_id`;

-- 4) Tabla de configuración (si la base se creó con un esquema anterior)
CREATE TABLE IF NOT EXISTS configuracion_whatsapp (
  `id` int NOT NULL DEFAULT 1,
  `hora_reporte` varchar(5) NOT NULL DEFAULT '09:00',
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
);
INSERT IGNORE INTO configuracion_whatsapp (id, hora_reporte, activo) VALUES (1, '09:00', 1);
