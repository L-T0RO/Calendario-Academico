const validarDatosExamen = (datos) => {
  const errores = [];
  if (!datos || typeof datos.materia !== 'string' || datos.materia.trim() === '') {
    errores.push('La materia es obligatoria');
  }
  if (datos && datos.cuatrimestre_id !== undefined && Number(datos.cuatrimestre_id) <= 0) {
    errores.push('El cuatrimestre_id debe ser mayor a 0');
  }
  return errores;
};

const formatearCuatrimestreConMaterias = (filas) => {
  const mapa = new Map();

  for (const fila of filas) {
    if (!mapa.has(fila.numero)) {
      mapa.set(fila.numero, {
        id: fila.cuatrimestre_id ?? fila.id,
        numero: fila.numero,
        materias: [],
      });
    }
    if (fila.materia_id) {
      mapa.get(fila.numero).materias.push({
        id: fila.materia_id,
        nombre: fila.materia_nombre,
        profesor_id: fila.profesor_id ?? null,
      });
    }
  }

  return Array.from(mapa.values());
};



describe('Pruebas Unitarias - Lógica del Calendario Académico', () => {
  test('Valida correctamente datos completos de un examen', () => {
    const errores = validarDatosExamen({ materia: 'Programación IV', cuatrimestre_id: 3 });
    expect(errores).toHaveLength(0);
  });

  test('Detecta materia vacía y cuatrimestre_id inválido', () => {
    const errores = validarDatosExamen({ materia: '   ', cuatrimestre_id: 0 });
    expect(errores).toContain('La materia es obligatoria');
    expect(errores).toContain('El cuatrimestre_id debe ser mayor a 0');
  });

  test('Agrupa filas planas en estructura de cuatrimestres con materias', () => {
    const resultado = formatearCuatrimestreConMaterias([
      { cuatrimestre_id: 1, numero: 1, materia_id: 1, materia_nombre: 'Matemática I', profesor_id: null },
      { cuatrimestre_id: 1, numero: 1, materia_id: 4, materia_nombre: 'Inglés I', profesor_id: 6 },
    ]);

    expect(resultado).toHaveLength(1);
    expect(resultado[0].numero).toBe(1);
    expect(resultado[0].materias).toHaveLength(2);
  });
});