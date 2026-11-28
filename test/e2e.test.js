
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  execute: jest.fn(),
}));

const db = require('../src/config/database');
const app = require('../src/app');

const JWT_SECRET = process.env.JWT_SECRET || 'secreto_desarrollo';

const mockDbRows = (rows) => {
  db.query.mockResolvedValue([rows, []]);
  db.execute.mockResolvedValue([rows, []]);
};

describe('Pruebas End-to-End - Calendario Académico', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Caso de uso E2E: Consultar cuatrimestre y materia, luego consultar exámenes del plan', async () => {
    const tokenDirector = jwt.sign(
      { id: 1, email: 'director@utn.edu.ar', rol: 'director' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    mockDbRows([
      {
        cuatrimestre_id: 3,
        numero: 3,
        materia_id: 10,
        materia_nombre: 'Programación III',
        profesor_id: null,
      },
    ]);

    const resCuatrimestres = await request(app).get('/api/cuatrimestres');
    expect(resCuatrimestres.statusCode).toBe(200);
    expect(Array.isArray(resCuatrimestres.body)).toBe(true);

    mockDbRows([
      {
        id: 101,
        materia_id: 10,
        materia: 'Programación III',
        fecha: '2026-12-10',
      },
    ]);

    const resExamenes = await request(app)
      .get('/api/examenes')
      .set('Authorization', `Bearer ${tokenDirector}`);

    expect([200, 201]).toContain(resExamenes.statusCode);
    expect(resExamenes.statusCode).toBeLessThan(500);
  });

  test('Flujo E2E: Bloquear creación de examen con rol exclusivo de director (HTTP 403)', async () => {
    const tokenSoloDirector = jwt.sign(
      { id: 1, email: 'director@utn.edu.ar', rol: 'director' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .post('/api/examenes')
      .set('Authorization', `Bearer ${tokenSoloDirector}`)
      .send({ materia: 'Programación IV', fecha: '2026-12-15' });

    expect(res.statusCode).toBe(403);
  });
});