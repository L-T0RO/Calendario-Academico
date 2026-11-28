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

describe('Pruebas de Integración - Endpoints sin foco en Auth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/cuatrimestres - Devuelve listado de cuatrimestres con HTTP 200', async () => {
    mockDbRows([
      {
        cuatrimestre_id: 1,
        numero: 1,
        materia_id: 1,
        materia_nombre: 'Matemática I',
        profesor_id: null,
      },
    ]);

    const res = await request(app).get('/api/cuatrimestres');

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('GET /api/examenes - Responde sin error interno ante consulta válida', async () => {
    const tokenDirector = jwt.sign(
      { id: 1, email: 'director@utn.edu.ar', rol: 'director' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    mockDbRows([{ id: 1, materia: 'Programación IV' }]);

    const res = await request(app)
      .get('/api/examenes')
      .set('Authorization', `Bearer ${tokenDirector}`);

    expect([200, 201]).toContain(res.statusCode);
    expect(res.statusCode).toBeLessThan(500);
  });

  test('GET /api/endpoint-inexistente - Devuelve HTTP 404 para ruta no registrada', async () => {
    const res = await request(app).get('/api/endpoint-inexistente');

    expect(res.statusCode).toBe(404);
  });

  test('POST /api/examenes - Manejar cuerpo JSON vacío sin error de servidor', async () => {
    const tokenDirector = jwt.sign(
      { id: 1, email: 'director@utn.edu.ar', rol: 'director' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .post('/api/examenes')
      .set('Authorization', `Bearer ${tokenDirector}`)
      .send({});

    expect(res.statusCode).toBeLessThan(500);
    expect([400, 401, 403]).toContain(res.statusCode);
  });
});