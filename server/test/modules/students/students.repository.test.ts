import type { Database } from "../../../src/database/connection";
import { PgStudentRepository } from "../../../src/modules/students/students.repository";

// Remove diferenças de formatação (espaços e quebras de linha) do SQL.
const normalizeSql = (sql: string) => sql.replace(/\s+/g, " ").trim();

describe("PgStudentRepository", () => {
  const student = { ra: 123, name: "Ana" };

  let query: jest.Mock<Promise<{ rows: unknown[] }>, [string, unknown[]?]>;
  let repository: PgStudentRepository;

  beforeEach(() => {
    query = jest.fn();
    // query é genérica na interface; a conversão adapta o mock a essa assinatura.
    const db: Database = { query: query as unknown as Database["query"] };
    repository = new PgStudentRepository(db);
  });

  test("create insere o aluno e retorna a linha criada", async () => {
    query.mockResolvedValue({ rows: [student] });

    await expect(repository.create({ ra: 123, name: "Ana" })).resolves.toEqual(student);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, values] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "INSERT INTO students (ra, name) VALUES ($1, $2) RETURNING ra, name",
    );
    expect(values).toEqual([123, "Ana"]);
  });

  test("findAll retorna as linhas ordenadas por nome, sem parâmetros", async () => {
    const rows = [student, { ra: 456, name: "Bruno" }];
    query.mockResolvedValue({ rows });

    await expect(repository.findAll()).resolves.toEqual(rows);

    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]).toHaveLength(1);
    expect(normalizeSql(query.mock.calls[0][0])).toBe(
      "SELECT ra, name FROM students ORDER BY name",
    );
  });

  test("findAll retorna uma lista vazia quando não há linhas", async () => {
    query.mockResolvedValue({ rows: [] });

    await expect(repository.findAll()).resolves.toEqual([]);
  });

  test("findOne filtra por RA e retorna a primeira linha", async () => {
    query.mockResolvedValue({ rows: [student] });

    await expect(repository.findOne(123)).resolves.toEqual(student);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, values] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe("SELECT ra, name FROM students WHERE ra = $1");
    expect(values).toEqual([123]);
  });

  test("findOne retorna undefined quando não há linhas", async () => {
    query.mockResolvedValue({ rows: [] });

    await expect(repository.findOne(123)).resolves.toBeUndefined();
  });

  test("create propaga a mesma instância de erro do banco", async () => {
    const error = new Error("falha no banco");
    query.mockRejectedValue(error);

    await expect(repository.create({ ra: 123, name: "Ana" })).rejects.toBe(error);
  });

  test("findAll propaga a mesma instância de erro do banco", async () => {
    const error = new Error("falha no banco");
    query.mockRejectedValue(error);

    await expect(repository.findAll()).rejects.toBe(error);
  });

  test("findOne propaga a mesma instância de erro do banco", async () => {
    const error = new Error("falha no banco");
    query.mockRejectedValue(error);

    await expect(repository.findOne(123)).rejects.toBe(error);
  });
});
