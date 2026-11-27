import type { Database } from "../../../src/database/connection";
import { PgEnrollmentRepository } from "../../../src/modules/enrollments/enrollments.repository";

// Remove diferenças de formatação (espaços e quebras de linha) do SQL.
const normalizeSql = (sql: string) => sql.replace(/\s+/g, " ").trim();

// Colunas com os aliases em camelCase usados no RETURNING e nas consultas.
const columns =
  'student_ra AS "studentRa", course_id AS "courseId", enrolled_at AS "enrolledAt"';

describe("PgEnrollmentRepository", () => {
  const enrollment = {
    studentRa: 123,
    courseId: 7,
    enrolledAt: new Date("2026-01-15T12:00:00.000Z"),
  };

  let query: jest.Mock<Promise<{ rows: unknown[] }>, [string, unknown[]?]>;
  let repository: PgEnrollmentRepository;

  beforeEach(() => {
    query = jest.fn();
    // query é genérica na interface; a conversão adapta o mock a essa assinatura.
    const db: Database = { query: query as unknown as Database["query"] };
    repository = new PgEnrollmentRepository(db);
  });

  test("create insere a matrícula e retorna a linha criada em camelCase", async () => {
    query.mockResolvedValue({ rows: [enrollment] });

    await expect(repository.create(123, 7)).resolves.toStrictEqual({
      studentRa: 123,
      courseId: 7,
      enrolledAt: new Date("2026-01-15T12:00:00.000Z"),
    });

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, values] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      `INSERT INTO enrollments (student_ra, course_id) VALUES ($1, $2) RETURNING ${columns}`,
    );
    expect(values).toEqual([123, 7]);
  });

  test("findAll retorna as linhas ordenadas por aluno e disciplina, sem parâmetros", async () => {
    const rows = [enrollment, { ...enrollment, courseId: 8 }];
    query.mockResolvedValue({ rows });

    await expect(repository.findAll()).resolves.toEqual(rows);

    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]).toHaveLength(1);
    expect(normalizeSql(query.mock.calls[0][0])).toBe(
      `SELECT ${columns} FROM enrollments ORDER BY student_ra, course_id`,
    );
  });

  test("findAll retorna uma lista vazia quando não há linhas", async () => {
    query.mockResolvedValue({ rows: [] });

    await expect(repository.findAll()).resolves.toEqual([]);
  });

  test("findOne filtra pelos dois identificadores e retorna a primeira linha", async () => {
    query.mockResolvedValue({ rows: [enrollment] });

    await expect(repository.findOne(123, 7)).resolves.toStrictEqual({
      studentRa: 123,
      courseId: 7,
      enrolledAt: new Date("2026-01-15T12:00:00.000Z"),
    });

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, values] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      `SELECT ${columns} FROM enrollments WHERE student_ra = $1 AND course_id = $2`,
    );
    expect(values).toEqual([123, 7]);
  });

  test("findOne retorna undefined quando não há linhas", async () => {
    query.mockResolvedValue({ rows: [] });

    await expect(repository.findOne(123, 7)).resolves.toBeUndefined();
  });

  test("create propaga a mesma instância de erro do banco", async () => {
    const error = new Error("falha no banco");
    query.mockRejectedValue(error);

    await expect(repository.create(123, 7)).rejects.toBe(error);
  });

  test("findAll propaga a mesma instância de erro do banco", async () => {
    const error = new Error("falha no banco");
    query.mockRejectedValue(error);

    await expect(repository.findAll()).rejects.toBe(error);
  });

  test("findOne propaga a mesma instância de erro do banco", async () => {
    const error = new Error("falha no banco");
    query.mockRejectedValue(error);

    await expect(repository.findOne(123, 7)).rejects.toBe(error);
  });
});
