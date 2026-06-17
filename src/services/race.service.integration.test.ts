import { describe, it, expect, beforeEach } from "vitest";
import { RaceService } from "./race.service";
import {
  cleanDatabase,
  createTestCattle,
  createTestLand,
  createTestRace,
} from "../tests/helpers";
import { prisma } from "../lib/prisma";

describe("RaceService Integration", () => {
  let raceService: RaceService;

  beforeEach(async () => {
    await cleanDatabase();
    raceService = new RaceService();
  });

  it("should create a new race and return its ID", async () => {
    const raceId = await raceService.createRace({
      name: "Angus",
    });

    expect(raceId).toBeTypeOf("string");
  });

  it("should apply default value (active=true) when not provided", async () => {
    const raceId = await raceService.createRace({
      name: "Default Active Race",
    });

    const created = await prisma.race.findUnique({ where: { id: raceId } });

    expect(created?.active).toBe(true);
  });

  it("should respect explicit active=false on create", async () => {
    const inactiveRace = await prisma.race.create({
      data: { name: "Inactive Race", active: false },
    });

    const fetched = await prisma.race.findUnique({
      where: { id: inactiveRace.id },
    });

    expect(fetched?.active).toBe(false);
  });

  it("should throw an error for name that is already in use", async () => {
    await raceService.createRace({
      name: "Holstein",
    });

    await expect(async () => {
      await raceService.createRace({
        name: "Holstein",
      });
    }).rejects.toThrow("Nombre de raza ya existe");
  });

  it("should update an existing race and return its ID", async () => {
    const raceId = await raceService.createRace({
      name: "Brahman",
    });

    const updatedRaceId = await raceService.updateRace(raceId, {
      name: "Nelore",
    });

    expect(updatedRaceId).toBe(raceId);
  });

  it("should update only the active flag without touching the name", async () => {
    const raceId = await raceService.createRace({
      name: "Active Toggle Race",
    });

    await raceService.updateRace(raceId, { active: false });

    const updated = await prisma.race.findUnique({ where: { id: raceId } });

    expect(updated?.name).toBe("Active Toggle Race");
    expect(updated?.active).toBe(false);
  });

  it("should not throw duplicate-name error when updating with the same name", async () => {
    const raceId = await raceService.createRace({
      name: "Same Name Race",
    });

    await expect(
      raceService.updateRace(raceId, { name: "Same Name Race" }),
    ).resolves.toBe(raceId);
  });

  it("should throw an error for updating a non-existing race", async () => {
    await expect(async () => {
      await raceService.updateRace("00000000-0000-0000-0000-000000000000", {
        name: "Non Existing Race",
      });
    }).rejects.toThrow("Raza no encontrada");
  });

  it("should throw an error for updating a race with a name that is already in use", async () => {
    await raceService.createRace({
      name: "Hereford",
    });

    const raceId = await raceService.createRace({
      name: "Charolais",
    });

    await expect(async () => {
      await raceService.updateRace(raceId, {
        name: "Hereford",
      });
    }).rejects.toThrow("Nombre de raza ya existe");
  });

  it("should delete an existing race and return its ID", async () => {
    const raceId = await raceService.createRace({
      name: "Pure Breed",
    });

    const deletedRaceId = await raceService.deleteRace(raceId);

    expect(deletedRaceId).toBe(raceId);
  });

  it("should throw an error when deleting a race that has associated cattle", async () => {
    const land = await createTestLand({ name: "Land for Race Test" });
    const race = await createTestRace({ name: "Race With Cattle" });

    await createTestCattle({
      name: "Cattle for Race",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    await expect(async () => {
      await raceService.deleteRace(race.id);
    }).rejects.toThrow("No se puede eliminar una raza con ganado asociado");
  });

  it("should throw an error for deleting a non-existing race", async () => {
    await expect(async () => {
      await raceService.deleteRace("00000000-0000-0000-0000-000000000000");
    }).rejects.toThrow("Raza no encontrada");
  });

  it("should get an existing race and return its ID", async () => {
    const raceId = await raceService.createRace({
      name: "Found Race",
    });

    const result = await raceService.getRace(raceId);

    expect(result).toBe(raceId);
  });

  it("should throw an error for getting a non-existing race", async () => {
    await expect(async () => {
      await raceService.getRace("00000000-0000-0000-0000-000000000000");
    }).rejects.toThrow("Raza no encontrada");
  });

  it("should return all races from getRaces", async () => {
    await raceService.createRace({ name: "Races List A" });
    await raceService.createRace({ name: "Races List B" });

    const races = await raceService.getRaces();

    expect(races).toHaveLength(2);
    expect(races.map((r) => r.name).sort()).toEqual(["Races List A", "Races List B"]);
  });

  it("should return only active races from getRacesToDropdown", async () => {
    const activeId = await raceService.createRace({
      name: "Active Dropdown Race",
    });
    await prisma.race.create({
      data: { name: "Inactive Dropdown Race", active: false },
    });

    const dropdown = await raceService.getRacesToDropdown();

    expect(dropdown).toHaveLength(1);
    expect(dropdown[0]?.id).toBe(activeId);
    expect(dropdown[0]?.name).toBe("Active Dropdown Race");
  });
});
