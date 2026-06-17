import { describe, it, expect, beforeEach } from "vitest";
import { LandService } from "./land.service";
import {
  cleanDatabase,
  createTestCattle,
  createTestLand,
  createTestRace,
} from "../tests/helpers";
import { prisma } from "../lib/prisma";

describe("LandService Integration", () => {
  let landService: LandService;

  beforeEach(async () => {
    await cleanDatabase();
    landService = new LandService();
  });

  it("should create a new land and return its ID", async () => {
    const landId = await landService.createLand({
      name: "Test Land",
      ubication: "Test Ubication",
    });

    expect(landId).toBeTypeOf("string");
  });

  it("should apply default values (isRented=false, active=true) when not provided", async () => {
    const landId = await landService.createLand({
      name: "Default Flags Land",
      ubication: "Default Ubication",
    });

    const created = await prisma.land.findUnique({ where: { id: landId } });

    expect(created?.isRented).toBe(false);
    expect(created?.active).toBe(true);
  });

  it("should respect explicit isRented and active flags on create", async () => {
    const landId = await landService.createLand({
      name: "Explicit Flags Land",
      ubication: "Explicit Ubication",
      isRented: true,
      active: false,
    });

    const created = await prisma.land.findUnique({ where: { id: landId } });

    expect(created?.isRented).toBe(true);
    expect(created?.active).toBe(false);
  });

  it("should throw an error for name that is already in use", async () => {
    await landService.createLand({
      name: "Existing Land",
      ubication: "Test Ubication",
    });

    await expect(async () => {
      await landService.createLand({
        name: "Existing Land",
        ubication: "Another Ubication",
      });
    }).rejects.toThrow("Nombre de finca ya en uso");
  });

  it("should update an existing land and return its ID", async () => {
    const landId = await landService.createLand({
      name: "Original Land",
      ubication: "Original Ubication",
    });

    const updatedLandId = await landService.updateLand(landId, {
      name: "Updated Land",
    });

    expect(updatedLandId).toBe(landId);
  });

  it("should update partial fields (ubication, isRented, active) without touching name", async () => {
    const landId = await landService.createLand({
      name: "Partial Update Land",
      ubication: "Original Ubication",
    });

    await landService.updateLand(landId, {
      ubication: "New Ubication",
      isRented: true,
      active: false,
    });

    const updated = await landService.getLand(landId);

    expect(updated.name).toBe("Partial Update Land");
    expect(updated.ubication).toBe("New Ubication");
    expect(updated.isRented).toBe(true);
    expect(updated.active).toBe(false);
  });

  it("should not throw duplicate-name error when updating with the same name", async () => {
    const landId = await landService.createLand({
      name: "Same Name Land",
      ubication: "Test Ubication",
    });

    await expect(
      landService.updateLand(landId, { name: "Same Name Land" }),
    ).resolves.toBe(landId);
  });

  it("should throw an error for updating a non-existing land", async () => {
    await expect(async () => {
      await landService.updateLand("00000000-0000-0000-0000-000000000000", {
        name: "Non Existing Land",
      });
    }).rejects.toThrow("Finca no encontrada");
  });

  it("should throw an error for updating a land with a name that is already in use", async () => {
    await landService.createLand({
      name: "Land One",
      ubication: "Ubication One",
    });

    const landId = await landService.createLand({
      name: "Land Two",
      ubication: "Ubication Two",
    });

    await expect(async () => {
      await landService.updateLand(landId, {
        name: "Land One",
      });
    }).rejects.toThrow("Nombre de finca ya en uso");
  });

  it("should delete an existing land and return its ID", async () => {
    const landId = await landService.createLand({
      name: "Land to Delete",
      ubication: "Test Ubication",
    });

    const deletedLandId = await landService.deleteLand(landId);

    expect(deletedLandId).toBe(landId);
  });

  it("should throw an error when deleting a land that has associated cattle", async () => {
    const land = await createTestLand({ name: "Land With Cattle" });
    const race = await createTestRace({ name: "Race For Land Cattle Test" });

    await createTestCattle({
      name: "Cattle On Land",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    await expect(async () => {
      await landService.deleteLand(land.id);
    }).rejects.toThrow("No se puede eliminar una finca con ganado asociado");
  });

  it("should throw an error for deleting a non-existing land", async () => {
    await expect(async () => {
      await landService.deleteLand("00000000-0000-0000-0000-000000000000");
    }).rejects.toThrow("Finca no encontrada");
  });

  it("should get an existing land and return its ID", async () => {
    const landId = await landService.createLand({
      name: "Land to Get",
      ubication: "Test Ubication",
    });

    const result = await landService.getLand(landId);

    expect(result.id).toBe(landId);
  });

  it("should throw an error for getting a non-existing land", async () => {
    await expect(async () => {
      await landService.getLand("00000000-0000-0000-0000-000000000000");
    }).rejects.toThrow("Finca no encontrada");
  });

  it("should return all lands from getLands", async () => {
    await landService.createLand({
      name: "Lands List A",
      ubication: "Ubication A",
    });
    await landService.createLand({
      name: "Lands List B",
      ubication: "Ubication B",
    });

    const lands = await landService.getLands();

    expect(lands).toHaveLength(2);
    expect(lands.map((l) => l.name).sort()).toEqual([
      "Lands List A",
      "Lands List B",
    ]);
  });

  it("should return only active lands from getLandsToDropdown", async () => {
    const activeId = await landService.createLand({
      name: "Active Land",
      ubication: "Ubication",
      active: true,
    });
    await landService.createLand({
      name: "Inactive Land",
      ubication: "Ubication",
      active: false,
    });

    const dropdown = await landService.getLandsToDropdown();

    expect(dropdown).toHaveLength(1);
    expect(dropdown[0]?.id).toBe(activeId);
    expect(dropdown[0]?.name).toBe("Active Land");
  });
});