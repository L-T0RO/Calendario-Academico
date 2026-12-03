jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  execute: jest.fn(),
}));

const {
  ExamBuilder,
  UserFactory,
  Director,
  Profesor,
  agruparCuatrimestres,
} = require('../src/controllers/examController');

describe('Pruebas Unitarias - Lógica Real de examController.js', () => {
  describe('ExamBuilder', () => {
    test('Construye correctamente el arreglo de parámetros cuando todos los datos son válidos', () => {
      const params = new ExamBuilder()
        .setMateriaId(10)
        .setFecha('2026-11-15')
        .setTitulo('Primer Parcial')
        .setUnidadesEvaluadas('Unidades 1, 2 y 3')
        .setCreadoPor(1)
        .build();

      expect(params).toEqual([
        10,
        '2026-11-15',
        'Primer Parcial',
        'Unidades 1, 2 y 3',
        1,
      ]);
    });

    test('Lanza error si falta algún campo obligatorio del examen', () => {
      const builderIncompleto = new ExamBuilder()
        .setMateriaId(10)
        .setFecha('2026-11-15');

      expect(() => builderIncompleto.build()).toThrow(
        'Todos los campos del examen son obligatorios.'
      );
    });
  });

  describe('agruparCuatrimestres', () => {
    test('Agrupa filas planas de SQL en estructura anidada de cuatrimestres con materias', () => {
      const filasSql = [
        { cuatrimestre_id: 1, cuatrimestre_numero: 1, materia_id: 1, materia_nombre: 'Matemática I', profesor_id: null },
        { cuatrimestre_id: 1, cuatrimestre_numero: 1, materia_id: 4, materia_nombre: 'Inglés I', profesor_id: 6 },
        { cuatrimestre_id: 2, cuatrimestre_numero: 2, materia_id: 5, materia_nombre: 'Matemática II', profesor_id: 2 },
      ];

      const resultado = agruparCuatrimestres(filasSql);

      expect(resultado).toHaveLength(2);
      expect(resultado[0]).toEqual({
        id: 1,
        numero: 1,
        materias: [
          { id: 1, nombre: 'Matemática I', profesor_id: null },
          { id: 4, nombre: 'Inglés I', profesor_id: 6 },
        ],
      });
      expect(resultado[1].materias).toHaveLength(1);
    });

    test('Devuelve arreglo vacío de materias cuando un cuatrimestre no tiene asignaturas', () => {
      const filasSql = [
        { cuatrimestre_id: 4, cuatrimestre_numero: 4, materia_id: null, materia_nombre: null, profesor_id: null },
      ];

      const resultado = agruparCuatrimestres(filasSql);

      expect(resultado).toHaveLength(1);
      expect(resultado[0].materias).toEqual([]);
    });
  });

  describe('UserFactory', () => {
    test('Instancia Director en modo director y Profesor cuando alterna a modo profesor', () => {
      const userData = { id: 1, email: 'director@utn.edu.ar', roles: ['director', 'profesor'] };

      const comoDirector = UserFactory.createUser(userData, 'director');
      const comoProfesor = UserFactory.createUser(userData, 'profesor');

      expect(comoDirector).toBeInstanceOf(Director);
      expect(comoProfesor).toBeInstanceOf(Profesor);
    });

    test('Lanza error cuando el rol no es reconocido', () => {
      expect(() =>
        UserFactory.createUser({ id: 9, email: 'x@utn.edu.ar', roles: ['invitado'] })
      ).toThrow('Rol no reconocido para gestionar materias.');
    });
  });
});