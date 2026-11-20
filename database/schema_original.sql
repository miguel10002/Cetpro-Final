-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 02-11-2026 a las 12:46:39
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `cetpro_la_libertad_db`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `carreras`
--

CREATE TABLE `carreras` (
  `id` varchar(50) NOT NULL,
  `numero` int(11) NOT NULL,
  `nombre` varchar(150) NOT NULL,
  `route_slug` varchar(100) NOT NULL,
  `category` enum('computacion','gastronomia','belleza','servicios') NOT NULL DEFAULT 'servicios',
  `badge` varchar(50) NOT NULL DEFAULT 'Técnico',
  `horas` varchar(50) NOT NULL DEFAULT '1,020 hrs',
  `cupo_total` int(11) NOT NULL DEFAULT 25,
  `costo_modulo` decimal(10,2) NOT NULL DEFAULT 105.00,
  `activa` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `carreras`
--

INSERT INTO `carreras` (`id`, `numero`, `nombre`, `route_slug`, `category`, `badge`, `horas`, `cupo_total`, `costo_modulo`, `activa`, `created_at`) VALUES
('carrera-1', 1, 'Operaciones Auxiliares en Administración y Archivo', 'operaciones-auxiliares-en-administracion-y-archivo', 'servicios', 'Administración', '1,020 hrs', 25, 105.00, 1, '2026-10-21 13:04:18'),
('carrera-10', 10, 'Soldadura Estructural y Carpintería Metálica', 'soldadura-estructural-y-carpinteria-metalica', 'servicios', 'Metalmecánica', '1,020 hrs', 25, 105.00, 1, '2026-10-21 13:04:18'),
('carrera-2', 2, 'Peluquería y Barbería', 'peluqueria-y-barberia', 'belleza', 'Estética', '1,020 hrs', 25, 105.00, 1, '2026-10-21 13:04:18'),
('carrera-3', 3, 'Panadería y Pastelería', 'panaderia-y-pasteleria', 'gastronomia', 'Gastronomía', '1,020 hrs', 25, 105.00, 1, '2026-10-21 13:04:18'),
('carrera-4', 4, 'Cocina y Repostería', 'cocina-y-reposteria', 'gastronomia', 'Gastronomía', '1,020 hrs', 25, 105.00, 1, '2026-10-21 13:04:18'),
('carrera-5', 5, 'Confección Textil y Modistería', 'confeccion-textil-y-modistera', 'servicios', 'Industria Textil', '1,020 hrs', 25, 105.00, 1, '2026-10-21 13:04:18'),
('carrera-6', 6, 'Electricidad e Instalaciones Residenciales', 'electricidad-e-instalaciones-residenciales', 'servicios', 'Electrotecnia', '1,020 hrs', 25, 105.00, 1, '2026-10-21 13:04:18'),
('carrera-7', 7, 'Mecánica de Motos y Vehículos Menores', 'mecanica-de-motos-y-vehiculos-menores', 'servicios', 'Mecánica', '1,020 hrs', 25, 105.00, 1, '2026-10-21 13:04:18'),
('carrera-8', 8, 'Soporte Técnico de Equipos de Cómputo', 'soporte-tecnico-de-equipos-de-computo', 'computacion', 'Tecnología', '1,020 hrs', 25, 105.00, 1, '2026-10-21 13:04:18'),
('carrera-9', 9, 'Diseño Gráfico Publicitario y Medios Digitales', 'diseno-grafico-publicitario-y-medios-digitales', 'computacion', 'Tecnología', '1,020 hrs', 25, 105.00, 1, '2026-10-21 13:04:18');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `costos_config`
--

CREATE TABLE `costos_config` (
  `id` int(11) NOT NULL,
  `concepto` varchar(100) NOT NULL DEFAULT 'Derecho de Matrícula Modular',
  `costo_total` decimal(10,2) NOT NULL DEFAULT 105.00,
  `pago_parcial_permitido` tinyint(1) NOT NULL DEFAULT 1,
  `porcentaje_parcial` decimal(5,2) NOT NULL DEFAULT 50.00,
  `monto_parcial` decimal(10,2) NOT NULL DEFAULT 52.50,
  `moneda` varchar(10) NOT NULL DEFAULT 'PEN (S/)',
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `costos_config`
--

INSERT INTO `costos_config` (`id`, `concepto`, `costo_total`, `pago_parcial_permitido`, `porcentaje_parcial`, `monto_parcial`, `moneda`, `activo`, `updated_at`) VALUES
(1, 'Derecho de Matrícula Modular 2026', 105.00, 1, 50.00, 52.50, 'S/', 1, '2026-10-21 13:04:18');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `estudiantes`
--

CREATE TABLE `estudiantes` (
  `dni` varchar(15) NOT NULL,
  `tipo_documento` varchar(20) NOT NULL DEFAULT 'DNI',
  `nombres` varchar(100) NOT NULL,
  `apellido_paterno` varchar(80) NOT NULL,
  `apellido_materno` varchar(80) NOT NULL,
  `nombre_completo` varchar(200) NOT NULL,
  `fecha_nacimiento` date NOT NULL DEFAULT '2001-05-14',
  `edad` int(11) NOT NULL DEFAULT 24,
  `sexo` enum('Masculino','Femenino') NOT NULL DEFAULT 'Masculino',
  `estado_civil` varchar(50) NOT NULL DEFAULT 'Soltero(a)',
  `grado_instruccion` varchar(100) NOT NULL DEFAULT 'Secundaria Completa',
  `telefono` varchar(20) NOT NULL,
  `email` varchar(120) NOT NULL,
  `domicilio` varchar(200) NOT NULL,
  `departamento` varchar(80) NOT NULL DEFAULT 'Ayacucho',
  `provincia` varchar(80) NOT NULL DEFAULT 'Huamanga',
  `distrito` varchar(80) NOT NULL DEFAULT 'Huamanga',
  `estado_estudiante` enum('ACTIVO','RETIRADO','ELIMINADO') NOT NULL DEFAULT 'ACTIVO',
  `motivo_baja` text DEFAULT NULL,
  `fecha_baja` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `matriculas`
--

CREATE TABLE `matriculas` (
  `id` varchar(30) NOT NULL,
  `dni` varchar(15) NOT NULL,
  `carrera_id` varchar(50) NOT NULL,
  `carrera_nombre` varchar(150) NOT NULL,
  `modulo_numero` int(11) NOT NULL DEFAULT 1,
  `modulo_nombre` varchar(200) NOT NULL,
  `turno` varchar(50) NOT NULL DEFAULT 'Mañana',
  `periodo` varchar(20) NOT NULL DEFAULT '2026-I',
  `fecha_registro` date NOT NULL,
  `fecha_inicio_plazo` varchar(50) NOT NULL,
  `fecha_limite_matricula` varchar(50) NOT NULL,
  `monto_total` decimal(10,2) NOT NULL DEFAULT 105.00,
  `monto_pagado` decimal(10,2) NOT NULL DEFAULT 0.00,
  `porcentaje_pagado` int(11) NOT NULL DEFAULT 0,
  `saldo_pendiente` decimal(10,2) NOT NULL DEFAULT 105.00,
  `estado` enum('PAGADO','PAGO PARCIAL','PENDIENTE DE PAGO','PENDIENTE','VENCIDA','RECHAZADO') NOT NULL DEFAULT 'PENDIENTE DE PAGO',
  `estado_pago` varchar(50) NOT NULL DEFAULT 'PENDIENTE DE PAGO',
  `metodo_pago` varchar(100) NOT NULL DEFAULT 'Efectivo en Caja Institucional',
  `codigo_comprobante` varchar(50) DEFAULT NULL,
  `recibo_caja` varchar(50) DEFAULT NULL,
  `fecha_pago` varchar(50) DEFAULT NULL,
  `fecha_aceptacion` varchar(50) DEFAULT NULL,
  `tipo` enum('NUEVA MATRICULA','PREMATRICULA') NOT NULL DEFAULT 'NUEVA MATRICULA',
  `estado_matricula` varchar(50) NOT NULL DEFAULT 'PENDIENTE DE CONVALIDACIÓN',
  `estado_estudiante` enum('ACTIVO','RETIRADO','ELIMINADO') NOT NULL DEFAULT 'ACTIVO',
  `motivo_baja` text DEFAULT NULL,
  `fecha_baja` varchar(50) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `modulos`
--

CREATE TABLE `modulos` (
  `id` int(11) NOT NULL,
  `carrera_id` varchar(50) NOT NULL,
  `numero` int(11) NOT NULL,
  `nombre` varchar(200) NOT NULL,
  `horas` int(11) NOT NULL DEFAULT 255,
  `costo` decimal(10,2) NOT NULL DEFAULT 105.00,
  `activo` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `modulos`
--

INSERT INTO `modulos` (`id`, `carrera_id`, `numero`, `nombre`, `horas`, `costo`, `activo`) VALUES
(1, 'carrera-1', 1, 'Fundamentos de Trámite Documentario y Archivo', 255, 105.00, 1),
(2, 'carrera-1', 2, 'Herramientas Digitales y Redacción Empresarial', 255, 105.00, 1),
(3, 'carrera-1', 3, 'Atención al Usuario y Protocolo de Mesa de Partes', 255, 105.00, 1),
(4, 'carrera-1', 4, 'Gestión de Almacén y Control de Suministros', 255, 105.00, 1),
(5, 'carrera-2', 1, 'Tratamientos Capilares y Cuidados del Cabello', 255, 105.00, 1),
(6, 'carrera-2', 2, 'Corte de Cabello y Diseños Urbanos', 255, 105.00, 1),
(7, 'carrera-2', 3, 'Tinte, Mechas y Colorimetría Profesional', 255, 105.00, 1),
(8, 'carrera-2', 4, 'Peinados de Fiesta y Maquillaje Social', 255, 105.00, 1),
(9, 'carrera-3', 1, 'Panificación Artesanal y Masas Fermentadas', 255, 105.00, 1),
(10, 'carrera-3', 2, 'Elaboración de Masas Dulces y Bollería Fina', 255, 105.00, 1),
(11, 'carrera-3', 3, 'Pastelería Creativa, Queques y Tortas Temáticas', 255, 105.00, 1),
(12, 'carrera-3', 4, 'Emprendimiento y Costos en Panadería Comercial', 255, 105.00, 1),
(13, 'carrera-4', 1, 'Cocina Peruana Tradicional y Regional', 255, 105.00, 1),
(14, 'carrera-4', 2, 'Pescados, Mariscos y Cocina Marina', 255, 105.00, 1),
(15, 'carrera-4', 3, 'Postres Clásicos, Heladería y Pastelería Fina', 255, 105.00, 1),
(16, 'carrera-4', 4, 'Gestión de Banquetes y Catering para Eventos', 255, 105.00, 1),
(17, 'carrera-5', 1, 'Operatividad y Mantenimiento de Máquinas de Coser', 255, 105.00, 1),
(18, 'carrera-5', 2, 'Patronaje y Armado de Ropa Infantil y Juvenil', 255, 105.00, 1),
(19, 'carrera-5', 3, 'Confección de Prendas de Vestir de Dama y Caballero', 255, 105.00, 1),
(20, 'carrera-5', 4, 'Acabados Finos, Modistería y Control de Calidad', 255, 105.00, 1),
(21, 'carrera-6', 1, 'Seguridad y Mediciones en Circuitos Eléctricos', 255, 105.00, 1),
(22, 'carrera-6', 2, 'Instalaciones Eléctricas Interiores Residenciales', 255, 105.00, 1),
(23, 'carrera-6', 3, 'Tableros de Distribución y Dispositivos de Protección', 255, 105.00, 1),
(24, 'carrera-6', 4, 'Mantenimiento de Redes Eléctricas y Domótica Básica', 255, 105.00, 1),
(25, 'carrera-7', 1, 'Mantenimiento Preventivo y Motores de 2 y 4 Tiempos', 255, 105.00, 1),
(26, 'carrera-7', 2, 'Sistemas de Transmisión, Embrague y Frenos', 255, 105.00, 1),
(27, 'carrera-7', 3, 'Sistema Eléctrico, Encendido y Carga de Motos', 255, 105.00, 1),
(28, 'carrera-7', 4, 'Diagnóstico Electrónico e Inyección en Motos', 255, 105.00, 1),
(29, 'carrera-8', 1, 'Diagnóstico y Reparación de Hardware de PC y Laptops', 255, 105.00, 1),
(30, 'carrera-8', 2, 'Instalación y Configuración de Sistemas Operativos', 255, 105.00, 1),
(31, 'carrera-8', 3, 'Cableado Estructurado y Redes LAN Inalámbricas', 255, 105.00, 1),
(32, 'carrera-8', 4, 'Mantenimiento de Servidores y Ciberseguridad Básica', 255, 105.00, 1),
(33, 'carrera-9', 1, 'Identidad Visual, Ilustración Digital y Vectorial', 255, 105.00, 1),
(34, 'carrera-9', 2, 'Retoque Fotográfico Digital y Fotomontaje Comercial', 255, 105.00, 1),
(35, 'carrera-9', 3, 'Diseño Editorial, Diagramación e Imprenta Publicitaria', 255, 105.00, 1),
(36, 'carrera-9', 4, 'Marketing Visual y Contenido para Redes Sociales', 255, 105.00, 1),
(37, 'carrera-10', 1, 'Trazado, Corte y Habilitado de Perfiles Metálicos', 255, 105.00, 1),
(38, 'carrera-10', 2, 'Soldadura por Arco Eléctrico SMAW en Posiciones Básicas', 255, 105.00, 1),
(39, 'carrera-10', 3, 'Fabricación de Puertas, Ventanas y Estructuras Livianas', 255, 105.00, 1),
(40, 'carrera-10', 4, 'Soldadura MIG/MAG y Control de Ensayos No Destructivos', 255, 105.00, 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `pagos_caja`
--

CREATE TABLE `pagos_caja` (
  `id` int(11) NOT NULL,
  `codigo_comprobante` varchar(50) NOT NULL,
  `matricula_id` varchar(30) NOT NULL,
  `dni_estudiante` varchar(15) NOT NULL,
  `nombre_estudiante` varchar(200) NOT NULL,
  `carrera` varchar(150) NOT NULL,
  `modulo_numero` int(11) NOT NULL DEFAULT 1,
  `periodo` varchar(20) NOT NULL DEFAULT '2026-I',
  `monto_abonado` decimal(10,2) NOT NULL,
  `porcentaje` int(11) NOT NULL,
  `saldo_restante` decimal(10,2) NOT NULL DEFAULT 0.00,
  `metodo_pago` varchar(100) NOT NULL DEFAULT 'Efectivo en Caja Institucional',
  `cajero_usuario` varchar(100) NOT NULL DEFAULT 'Secretaría Académica Central',
  `fecha_hora_pago` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `periodos_academicos`
--

CREATE TABLE `periodos_academicos` (
  `id` int(11) NOT NULL,
  `codigo` varchar(20) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `fecha_inicio` date NOT NULL,
  `fecha_cierre` date NOT NULL,
  `plazo_dias_reserva` int(11) NOT NULL DEFAULT 5,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `periodos_academicos`
--

INSERT INTO `periodos_academicos` (`id`, `codigo`, `nombre`, `fecha_inicio`, `fecha_cierre`, `plazo_dias_reserva`, `activo`, `created_at`) VALUES
(1, '2026-I', 'Semestre Académico 2026 - I', '2026-03-01', '2026-07-31', 5, 1, '2026-10-21 13:04:18'),
(2, '2026-II', 'Semestre Académico 2026 - II', '2026-08-01', '2026-12-20', 5, 0, '2026-10-21 13:04:18');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `turnos`
--

CREATE TABLE `turnos` (
  `id` int(11) NOT NULL,
  `nombre` varchar(50) NOT NULL,
  `horario` varchar(100) NOT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `descripcion` varchar(150) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `turnos`
--

INSERT INTO `turnos` (`id`, `nombre`, `horario`, `activo`, `descripcion`) VALUES
(1, 'Mañana', '08:00 am - 01:00 pm', 1, 'Turno matutino de clases prácticas'),
(2, 'Tarde', '01:00 pm - 06:00 pm', 1, 'Turno vespertino de clases prácticas'),
(3, 'Noche', '06:00 pm - 10:00 pm', 0, 'Turno nocturno (desactivado temporalmente)');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `nombre_completo` varchar(150) NOT NULL,
  `cargo` varchar(100) DEFAULT 'Directivo Institucional',
  `rol` enum('directorado','secretaria') NOT NULL DEFAULT 'directorado',
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `ultimo_acceso` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`id`, `username`, `email`, `password`, `nombre_completo`, `cargo`, `rol`, `activo`, `ultimo_acceso`, `created_at`, `updated_at`) VALUES
(1, 'director', 'direcotiado@gmail.com', 'Xak29874#', 'Dirección General CETPRO La Libertad', 'Director General', 'directorado', 1, NULL, '2026-10-21 13:04:18', '2026-10-21 13:04:18'),
(2, 'secretaria1', 'secretaria@cetprolalibertad.edu.pe', 'Secretaria2026#', 'Secretaría Académica Central', 'Secretaria Académica', 'secretaria', 1, NULL, '2026-10-21 13:04:18', '2026-10-21 13:04:18');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `carreras`
--
ALTER TABLE `carreras`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `numero` (`numero`),
  ADD UNIQUE KEY `nombre` (`nombre`),
  ADD UNIQUE KEY `route_slug` (`route_slug`);

--
-- Indices de la tabla `costos_config`
--
ALTER TABLE `costos_config`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `estudiantes`
--
ALTER TABLE `estudiantes`
  ADD PRIMARY KEY (`dni`),
  ADD KEY `idx_estudiante_estado` (`estado_estudiante`);

--
-- Indices de la tabla `matriculas`
--
ALTER TABLE `matriculas`
  ADD PRIMARY KEY (`id`),
  ADD KEY `carrera_id` (`carrera_id`),
  ADD KEY `idx_mat_dni` (`dni`),
  ADD KEY `idx_mat_estado` (`estado`),
  ADD KEY `idx_mat_periodo` (`periodo`);

--
-- Indices de la tabla `modulos`
--
ALTER TABLE `modulos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `carrera_id` (`carrera_id`);

--
-- Indices de la tabla `pagos_caja`
--
ALTER TABLE `pagos_caja`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `codigo_comprobante` (`codigo_comprobante`),
  ADD KEY `matricula_id` (`matricula_id`);

--
-- Indices de la tabla `periodos_academicos`
--
ALTER TABLE `periodos_academicos`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `codigo` (`codigo`);

--
-- Indices de la tabla `turnos`
--
ALTER TABLE `turnos`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `nombre` (`nombre`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `costos_config`
--
ALTER TABLE `costos_config`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `modulos`
--
ALTER TABLE `modulos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=41;

--
-- AUTO_INCREMENT de la tabla `pagos_caja`
--
ALTER TABLE `pagos_caja`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `periodos_academicos`
--
ALTER TABLE `periodos_academicos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de la tabla `turnos`
--
ALTER TABLE `turnos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `matriculas`
--
ALTER TABLE `matriculas`
  ADD CONSTRAINT `matriculas_ibfk_1` FOREIGN KEY (`dni`) REFERENCES `estudiantes` (`dni`) ON DELETE CASCADE,
  ADD CONSTRAINT `matriculas_ibfk_2` FOREIGN KEY (`carrera_id`) REFERENCES `carreras` (`id`);

--
-- Filtros para la tabla `modulos`
--
ALTER TABLE `modulos`
  ADD CONSTRAINT `modulos_ibfk_1` FOREIGN KEY (`carrera_id`) REFERENCES `carreras` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `pagos_caja`
--
ALTER TABLE `pagos_caja`
  ADD CONSTRAINT `pagos_caja_ibfk_1` FOREIGN KEY (`matricula_id`) REFERENCES `matriculas` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
