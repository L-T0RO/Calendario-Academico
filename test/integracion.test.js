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

describe('Pruebas de Integración - Endpoints de la API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/cuatrimestres - Devuelve listado de cuatrimestres con HTTP 200', async () => {
    mockDbRows([
      {
        cuatrimestre_id: 1,
        cuatrimestre_numero: 1,
        materia_id: 1,
        materia_nombre: 'Matemática I',
        profesor_id: null,
      },
    ]);

    const res = await request(app).get('/api/cuatrimestres');

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].numero).toBe(1);
    expect(res.body[0].materias).toHaveLength(1);
  });

  test('GET /api/examenes - Devuelve listado de exámenes con HTTP 200', async () => {
    mockDbRows([
      {
        id: 1,
        materia_id: 10,
        materia_nombre: 'Programación III',
        titulo: 'Primer Parcial',
        fecha: '2026-10-15',
        unidades_evaluadas: 'Unidades 1 y 2',
      },
    ]);

    const res = await request(app).get('/api/examenes');

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
  });

  test('GET /api/endpoint-inexistente - Devuelve HTTP 404 para ruta no registrada', async () => {
    const res = await request(app).get('/api/endpoint-inexistente');

    expect(res.statusCode).toBe(404);
  });

  test('POST /api/examenes - Manejar cuerpo JSON vacío devolviendo HTTP 400', async () => {
    const tokenDirector = jwt.sign(
      { id: 1, email: 'director@utn.edu.ar', roles: ['director'] },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .post('/api/examenes')
      .set('Authorization', `Bearer ${tokenDirector}`)
      .send({});

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Todos los campos del examen son obligatorios.');
  });

  test('POST /api/examenes - Crea examen correctamente con datos válidos y devuelve HTTP 201', async () => {
    const tokenProfesor = jwt.sign(
      { id: 2, email: 'profe@utn.edu.ar', roles: ['profesor'] },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    db.query.mockResolvedValue([{ insertId: 15 }]);

    const res = await request(app)
      .post('/api/examenes')
      .set('Authorization', `Bearer ${tokenProfesor}`)
      .send({
        materia_id: 10,
        fecha: '2026-10-20',
        titulo: 'Primer Parcial',
        unidades_evaluadas: 'Unidades 1, 2 y 3',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.message).toBe('Examen creado exitosamente');
  });
});