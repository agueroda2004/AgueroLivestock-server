import { describe, it, expect, beforeEach } from "vitest";
import { CattleService } from "./cattle.service";
import { cleanDatabase, createTestLand, createTestRace } from "../tests/helpers";
import { prisma } from "../lib/prisma";

describe("CattleService Integration", () => {
  let cattleService: CattleService;

  beforeEach(async () => {
    await cleanDatabase();
    await prisma.cattleMovement.deleteMany();
    cattleService = new CattleService();
  });

  it("should create a new cattle and return its ID", async () => {
    const land = await createTestLand({ name: "Land for Cattle" });
    const race = await createTestRace({ name: "Race for Cattle" });

    const cattleId = await cattleService.createCattle({
      name: "Bull 001",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    expect(cattleId).toBeTypeOf("string");
  });

  it("should throw an error for name that is already in use", async () => {
    const land = await createTestLand({ name: "Land for Cattle 2" });
    const race = await createTestRace({ name: "Race for Cattle 2" });

    await cattleService.createCattle({
      name: "Cow 001",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });

    await expect(async () => {
      await cattleService.createCattle({
        name: "Cow 001",
        gender: "MALE",
        landId: land.id,
        raceId: race.id,
      });
    }).rejects.toThrow("Nombre de ganado ya en uso");
  });

  it("should throw an error when land does not exist", async () => {
    const race = await createTestRace({ name: "Race for Cattle 3" });

    await expect(async () => {
      await cattleService.createCattle({
        name: "Bull 002",
        gender: "MALE",
        landId: "00000000-0000-0000-0000-000000000000",
        raceId: race.id,
      });
    }).rejects.toThrow("Finca no encontrada");
  });

  it("should throw an error when race does not exist", async () => {
    const land = await createTestLand({ name: "Land for Cattle 4" });

    await expect(async () => {
      await cattleService.createCattle({
        name: "Bull 003",
        gender: "MALE",
        landId: land.id,
        raceId: "00000000-0000-0000-0000-000000000000",
      });
    }).rejects.toThrow("Raza no encontrada");
  });

  it("should update an existing cattle and return its ID", async () => {
    const land = await createTestLand({ name: "Land for Cattle 5" });
    const race = await createTestRace({ name: "Race for Cattle 5" });

    const cattleId = await cattleService.createCattle({
      name: "Cow 002",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });

    const updatedCattleId = await cattleService.updateCattle(cattleId, {
      name: "Cow 002 Updated",
    });

    expect(updatedCattleId).toBe(cattleId);
  });

  it("should throw an error for updating a non-existing cattle", async () => {
    await expect(async () => {
      await cattleService.updateCattle("00000000-0000-0000-0000-000000000000", {
        name: "Non Existing Cattle",
      });
    }).rejects.toThrow("Ganado no encontrado");
  });

  it("should throw an error for updating a cattle with a name that is already in use", async () => {
    const land = await createTestLand({ name: "Land for Cattle 6" });
    const race = await createTestRace({ name: "Race for Cattle 6" });

    await cattleService.createCattle({
      name: "Cow 003",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });

    const cattleId = await cattleService.createCattle({
      name: "Cow 004",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    await expect(async () => {
      await cattleService.updateCattle(cattleId, {
        name: "Cow 003",
      });
    }).rejects.toThrow("Nombre de ganado ya en uso");
  });

  it("should delete an existing cattle", async () => {
    const land = await createTestLand({ name: "Land for Cattle 7" });
    const race = await createTestRace({ name: "Race for Cattle 7" });

    const cattleId = await cattleService.createCattle({
      name: "Bull 004",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    await expect(cattleService.deleteCattle(cattleId)).resolves.toBeUndefined();

    const after = await prisma.cattle.findUnique({ where: { id: cattleId } });
    expect(after).toBeNull();
  });

  it("should throw an error for deleting a non-existing cattle", async () => {
    await expect(async () => {
      await cattleService.deleteCattle("00000000-0000-0000-0000-000000000000");
    }).rejects.toThrow("Ganado no encontrado");
  });

  it("should get an existing cattle and return its ID", async () => {
    const land = await createTestLand({ name: "Land for Cattle 8" });
    const race = await createTestRace({ name: "Race for Cattle 8" });

    const cattleId = await cattleService.createCattle({
      name: "Bull 005",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const result = await cattleService.getCattle(cattleId);

    expect(result).toBe(cattleId);
  });

  it("should throw an error for getting a non-existing cattle", async () => {
    await expect(async () => {
      await cattleService.getCattle("00000000-0000-0000-0000-000000000000");
    }).rejects.toThrow("Ganado no encontrado");
  });

  it("should auto-create a PURCHASED movement when creating a cattle", async () => {
    const land = await createTestLand({ name: "Auto Purchase Land" });
    const race = await createTestRace({ name: "Auto Purchase Race" });

    const cattleId = await cattleService.createCattle({
      name: "Auto Purchase Cattle",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });

    const movements = await prisma.cattleMovement.findMany({
      where: { cattleId },
    });

    expect(movements).toHaveLength(1);
    expect(movements[0]?.type).toBe("PURCHASED");
    expect(movements[0]?.fromLandId).toBeNull();
    expect(movements[0]?.toLandId).toBe(land.id);
  });

  it("should not change landId when updating non-land fields", async () => {
    const land = await createTestLand({ name: "No Land Update Land" });
    const race = await createTestRace({ name: "No Land Update Race" });

    const cattleId = await cattleService.createCattle({
      name: "No Land Update Cattle",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    await cattleService.updateCattle(cattleId, { name: "Renamed Cattle" });

    const after = await prisma.cattle.findUnique({ where: { id: cattleId } });
    expect(after?.landId).toBe(land.id);
  });

  it("should throw an error when updating a cattle with a non-existent race", async () => {
    const land = await createTestLand({ name: "Land for Race Update" });
    const race = await createTestRace({ name: "Race for Race Update" });

    const cattleId = await cattleService.createCattle({
      name: "Cattle for Race Update",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    await expect(async () => {
      await cattleService.updateCattle(cattleId, {
        raceId: "00000000-0000-0000-0000-000000000000",
      });
    }).rejects.toThrow("Raza no encontrada");
  });

  it("should not throw duplicate-name error when updating with the same name", async () => {
    const land = await createTestLand({ name: "Land for Same Name" });
    const race = await createTestRace({ name: "Race for Same Name" });

    const cattleId = await cattleService.createCattle({
      name: "Same Name Cattle",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });

    await expect(
      cattleService.updateCattle(cattleId, { name: "Same Name Cattle" }),
    ).resolves.toBe(cattleId);
  });

  it("should return paginated cattle from getCattles", async () => {
    const land = await createTestLand({ name: "Land for Pagination" });
    const race = await createTestRace({ name: "Race for Pagination" });

    await cattleService.createCattle({
      name: "Pagination Cow A",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });
    await cattleService.createCattle({
      name: "Pagination Bull B",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const result = await cattleService.getCattles(1, 10, {});

    expect(result.items).toHaveLength(2);
    expect(result.pagination.total).toBe(2);
    expect(result.pagination.totalPages).toBe(1);
  });

  it("should filter cattle by gender in getCattles", async () => {
    const land = await createTestLand({ name: "Land for Gender Filter" });
    const race = await createTestRace({ name: "Race for Gender Filter" });

    await cattleService.createCattle({
      name: "Filter Female Cow",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });
    await cattleService.createCattle({
      name: "Filter Male Bull",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const result = await cattleService.getCattles(1, 10, { gender: "FEMALE" });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.name).toBe("Filter Female Cow");
  });

  it("should filter cattle by search in getCattles", async () => {
    const land = await createTestLand({ name: "Land for Search" });
    const race = await createTestRace({ name: "Race for Search" });

    await cattleService.createCattle({
      name: "Searchable Cow",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });
    await cattleService.createCattle({
      name: "Other Bull",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    const result = await cattleService.getCattles(1, 10, { search: "Search" });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.name).toBe("Searchable Cow");
  });
});