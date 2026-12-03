const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  execute: jest.fn(),
}));

const db = require('../src/config/database');
const app = require('../src/app');

const JWT_SECRET = process.env.JWT_SECRET || 'secreto_desarrollo';

describe('Pruebas de Flujo Completo (E2E simulado) - Calendario Académico', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Flujo encadenado: Login de profesor, consulta de materia, alta de examen y consulta filtrada', async () => {
    const passwordPlano = 'password123';
    const passwordHash = await bcrypt.hash(passwordPlano, 4);

    db.query
      .mockResolvedValueOnce([[{ id: 2, nombre: 'Prof. Gómez', email: 'profe@utn.edu.ar', password: passwordHash }]])
      .mockResolvedValueOnce([[{ nombre: 'profesor' }]]);

    const resLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'profe@utn.edu.ar', password: passwordPlano });

    expect(resLogin.statusCode).toBe(200);
    const tokenObtenido = resLogin.body.token;
    expect(tokenObtenido).toBeDefined();

    db.query.mockResolvedValueOnce([[
      {
        cuatrimestre_id: 3,
        cuatrimestre_numero: 3,
        materia_id: 10,
        materia_nombre: 'Programación III',
        profesor_id: 2,
      },
    ]]);

    const resCuatrimestres = await request(app).get('/api/cuatrimestres');
    expect(resCuatrimestres.statusCode).toBe(200);

    const materiaIdObtenida = resCuatrimestres.body[0].materias[0].id;
    expect(materiaIdObtenida).toBe(10);

    db.query.mockResolvedValueOnce([{ insertId: 101 }]);

    const resCrearExamen = await request(app)
      .post('/api/examenes')
      .set('Authorization', `Bearer ${tokenObtenido}`)
      .send({
        materia_id: materiaIdObtenida,
        fecha: '2026-12-10',
        titulo: 'Primer Parcial',
        unidades_evaluadas: 'Unidades 1, 2 y 3',
      });

    expect(resCrearExamen.statusCode).toBe(201);

    db.query.mockResolvedValueOnce([[
      {
        id: 101,
        materia_id: materiaIdObtenida,
        materia_nombre: 'Programación III',
        fecha: '2026-12-10',
        titulo: 'Primer Parcial',
        unidades_evaluadas: 'Unidades 1, 2 y 3',
      },
    ]]);

    const resExamenes = await request(app)
      .get(`/api/examenes?materia_id=${materiaIdObtenida}`);

    expect(resExamenes.statusCode).toBe(200);
    expect(resExamenes.body[0].materia_id).toBe(materiaIdObtenida);
  });

  test('Flujo de permisos: Bloquear creación de examen con un rol sin permisos (HTTP 403)', async () => {
    const tokenSinPermisos = jwt.sign(
      { id: 99, email: 'estudiante@utn.edu.ar', roles: ['estudiante'] },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .post('/api/examenes')
      .set('Authorization', `Bearer ${tokenSinPermisos}`)
      .send({
        materia_id: 10,
        fecha: '2026-12-15',
        titulo: 'Primer Parcial',
        unidades_evaluadas: 'Unidades 1 y 2',
      });

    expect(res.statusCode).toBe(403);
  });
});