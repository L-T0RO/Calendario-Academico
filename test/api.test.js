const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  execute: jest.fn(),
}));

const db = require('../src/config/database');
const app = require('../src/app');

describe('Pruebas de Autenticación y Seguridad API - Taller III', () => {
  const JWT_SECRET = process.env.JWT_SECRET || 'secreto_desarrollo';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Casos Normales', () => {
    test('GET /api/cuatrimestres - Listar cuatrimestres (HTTP 200)', async () => {
      const mockRows = [
        { cuatrimestre_id: 1, cuatrimestre_numero: 1, materia_id: 1, materia_nombre: 'Matemática I', profesor_id: null },
        { cuatrimestre_id: 2, cuatrimestre_numero: 2, materia_id: 5, materia_nombre: 'Matemática II', profesor_id: null },
      ];

      db.query.mockResolvedValue([mockRows]);
      db.execute.mockResolvedValue([mockRows]);

      const res = await request(app).get('/api/cuatrimestres');

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(2);
    });

    test('Acceso a ruta protegida con JWT válido de Director (HTTP 200)', async () => {
      const tokenDirector = jwt.sign(
        { id: 1, email: 'director@utn.edu.ar', roles: ['director'] },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      db.query.mockResolvedValue([[{ id: 2, nombre: 'Juan Pérez', email: 'juan@utn.edu.ar', roles_str: 'profesor', roles_ids_str: '2' }]]);

      const res = await request(app)
        .get('/api/profesores')
        .set('Authorization', `Bearer ${tokenDirector}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe('Casos de Error', () => {
    test('POST /api/auth/login - Rechazar credenciales vacías (HTTP 400)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: '', password: '' });

      expect(res.statusCode).toBe(400);
    });

    test('POST /api/auth/login - Rechazar credenciales inexistentes (HTTP 401)', async () => {
      db.query.mockResolvedValue([[]]);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'noexiste@utn.edu.ar', password: 'password123' });

      expect(res.statusCode).toBe(401);
    });

    test('Rechazar peticiones sin token JWT (HTTP 403)', async () => {
      const res = await request(app)
        .post('/api/examenes')
        .send({ materia_id: 1, fecha: '2026-10-15', titulo: 'Parcial 1', unidades_evaluadas: 'Unidades 1 y 2' });

      expect(res.statusCode).toBe(403);
    });
  });

  describe('Casos Límite', () => {
    test('Rechazar JWT expirado (HTTP 401)', async () => {
      const tokenExpirado = jwt.sign(
        { id: 2, roles: ['director'] },
        JWT_SECRET,
        { expiresIn: '-10s' }
      );

      const res = await request(app)
        .post('/api/examenes')
        .set('Authorization', `Bearer ${tokenExpirado}`)
        .send({ materia_id: 1, fecha: '2026-10-15', titulo: 'Parcial 1', unidades_evaluadas: 'Unidades 1 y 2' });

      expect(res.statusCode).toBe(401);
    });

    test('Ruta inexistente devuelve HTTP 404', async () => {
      const res = await request(app).get('/api/endpoint-inexistente');
      expect(res.statusCode).toBe(404);
    });
  });
});