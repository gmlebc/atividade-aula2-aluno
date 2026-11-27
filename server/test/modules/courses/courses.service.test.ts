import { HttpError } from "../../../src/errors";
import type { CourseRepository } from "../../../src/modules/courses/courses.repository";
import { CoursesService } from "../../../src/modules/courses/courses.service";

describe("CoursesService", () => {
  let repository: jest.Mocked<CourseRepository>;
  let service: CoursesService;

  // Cada teste recebe um repositório simulado novo.
  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };
    service = new CoursesService(repository);
  });

  test("cria uma disciplina válida e retorna o registro criado", async () => {
    const created = { id: 1, name: "Qualidade" };
    repository.create.mockResolvedValue(created);

    await expect(service.create({ name: "Qualidade" })).resolves.toEqual(created);

    expect(repository.create).toHaveBeenCalledTimes(1);
    expect(repository.create).toHaveBeenCalledWith({ name: "Qualidade" });
  });

  test.each([null, {}, { name: "A" }])(
    "rejeita a criação com %p com erro 400, sem chamar o repositório",
    async (input) => {
      const result = service.create(input);

      await expect(result).rejects.toBeInstanceOf(HttpError);
      await expect(result).rejects.toMatchObject({ statusCode: 400 });
      expect(repository.create).not.toHaveBeenCalled();
    },
  );

  test("lança erro 409 quando o nome já existe", async () => {
    repository.create.mockRejectedValue({ code: "23505" });

    const result = service.create({ name: "Qualidade" });

    await expect(result).rejects.toBeInstanceOf(HttpError);
    await expect(result).rejects.toMatchObject({ statusCode: 409 });
  });

  test("retorna a lista fornecida pelo stub de findAll", async () => {
    const courses = [
      { id: 1, name: "Qualidade" },
      { id: 2, name: "Banco de Dados" },
    ];
    repository.findAll.mockResolvedValue(courses);

    await expect(service.findAll()).resolves.toEqual(courses);

    expect(repository.findAll).toHaveBeenCalledTimes(1);
  });

  test("retorna a disciplina encontrada e encaminha o identificador", async () => {
    const course = { id: 123, name: "Qualidade" };
    repository.findOne.mockResolvedValue(course);

    await expect(service.findOne(123)).resolves.toEqual(course);

    expect(repository.findOne).toHaveBeenCalledWith(123);
  });

  test("lança erro 404 quando a disciplina não existe", async () => {
    repository.findOne.mockResolvedValue(undefined);

    const result = service.findOne(123);

    await expect(result).rejects.toBeInstanceOf(HttpError);
    await expect(result).rejects.toMatchObject({ statusCode: 404 });
  });

  test("lança erro 400 para o identificador 0, sem consultar o repositório", async () => {
    const result = service.findOne(0);

    await expect(result).rejects.toBeInstanceOf(HttpError);
    await expect(result).rejects.toMatchObject({ statusCode: 400 });
    expect(repository.findOne).not.toHaveBeenCalled();
  });

  test("propaga a mesma instância de erro inesperado de create", async () => {
    const error = new Error("falha em create");
    repository.create.mockRejectedValue(error);

    await expect(service.create({ name: "Qualidade" })).rejects.toBe(error);
  });

  test("propaga a mesma instância de erro inesperado de findAll", async () => {
    const error = new Error("falha em findAll");
    repository.findAll.mockRejectedValue(error);

    await expect(service.findAll()).rejects.toBe(error);
  });

  test("propaga a mesma instância de erro inesperado de findOne", async () => {
    const error = new Error("falha em findOne");
    repository.findOne.mockRejectedValue(error);

    await expect(service.findOne(123)).rejects.toBe(error);
  });

  test("usa um spy para observar o findOne de um stub", async () => {
    const course = { id: 1, name: "Qualidade" };
    const stub: CourseRepository = {
      create: async () => course,
      findAll: async () => [course],
      findOne: async () => course,
    };
    // O spy observa o método existente e mantém a implementação do stub.
    const findOneSpy = jest.spyOn(stub, "findOne");
    const serviceWithStub = new CoursesService(stub);

    await expect(serviceWithStub.findOne(1)).resolves.toEqual(course);

    expect(findOneSpy).toHaveBeenCalledWith(1);
  });

  test("envia ao repositório somente o nome, descartando campos extras", async () => {
    repository.create.mockResolvedValue({ id: 1, name: "Qualidade" });

    await service.create({ name: "Qualidade", extra: true });

    expect(repository.create.mock.calls[0][0]).toStrictEqual({ name: "Qualidade" });
  });
});
