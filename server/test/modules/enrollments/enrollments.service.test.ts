import { HttpError } from "../../../src/errors";
import type { EnrollmentRepository } from "../../../src/modules/enrollments/enrollments.repository";
import { EnrollmentsService } from "../../../src/modules/enrollments/enrollments.service";

describe("EnrollmentsService", () => {
  // Data fixa para tornar os testes reproduzíveis.
  const enrollment = {
    studentRa: 123,
    courseId: 1,
    enrolledAt: new Date("2026-01-15T12:00:00.000Z"),
  };

  let repository: jest.Mocked<EnrollmentRepository>;
  let service: EnrollmentsService;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };
    service = new EnrollmentsService(repository);
  });

  test("cria uma matrícula válida e envia os argumentos separados", async () => {
    repository.create.mockResolvedValue(enrollment);

    await expect(
      service.create({ studentRa: 123, courseId: 1 }),
    ).resolves.toEqual(enrollment);

    expect(repository.create).toHaveBeenCalledWith(123, 1);
  });

  test.each([
    { studentRa: 0, courseId: 1 },
    { studentRa: 123, courseId: 0 },
  ])(
    "rejeita a chave %p com erro 400, sem chamar o repositório",
    async (input) => {
      const result = service.create(input);

      await expect(result).rejects.toBeInstanceOf(HttpError);
      await expect(result).rejects.toMatchObject({ statusCode: 400 });
      expect(repository.create).not.toHaveBeenCalled();
    },
  );

  test("lança erro 404 quando o aluno ou a disciplina não existe", async () => {
    repository.create.mockRejectedValue({ code: "23503" });

    const result = service.create({ studentRa: 123, courseId: 1 });

    await expect(result).rejects.toBeInstanceOf(HttpError);
    await expect(result).rejects.toMatchObject({ statusCode: 404 });
  });

  test("lança erro 409 quando a matrícula já existe", async () => {
    repository.create.mockRejectedValue({ code: "23505" });

    const result = service.create({ studentRa: 123, courseId: 1 });

    await expect(result).rejects.toBeInstanceOf(HttpError);
    await expect(result).rejects.toMatchObject({ statusCode: 409 });
  });

  test("lança erro 404 quando a matrícula não é encontrada", async () => {
    repository.findOne.mockResolvedValue(undefined);

    const result = service.findOne(123, 1);

    await expect(result).rejects.toBeInstanceOf(HttpError);
    await expect(result).rejects.toMatchObject({ statusCode: 404 });
    expect(repository.findOne).toHaveBeenCalledWith(123, 1);
  });

  test("propaga a mesma instância de erro inesperado na criação", async () => {
    const error = new Error("falha em create");
    repository.create.mockRejectedValue(error);

    await expect(
      service.create({ studentRa: 123, courseId: 1 }),
    ).rejects.toBe(error);
  });

  test("lista as matrículas chamando findAll uma vez, sem argumentos", async () => {
    repository.findAll.mockResolvedValue([enrollment]);

    await expect(service.findAll()).resolves.toEqual([enrollment]);

    expect(repository.findAll).toHaveBeenCalledTimes(1);
    expect(repository.findAll).toHaveBeenCalledWith();
  });

  test("retorna a matrícula existente consultando com os dois identificadores", async () => {
    repository.findOne.mockResolvedValue(enrollment);

    await expect(service.findOne(123, 1)).resolves.toEqual(enrollment);

    expect(repository.findOne).toHaveBeenCalledTimes(1);
    expect(repository.findOne).toHaveBeenCalledWith(123, 1);
  });
});
