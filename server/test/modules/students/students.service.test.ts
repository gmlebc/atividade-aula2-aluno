import { HttpError } from "../../../src/errors";
import type { StudentRepository } from "../../../src/modules/students/students.repository";
import { StudentsService } from "../../../src/modules/students/students.service";

describe("StudentsService", () => {
  let repository: jest.Mocked<StudentRepository>;
  let service: StudentsService;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };
    service = new StudentsService(repository);
  });

  test("cria um aluno válido e retorna o registro criado", async () => {
    const student = { ra: 123, name: "Ana" };
    repository.create.mockResolvedValue(student);

    await expect(service.create({ ra: 123, name: "Ana" })).resolves.toEqual(student);

    expect(repository.create).toHaveBeenCalledWith({ ra: 123, name: "Ana" });
  });

  test("rejeita RA inválido com erro 400, sem chamar o repositório", async () => {
    const result = service.create({ ra: 0, name: "Ana" });

    await expect(result).rejects.toBeInstanceOf(HttpError);
    await expect(result).rejects.toMatchObject({ statusCode: 400 });
    expect(repository.create).not.toHaveBeenCalled();
  });

  test("lança erro 409 quando o RA já existe", async () => {
    repository.create.mockRejectedValue({ code: "23505" });

    const result = service.create({ ra: 123, name: "Ana" });

    await expect(result).rejects.toBeInstanceOf(HttpError);
    await expect(result).rejects.toMatchObject({ statusCode: 409 });
  });

  test("lança erro 404 quando o aluno não existe", async () => {
    repository.findOne.mockResolvedValue(undefined);

    const result = service.findOne(123);

    await expect(result).rejects.toBeInstanceOf(HttpError);
    await expect(result).rejects.toMatchObject({ statusCode: 404 });
  });

  test("propaga a mesma instância de erro inesperado na criação", async () => {
    const error = new Error("falha em create");
    repository.create.mockRejectedValue(error);

    await expect(service.create({ ra: 123, name: "Ana" })).rejects.toBe(error);
  });

  test("lista os alunos chamando findAll uma vez, sem argumentos", async () => {
    const students = [
      { ra: 123, name: "Ana" },
      { ra: 456, name: "Bruno" },
    ];
    repository.findAll.mockResolvedValue(students);

    await expect(service.findAll()).resolves.toEqual(students);

    expect(repository.findAll).toHaveBeenCalledTimes(1);
    expect(repository.findAll).toHaveBeenCalledWith();
  });

  test("retorna o aluno existente consultando o repositório uma vez", async () => {
    const student = { ra: 123, name: "Ana" };
    repository.findOne.mockResolvedValue(student);

    await expect(service.findOne(123)).resolves.toEqual(student);

    expect(repository.findOne).toHaveBeenCalledTimes(1);
    expect(repository.findOne).toHaveBeenCalledWith(123);
  });
});
