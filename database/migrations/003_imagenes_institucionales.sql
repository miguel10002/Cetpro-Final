CREATE TABLE IF NOT EXISTS imagenes_institucionales (
    seccion VARCHAR(12) NOT NULL,
    clave VARCHAR(80) NOT NULL,
    revision VARCHAR(64) NULL,
    contenido LONGBLOB NULL,
    titulo VARCHAR(120) NULL,
    categoria VARCHAR(20) NULL,
    PRIMARY KEY (seccion, clave)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
