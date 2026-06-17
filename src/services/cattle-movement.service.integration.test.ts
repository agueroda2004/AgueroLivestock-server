import { describe, it, expect, beforeEach } from "vitest";
import { CattleMovementService } from "./cattle-movement.service";
import { CattleService } from "./cattle.service";
import { prisma } from "../lib/prisma";
import { cleanDatabase, createTestLand, createTestRace } from "../tests/helpers";

describe("CattleMovementService Integration", () => {
  let service: CattleMovementService;

  beforeEach(async () => {
    await cleanDatabase();
    await prisma.cattleMovement.deleteMany();
    service = new CattleMovementService();
  });

  it("moves a cattle from one land to another and updates its landId", async () => {
    const landA = await createTestLand({ name: "Move From Land" });
    const landB = await createTestLand({ name: "Move To Land" });
    const race = await createTestRace({ name: "Move Race" });

    const cattleId = await new CattleService().createCattle({
      name: "Mover One",
      gender: "MALE",
      landId: landA.id,
      raceId: race.id,
    });

    const movementId = await service.createMovement(
      { id: cattleId },
      { type: "MOVED", fromLandId: landA.id, toLandId: landB.id },
    );

    expect(movementId).toBeTypeOf("string");

    const updated = await prisma.cattle.findUnique({ where: { id: cattleId } });
    expect(updated?.landId).toBe(landB.id);
    expect(updated?.active).toBe(true);

    const movements = await prisma.cattleMovement.findMany({
      where: { cattleId },
      orderBy: { occurredAt: "asc" },
    });
    expect(movements).toHaveLength(2);
    expect(movements[1]?.type).toBe("MOVED");
    expect(movements[1]?.fromLandId).toBe(landA.id);
    expect(movements[1]?.toLandId).toBe(landB.id);
  });

  it("deactivates a cattle when registering a SOLD movement", async () => {
    const land = await createTestLand({ name: "Sold Land" });
    const race = await createTestRace({ name: "Sold Race" });

    const cattleId = await new CattleService().createCattle({
      name: "Sold One",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });

    await service.createMovement(
      { id: cattleId },
      { type: "SOLD", fromLandId: land.id },
    );

    const updated = await prisma.cattle.findUnique({ where: { id: cattleId } });
    expect(updated?.active).toBe(false);
    expect(updated?.landId).toBe(land.id);
  });

  it("rejects a movement when fromLandId does not match the cattle's current land", async () => {
    const landA = await createTestLand({ name: "Mismatch A" });
    const landB = await createTestLand({ name: "Mismatch B" });
    const race = await createTestRace({ name: "Mismatch Race" });

    const cattleId = await new CattleService().createCattle({
      name: "Mismatch Cattle",
      gender: "MALE",
      landId: landA.id,
      raceId: race.id,
    });

    await expect(
      service.createMovement(
        { id: cattleId },
        { type: "MOVED", fromLandId: landB.id, toLandId: landA.id },
      ),
    ).rejects.toThrow("El fromLandId no coincide con la finca actual del ganado");
  });

  it("rejects a movement when the cattle does not exist", async () => {
    const land = await createTestLand({ name: "Ghost Land" });

    await expect(
      service.createMovement(
        { id: "00000000-0000-0000-0000-000000000000" },
        { type: "MOVED", fromLandId: land.id, toLandId: land.id },
      ),
    ).rejects.toThrow("Ganado no encontrado");
  });

  it("rejects a MOVED movement to the same land", async () => {
    const land = await createTestLand({ name: "Same Land" });
    const race = await createTestRace({ name: "Same Race" });

    const cattleId = await new CattleService().createCattle({
      name: "Same Land Cattle",
      gender: "MALE",
      landId: land.id,
      raceId: race.id,
    });

    await expect(
      service.createMovement(
        { id: cattleId },
        { type: "MOVED", fromLandId: land.id, toLandId: land.id },
      ),
    ).rejects.toThrow("MOVED requiere un toLandId diferente");
  });

  it("rejects a movement when fromLandId references a non-existent land", async () => {
    const landA = await createTestLand({ name: "Existing Land A" });
    const landB = await createTestLand({ name: "Existing Land B" });
    const race = await createTestRace({ name: "Ghost From Land Race" });

    const cattleId = await new CattleService().createCattle({
      name: "Ghost From Land Cattle",
      gender: "MALE",
      landId: landA.id,
      raceId: race.id,
    });

    await expect(
      service.createMovement(
        { id: cattleId },
        {
          type: "MOVED",
          fromLandId: "00000000-0000-0000-0000-000000000000",
          toLandId: landB.id,
        },
      ),
    ).rejects.toThrow("Finca no encontrada");
  });

  it("rejects a MOVED movement when toLandId references a non-existent land", async () => {
    const land = await createTestLand({ name: "Existing From Land" });
    const race = await createTestRace({ name: "Ghost To Land Race" });

    const cattleId = await new CattleService().createCattle({
      name: "Ghost To Land Cattle",
      gender: "FEMALE",
      landId: land.id,
      raceId: race.id,
    });

    await expect(
      service.createMovement(
        { id: cattleId },
        {
          type: "MOVED",
          fromLandId: land.id,
          toLandId: "00000000-0000-0000-0000-000000000000",
        },
      ),
    ).rejects.toThrow("Finca no encontrada");
  });
});
